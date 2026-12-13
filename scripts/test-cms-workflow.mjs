import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import ts from 'typescript';

const ROOT = process.cwd();
const OUT_DIR = path.join(ROOT, '.cms-test-tmp');

function compileModule(relPath, outRelPath) {
  const fullSrc = path.join(ROOT, relPath);
  const source = fs.readFileSync(fullSrc, 'utf8');

  // Rewrite @/* path aliases cleanly to relative paths inside OUT_DIR
  const rewritten = source.replace(
    /from\s+['"]@\/([^'"]+)['"]/g,
    (_m, targetPath) => {
      const targetOut = path.join(OUT_DIR, `${targetPath}.mjs`);
      const currentOutDir = path.dirname(path.join(OUT_DIR, outRelPath));
      let rel = path.relative(currentOutDir, targetOut).replace(/\\/g, '/');
      if (!rel.startsWith('.')) rel = `./${rel}`;
      return `from '${rel}'`;
    }
  );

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
    compileModule('src/config/module-beats.ts', 'config/module-beats.mjs');
    compileModule('src/lib/auth/rbac.ts', 'lib/auth/rbac.mjs');
    const richTextPath = compileModule('src/lib/cms/rich-text.ts', 'lib/cms/rich-text.mjs');
    const validationPath = compileModule('src/lib/cms/validation.ts', 'lib/cms/validation.mjs');

    const richText = await import(pathToFileURL(richTextPath).href);
    const validation = await import(pathToFileURL(validationPath).href);

    let passed = 0;
    const runCase = (name, fn) => {
      fn();
      passed += 1;
      console.log(`  ✓ ${name}`);
    };

    console.log('Running REDIC PULSE Phase 06 CMS Workflow Tests...');

    runCase('Rich text parser & serializer preserve all 8 editorial formats', () => {
      const sampleMarkdown = [
        '## India Semiconductor Supply Chain',
        '',
        'Domestic packaging fabs reached **2.4x capacity** with *strong* backing from [MeitY](https://meity.gov.in).',
        '',
        '- Multi-wafer OSAT lines in Gujarat',
        '- Design-linked incentive approvals in Bengaluru',
        '',
        '1. Submit DPR application',
        '2. Clear sovereign fab audit',
        '',
        '> Sovereign compute and ATMP packaging remain critical pillars for 2030 exports.',
        '> — Ministry of Electronics & IT',
        '',
        '![Fabrication Cleanroom](https://example.supabase.co/storage/v1/object/public/public-media/fab.png "Gujarat OSAT facility milestone")',
      ].join('\n');

      const blocks = richText.parseMarkdownToBlocks(sampleMarkdown);
      assert.equal(blocks.length, 6);
      assert.equal(blocks[0].type, 'heading');
      assert.equal(blocks[0].level, 2);
      assert.equal(blocks[1].type, 'paragraph');
      assert.equal(blocks[2].type, 'bullet_list');
      assert.deepEqual(blocks[2].items.length, 2);
      assert.equal(blocks[3].type, 'ordered_list');
      assert.equal(blocks[4].type, 'blockquote');
      assert.equal(blocks[4].attribution, 'Ministry of Electronics & IT');
      assert.equal(blocks[5].type, 'image');
      assert.equal(blocks[5].caption, 'Gujarat OSAT facility milestone');

      const reserialized = richText.serializeBlocksToMarkdown(blocks);
      const reparsed = richText.parseMarkdownToBlocks(reserialized);
      assert.equal(reparsed.length, 6);
      assert.equal(reparsed[4].attribution, 'Ministry of Electronics & IT');
      assert.equal(reparsed[5].caption, 'Gujarat OSAT facility milestone');
    });

    runCase('Inline link and media sanitizer rejects XSS protocols cleanly', () => {
      assert.equal(richText.isSafeLinkUrl('https://rbi.org.in/circular'), true);
      assert.equal(richText.isSafeLinkUrl('/news/india-semiconductor'), true);
      assert.equal(richText.isSafeLinkUrl('javascript:alert(1)'), false);
      assert.equal(richText.isSafeLinkUrl('data:text/html,<script>'), false);
      assert.equal(richText.isSafeLinkUrl('//evil.example.com'), false);

      const tokens = richText.parseInlineTokens('Click [bad](javascript:alert(1)) and [good](https://rbi.org.in)');
      assert.equal(tokens.some((t) => t.type === 'link' && t.href.includes('javascript:')), false);
      assert.equal(tokens.some((t) => t.type === 'link' && t.href === 'https://rbi.org.in'), true);
    });

    const catUuid = '11111111-1111-4111-8111-111111111111';
    const authorUuid = '22222222-2222-4222-8222-222222222222';
    const mediaUuid = '33333333-3333-4333-8333-333333333333';

    runCase('Draft & Pending Review keep publishedAt/scheduledAt null (unpublished privacy)', () => {
      const draft = validation.validateArticleMutationInput(
        {
          title: 'RBI Liquidity Framework Q4 Brief',
          summary: 'Concise analysis of RBI variable rate repo operations across scheduled banks.',
          contentMarkdown: '## Liquidity Outlook\n\nOvernight call rates stabilized near repo levels.',
          categoryId: catUuid,
          authorId: authorUuid,
          coverMediaId: mediaUuid,
          status: 'draft',
          tags: ['RBI', 'Liquidity', 'rbi'],
          sources: [{ sourceName: 'RBI Press Release', sourceUrl: 'https://rbi.org.in/pr/1' }],
        },
        { actorRole: 'analyst' }
      );
      assert.equal(draft.status, 'draft');
      assert.equal(draft.publishedAt, null);
      assert.equal(draft.scheduledAt, null);
      assert.equal(draft.tags.length, 2); // Deduplicated case-insensitively
      assert.equal(draft.sources.length, 1);

      const inReview = validation.validateArticleMutationInput(
        {
          title: 'RBI Liquidity Framework Q4 Brief',
          summary: 'Concise analysis of RBI variable rate repo operations across scheduled banks.',
          contentMarkdown: '## Liquidity Outlook\n\nOvernight call rates stabilized near repo levels.',
          categoryId: catUuid,
          status: 'in_review',
        },
        { actorRole: 'analyst' }
      );
      assert.equal(inReview.status, 'in_review');
      assert.equal(inReview.publishedAt, null);
    });

    runCase('RBAC blocks analysts from scheduling, publishing, or archiving', () => {
      for (const restrictedStatus of ['scheduled', 'published', 'archived']) {
        assert.throws(
          () =>
            validation.validateArticleMutationInput(
              {
                title: 'Restricted Publish Attempt',
                summary: 'Analysts should not be able to publish or schedule without editor review.',
                contentMarkdown: '## Content Body\n\nFull editorial body longer than twenty characters.',
                categoryId: catUuid,
                status: restrictedStatus,
                scheduledAt: '2026-12-20T10:00:00.000Z',
              },
              { actorRole: 'analyst' }
            ),
          /only editors and admins/i
        );
      }
    });

    runCase('Scheduled requires valid timestamp and keeps article private until due', () => {
      assert.throws(
        () =>
          validation.validateArticleMutationInput(
            {
              title: 'Scheduled Sovereign Bond Issuance',
              summary: 'Green bond tranche scheduled for Friday morning editorial release.',
              contentMarkdown: '## Green Bond Tranche\n\nDetailed breakdown of 10Y sovereign green yields.',
              categoryId: catUuid,
              status: 'scheduled',
            },
            { actorRole: 'editor' }
          ),
        /scheduled date and time/i
      );

      const scheduled = validation.validateArticleMutationInput(
        {
          title: 'Scheduled Sovereign Bond Issuance',
          summary: 'Green bond tranche scheduled for Friday morning editorial release.',
          contentMarkdown: '## Green Bond Tranche\n\nDetailed breakdown of 10Y sovereign green yields.',
          categoryId: catUuid,
          status: 'scheduled',
          scheduledAt: '2026-12-25T09:00:00.000Z',
        },
        { actorRole: 'editor' }
      );
      assert.equal(scheduled.status, 'scheduled');
      assert.equal(scheduled.scheduledAt, '2026-12-25T09:00:00.000Z');
      assert.equal(scheduled.publishedAt, null);
    });

    runCase('Published sets publishedAt and Archived revokes public visibility', () => {
      const published = validation.validateArticleMutationInput(
        {
          title: 'SEBI Derivative Rules Update',
          summary: 'Contract sizing adjustments take effect next expiry cycle across index options.',
          contentMarkdown: '## Contract Rules\n\nDetailed regulatory analysis of SEBI circular.',
          categoryId: catUuid,
          status: 'published',
        },
        { actorRole: 'admin' }
      );
      assert.equal(published.status, 'published');
      assert.ok(published.publishedAt);
      assert.equal(published.scheduledAt, null);

      const archived = validation.validateArticleMutationInput(
        {
          title: 'SEBI Derivative Rules Update',
          summary: 'Contract sizing adjustments take effect next expiry cycle across index options.',
          contentMarkdown: '## Contract Rules\n\nDetailed regulatory analysis of SEBI circular.',
          categoryId: catUuid,
          status: 'archived',
        },
        { actorRole: 'editor', existingPublishedAt: published.publishedAt }
      );
      assert.equal(archived.status, 'archived');
      assert.equal(archived.publishedAt, null);
    });

    runCase('Source URLs, author validation, and image file validation enforce strict constraints', () => {
      assert.throws(
        () =>
          validation.normalizeSources([
            { sourceName: 'Malicious', sourceUrl: 'javascript:alert(1)' },
          ]),
        /http:\/\/ or https:\/\//
      );

      const author = validation.validateAuthorInput({
        displayName: 'Ananya Deshmukh',
        roleTitle: 'Senior Markets Correspondent',
        beatCategoryId: catUuid,
      });
      assert.equal(author.slug, 'ananya-deshmukh');

      const validImg = new File([new Uint8Array(128)], 'chart.png', { type: 'image/png' });
      assert.equal(validation.validateImageUploadFile(validImg).name, 'chart.png');

      const invalidImg = new File([new Uint8Array(128)], 'payload.svg', { type: 'image/svg+xml' });
      assert.throws(() => validation.validateImageUploadFile(invalidImg), /PNG, JPEG, and WebP/);
    });

    runCase('SQL migration 0006 enforces scheduled status & public RLS time gate', () => {
      const sql = fs.readFileSync(
        path.join(ROOT, 'supabase/migrations/202612130006_cms_scheduled_publishing.sql'),
        'utf8'
      );
      assert.ok(sql.includes("ADD VALUE 'scheduled'"));
      assert.ok(sql.includes('ADD COLUMN IF NOT EXISTS scheduled_at timestamptz'));
      assert.ok(sql.includes("status = 'published' AND (published_at IS NULL OR published_at <= now())"));
    });

    console.log(`PASSED: ${passed} CMS workflow & validation test suites passed.`);
  } finally {
    fs.rmSync(OUT_DIR, { recursive: true, force: true });
  }
}

await main();
