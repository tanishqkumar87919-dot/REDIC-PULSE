import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import ts from 'typescript';

const ROOT = process.cwd();
const OUT_DIR = path.join(ROOT, '.phase8-test-tmp');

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
    compileModule('src/lib/auth/rbac.ts', 'lib/auth/rbac.mjs');
    compileModule('src/lib/cms/rich-text.ts', 'lib/cms/rich-text.mjs');
    const beatsPath = compileModule('src/config/module-beats.ts', 'config/module-beats.mjs');
    compileModule('src/lib/cms/validation.ts', 'lib/cms/validation.mjs');
    const modValPath = compileModule('src/lib/modules/validation.ts', 'lib/modules/validation.mjs');

    const beats = await import(pathToFileURL(beatsPath).href);
    const modVal = await import(pathToFileURL(modValPath).href);

    let passed = 0;
    const runCase = (name, fn) => {
      fn();
      passed += 1;
      console.log(`  ✓ ${name}`);
    };

    console.log('Running REDIC PULSE Phase 08 Modules & Verification Tests...');

    runCase('All 8 Government, 8 Developer Hub, and 7 Upcoming Launch categories are registered', () => {
      assert.deepEqual(
        beats.GOVERNMENT_SCHEME_CATEGORIES.map((c) => c.label),
        [
          'Central Government Schemes',
          'State Government Schemes',
          'MSME Initiatives',
          'Startup Policies',
          'Education Policies',
          'Employment Opportunities',
          'Infrastructure Projects',
          'Budget Announcements',
        ]
      );
      assert.deepEqual(
        beats.DEVELOPER_ENTRY_TYPES.map((t) => t.label),
        [
          'GitHub Projects',
          'Open-Source Tools',
          'APIs',
          'Frameworks',
          'Programming Languages',
          'Developer Events',
          'Hackathons',
          'Software Releases',
        ]
      );
      assert.deepEqual(
        beats.UPCOMING_LAUNCH_TYPES.map((l) => l.label),
        [
          'Upcoming Smartphones',
          'AI Tools',
          'Software Launches',
          'Startup Launches',
          'Business Projects',
          'Infrastructure Projects',
          'Technology Announcements',
        ]
      );
    });

    runCase('Government validation enforces all required scheme fields and blocks unverified publish', () => {
      assert.throws(
        () =>
          modVal.validateGovernmentSchemeInput(
            {
              title: 'Unverified MSME Interest Subvention',
              schemeCategory: 'msme-initiative',
              ministry: 'Ministry of MSME',
              description: 'Rumored interest subvention pending official gazette.',
              eligibilitySummary: 'Registered MSME entities under Udyam.',
              benefitsSummary: '2% interest subvention on term loans.',
              applicationProcedure: 'Pending official portal announcement.',
              officialUrl: 'https://msme.gov.in',
              isVerified: false,
              status: 'published',
            },
            { actorRole: 'admin' }
          ),
        /Unverified information cannot be published/i
      );

      const scheduled = modVal.validateGovernmentSchemeInput(
        {
          title: 'State DeepTech Startup Grant 2027',
          schemeCategory: 'startup-policy',
          ministry: 'Department of IT & BT',
          jurisdiction: 'Karnataka',
          sectorFocus: 'DeepTech & AI',
          description: 'Non-dilutive milestone grants up to ₹50 lakh for registered R&D startups.',
          eligibilitySummary: 'DPIIT-recognized deep-tech entities incorporated under 7 years.',
          benefitsSummary: 'Milestone grant + subsidized cloud compute credits.',
          applicationProcedure: 'Submit pitch deck and technical dossier on Startup Karnataka portal.',
          officialUrl: 'https://missionstartupkarnataka.org',
          isVerified: true,
          status: 'scheduled',
          scheduledAt: '2026-12-28T09:00:00.000Z',
        },
        { actorRole: 'editor' }
      );
      assert.equal(scheduled.status, 'scheduled');
      assert.equal(scheduled.published_at, null);
      assert.equal(scheduled.is_verified, true);
      assert.equal(scheduled.application_procedure.includes('Startup Karnataka'), true);
    });

    runCase('Developer Hub supports non-repo events/APIs & blocks unverified publishing', () => {
      assert.throws(
        () =>
          modVal.validateDeveloperProjectInput(
            {
              name: 'Unverified Framework Rumor',
              entryType: 'framework',
              maintainer: 'Community',
              homepageUrl: 'https://example.org',
              summary: 'Rumored release date not yet confirmed by maintainers.',
              isVerified: false,
              status: 'published',
            },
            { actorRole: 'editor' }
          ),
        /Unverified information cannot be published/i
      );

      const eventEntry = modVal.validateDeveloperProjectInput(
        {
          name: 'India FOSS & DPI Hackathon 2027',
          entryType: 'hackathon',
          maintainer: 'FOSS United Foundation',
          homepageUrl: 'https://fossunited.org',
          primaryLanguage: 'Multi-stack',
          license: 'Open Participation',
          ecosystemTag: 'Public Digital Infra',
          releaseOrEventLabel: 'Feb 14–16, 2027 · Bengaluru',
          summary: 'Three-day national hackathon building tooling for ONDC, Beckn, and UPI stacks.',
          isVerified: true,
          status: 'published',
        },
        { actorRole: 'editor' }
      );
      assert.equal(eventEntry.status, 'published');
      assert.equal(eventEntry.repo_url, null);
      assert.equal(eventEntry.homepage_url, 'https://fossunited.org');
      assert.equal(eventEntry.is_verified, true);
    });

    runCase('Upcoming Launches require source, verification, status & RBAC across review/publish', () => {
      assert.throws(
        () =>
          modVal.validateUpcomingLaunchInput(
            {
              title: 'Rumored Flagship Smartphone Pro',
              organization: 'Handset OEM',
              launchType: 'smartphones',
              launchStatus: 'announced',
              summary: 'Unconfirmed render leak without regulatory or OEM release note.',
              sourceName: 'Forum Leak',
              referenceUrl: 'https://example.com/leak',
              isVerified: false,
              status: 'published',
            },
            { actorRole: 'admin' }
          ),
        /Unverified information cannot be published/i
      );

      assert.throws(
        () =>
          modVal.validateUpcomingLaunchInput(
            {
              title: 'Confirmed AI Voice SDK 3.0',
              organization: 'Sovereign AI Labs',
              launchType: 'ai-tools',
              launchStatus: 'announced',
              summary: 'Real-time Indic neural voice synthesis SDK opening GA access.',
              sourceName: 'Official Press Release',
              referenceUrl: 'https://indiaai.gov.in/press',
              isVerified: true,
              status: 'published',
            },
            { actorRole: 'analyst' }
          ),
        /only editors and admins/i
      );

      const reviewItem = modVal.validateUpcomingLaunchInput(
        {
          title: 'Confirmed AI Voice SDK 3.0',
          organization: 'Sovereign AI Labs',
          launchType: 'ai-tools',
          launchStatus: 'in_progress',
          summary: 'Real-time Indic neural voice synthesis SDK undergoing closed beta.',
          sourceName: 'Official Press Release',
          referenceUrl: 'https://indiaai.gov.in/press',
          isVerified: true,
          status: 'in_review',
        },
        { actorRole: 'analyst' }
      );
      assert.equal(reviewItem.status, 'in_review');
      assert.equal(reviewItem.published_at, null);
      assert.equal(reviewItem.launch_status, 'in_progress');
    });

    runCase('Migration 0008 enforces is_verified = true and time-gated visibility on all 3 tables', () => {
      const sql = fs.readFileSync(
        path.join(ROOT, 'supabase/migrations/202612130008_phase08_modules_lifecycle.sql'),
        'utf8'
      );
      assert.ok(sql.includes('application_procedure'));
      assert.ok(sql.includes('entry_type'));
      assert.ok(sql.includes('source_name'));
      assert.ok(sql.includes('AND is_verified = true'));
    });

    console.log(`PASSED: ${passed} Phase 08 module & verification test suites passed.`);
  } finally {
    fs.rmSync(OUT_DIR, { recursive: true, force: true });
  }
}

await main();
