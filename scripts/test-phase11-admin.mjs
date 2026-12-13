import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import ts from 'typescript';

const ROOT = process.cwd();
const OUT_DIR = path.join(ROOT, '.phase11-test-tmp');

function compileModule(relPath, outRelPath) {
  const fullSrc = path.join(ROOT, relPath);
  const source = fs.readFileSync(fullSrc, 'utf8');

  const rewritten = source.replace(/from\s+['"]@\/([^'"]+)['"]/g, (_m, targetPath) => {
    const targetOut = path.join(OUT_DIR, `${targetPath}.mjs`);
    const currentOutDir = path.dirname(path.join(OUT_DIR, outRelPath));
    let rel = path.relative(currentOutDir, targetOut).replace(/\\/g, '/');
    if (!rel.startsWith('.')) rel = `./${rel}`;
    return `from '${rel}'`;
  });

  const transpiled = ts.transpileModule(rewritten, {
    compilerOptions: {
      module: ts.ModuleKind.ESNext,
      target: ts.ScriptTarget.ES2022,
      moduleResolution: ts.ModuleResolutionKind.Bundler,
    },
  });

  const dest = path.join(OUT_DIR, outRelPath);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, transpiled.outputText, 'utf8');
  return dest;
}

async function main() {
  fs.rmSync(OUT_DIR, { recursive: true, force: true });

  try {
    compileModule('src/lib/api/errors.ts', 'lib/api/errors.mjs');
    compileModule('src/config/verticals.ts', 'config/verticals.mjs');
    compileModule('src/config/module-beats.ts', 'config/module-beats.mjs');
    compileModule('src/lib/cms/rich-text.ts', 'lib/cms/rich-text.mjs');
    compileModule('src/lib/auth/rbac.ts', 'lib/auth/rbac.mjs');
    compileModule('src/lib/cms/validation.ts', 'lib/cms/validation.mjs');
    const bulkPath = compileModule('src/lib/admin/bulk.ts', 'lib/admin/bulk.mjs');
    const bulk = await import(pathToFileURL(bulkPath).href);

    let passed = 0;
    const runCase = (name, fn) => {
      fn();
      passed += 1;
      console.log(`  ✓ ${name}`);
    };

    console.log('Running REDIC PULSE Phase 11 Admin Integration & Security Tests...');

    const VALID_ID = '11111111-1111-4111-8111-111111111111';

    runCase('All 10 bulk-operable sections map to canonical tables and verification flags', () => {
      const expectedSections = [
        'news',
        'business',
        'technology',
        'seo',
        'government',
        'upcoming',
        'developers',
        'future',
        'research',
        'newsletter',
      ];
      for (const s of expectedSections) {
        assert.equal(bulk.isValidBulkSection(s), true, `Missing bulk spec for ${s}`);
      }
      assert.equal(bulk.SECTION_BULK_SPECS.government.requiresVerification, true);
      assert.equal(bulk.SECTION_BULK_SPECS.developers.requiresVerification, true);
      assert.equal(bulk.SECTION_BULK_SPECS.upcoming.requiresVerification, true);
      assert.equal(bulk.SECTION_BULK_SPECS.future.requiresVerification, true);
      assert.equal(bulk.SECTION_BULK_SPECS.research.requiresVerification, true);
      assert.equal(bulk.SECTION_BULK_SPECS.news.requiresVerification, false);
    });

    runCase('Bulk operations RBAC blocks Authors/Readers from publishing, archiving, or deleting', () => {
      for (const nonPublisher of ['author', 'analyst', 'registered_user', 'reader']) {
        for (const privilegedAction of ['approve_publish', 'archive', 'delete']) {
          assert.throws(
            () =>
              bulk.validateBulkActionRequest({
                section: 'news',
                action: privilegedAction,
                ids: [VALID_ID],
                actorRole: nonPublisher,
              }),
            /only Editors and Admins/i
          );
        }
      }

      // Authors CAN submit articles for review
      const reviewReq = bulk.validateBulkActionRequest({
        section: 'news',
        action: 'submit_review',
        ids: [VALID_ID],
        actorRole: 'author',
      });
      assert.equal(reviewReq.action, 'submit_review');
      assert.deepEqual(reviewReq.ids, [VALID_ID]);
    });

    runCase('Editors and Super Admins pass bulk approval validation with deduplicated UUIDs and 50-row cap', () => {
      const approved = bulk.validateBulkActionRequest({
        section: 'government',
        action: 'approve_publish',
        ids: [VALID_ID, VALID_ID, 'not-a-uuid'],
        actorRole: 'editor',
      });
      assert.deepEqual(approved.ids, [VALID_ID]);
      assert.equal(approved.spec.tableName, 'government_schemes');

      const fiftyOne = Array.from(
        { length: 51 },
        (_, i) => `11111111-1111-4111-8111-${String(i).padStart(12, '0')}`
      );
      assert.throws(
        () =>
          bulk.validateBulkActionRequest({
            section: 'news',
            action: 'approve_publish',
            ids: fiftyOne,
            actorRole: 'super_admin',
          }),
        /limited to 50 records/i
      );
    });

    runCase('Migration 0011 tightens research-reports storage bucket and seeds visibility controls', () => {
      const sql = fs.readFileSync(
        path.join(ROOT, 'supabase/migrations/202612130011_admin_security_and_visibility.sql'),
        'utf8'
      );
      assert.match(sql, /storage_research_reports_read_auth/);
      assert.match(sql, /public\.is_editorial_staff\(\)/);
      assert.match(sql, /'maintenance_mode'/);
      assert.match(sql, /'breaking_ticker_enabled'/);
      assert.match(sql, /'hidden_sections'/);
      assert.match(sql, /'site_announcement'/);
    });

    runCase('Sitemap, Robots, Revalidation, Bulk API, Search API & Media/[id] files exist cleanly', () => {
      const requiredFiles = [
        'src/app/sitemap.ts',
        'src/app/robots.ts',
        'src/app/api/admin/bulk/route.ts',
        'src/app/api/admin/search/route.ts',
        'src/app/api/admin/cms/media/[id]/route.ts',
        'src/components/admin/media/MediaAdminClient.tsx',
        'src/components/admin/seo/SeoAdminClient.tsx',
        'src/components/admin/settings/SettingsAdminClient.tsx',
        'src/components/admin/BulkActionBar.tsx',
        'src/components/admin/AdminGlobalSearchPanel.tsx',
      ];
      for (const rel of requiredFiles) {
        assert.ok(fs.existsSync(path.join(ROOT, rel)), `Missing integration file: ${rel}`);
      }

      const reval = fs.readFileSync(path.join(ROOT, 'src/lib/cms/revalidation.ts'), 'utf8');
      assert.match(reval, /\/sitemap\.xml/);
      assert.match(reval, /revalidateVisibilityPaths/);
    });

    console.log(`\nAll ${passed} Phase 11 Admin Integration & Security tests passed cleanly.`);
  } finally {
    fs.rmSync(OUT_DIR, { recursive: true, force: true });
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
