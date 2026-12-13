import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import ts from 'typescript';

const ROOT = process.cwd();
const OUT_DIR = path.join(ROOT, '.modules-test-tmp');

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
    compileModule('src/config/env.ts', 'config/env.mjs');
    compileModule('src/lib/auth/rbac.ts', 'lib/auth/rbac.mjs');
    compileModule('src/lib/cms/rich-text.ts', 'lib/cms/rich-text.mjs');
    const beatsPath = compileModule('src/config/module-beats.ts', 'config/module-beats.mjs');
    const cmsValidationPath = compileModule('src/lib/cms/validation.ts', 'lib/cms/validation.mjs');
    const providerPath = compileModule('src/lib/markets/provider.ts', 'lib/markets/provider.mjs');
    const mktValidationPath = compileModule(
      'src/lib/markets/validation.ts',
      'lib/markets/validation.mjs'
    );
    const samplePath = compileModule(
      'src/lib/data/sample-content.ts',
      'lib/data/sample-content.mjs'
    );

    const beats = await import(pathToFileURL(beatsPath).href);
    const cmsVal = await import(pathToFileURL(cmsValidationPath).href);
    const provider = await import(pathToFileURL(providerPath).href);
    const mktVal = await import(pathToFileURL(mktValidationPath).href);
    const sample = await import(pathToFileURL(samplePath).href);

    let passed = 0;
    const runCase = (name, fn) => {
      fn();
      passed += 1;
      console.log(`  ✓ ${name}`);
    };
    const runAsync = async (name, fn) => {
      await fn();
      passed += 1;
      console.log(`  ✓ ${name}`);
    };

    console.log('Running REDIC PULSE Phase 07 Integrated Modules Tests...');

    runCase('Business (6 beats) and Technology (7 beats) cover all required sub-topics', () => {
      const bizLabels = beats.BUSINESS_BEATS.map((b) => b.label);
      assert.deepEqual(bizLabels, [
        'Startup Launches',
        'Funding Announcements',
        'Acquisitions',
        'Mergers',
        'Company Expansions',
        'Business Developments',
      ]);

      const techLabels = beats.TECHNOLOGY_BEATS.map((b) => b.label);
      assert.deepEqual(techLabels, [
        'Artificial Intelligence',
        'Machine Learning',
        'Robotics',
        'Cloud Computing',
        'Cybersecurity',
        'Semiconductors',
        'Emerging Technologies',
      ]);

      assert.equal(
        beats.matchesArticleBeat(
          {
            categorySlug: 'business-startups',
            moduleBeat: 'mergers',
            tags: [],
            title: 'Conglomerate Demerger Approved',
            summary: 'Board restructuring filing.',
          },
          'mergers'
        ),
        true
      );
      assert.equal(
        beats.matchesArticleBeat(
          {
            categorySlug: 'technology-ai',
            tags: ['Robotics'],
            title: 'Autonomous Cobot Line',
            summary: 'Warehouse robotics expansion.',
          },
          'robotics'
        ),
        true
      );
    });

    runCase('CMS article validation persists moduleBeat metadata and auto-tags cleanly', () => {
      const validated = cmsVal.validateArticleMutationInput(
        {
          title: 'Fintech Startup Acquires Payments Gateway for $85M',
          summary: 'Strategic buyout expands merchant acquiring rails across tier-2 Indian cities.',
          contentMarkdown: '## Transaction Structure\n\nAll-stock acquisition pending RBI nod.',
          categoryId: '11111111-1111-4111-8111-111111111111',
          status: 'published',
          moduleBeat: 'acquisitions',
          moduleMeta: { companyOrOrg: 'PayRail', highlightLabel: '$85M Buyout' },
          tags: ['RBI'],
        },
        { actorRole: 'editor' }
      );

      assert.equal(validated.metadata.moduleBeat, 'acquisitions');
      assert.equal(validated.metadata.moduleMeta.companyOrOrg, 'PayRail');
      assert.ok(validated.tags.some((t) => t.slug === 'acquisitions'));
    });

    runCase('Stock Market module includes all 6 required benchmarks & never invents sample prices', () => {
      const syms = provider.CANONICAL_MARKET_INSTRUMENTS.map((i) => i.symbol);
      assert.deepEqual(syms, [
        'NIFTY 50',
        'SENSEX',
        'BANK NIFTY',
        'GOLD',
        'SILVER',
        'USD/INR',
      ]);

      assert.equal(sample.SAMPLE_MARKET_UPDATES.length, 6);
      for (const item of sample.SAMPLE_MARKET_UPDATES) {
        assert.equal(item.valueLabel, 'Unavailable');
        assert.equal(item.hasVerifiedValue, false);
        assert.equal(item.dataStatus, 'unavailable');
      }
    });

    await runAsync(
      'Licensed provider service outputs Unavailable when API keys absent & parses valid JSON strictly',
      async () => {
        delete process.env.TWELVE_DATA_API_KEY;
        delete process.env.ALPHA_VANTAGE_API_KEY;

        const unconfigured = await provider.fetchLicensedProviderQuotes();
        assert.equal(unconfigured.configuredProviderName, null);
        assert.equal(unconfigured.quotes.length, 6);
        assert.equal(
          unconfigured.quotes.every(
            (q) => q.currentValue === null && q.dataStatus === 'unavailable'
          ),
          true
        );

        const niftyInst = provider.CANONICAL_MARKET_INSTRUMENTS[0];
        const validTd = provider.parseTwelveDataQuotePayload(
          niftyInst,
          {
            close: '24510.75',
            change: '124.50',
            percent_change: '0.51',
            datetime: '2026-12-13T15:30:00+05:30',
            is_market_open: false,
          },
          '2026-12-13T10:30:00.000Z'
        );
        assert.equal(validTd.currentValue, 24510.75);
        assert.equal(validTd.direction, 'up');
        assert.equal(validTd.dataStatus, 'delayed');
        assert.equal(validTd.providerName, 'Twelve Data');

        const errorTd = provider.parseTwelveDataQuotePayload(
          niftyInst,
          { status: 'error', code: 403, message: 'Grow plan required for NSE' },
          '2026-12-13T10:30:00.000Z'
        );
        assert.equal(errorTd.currentValue, null);
        assert.equal(errorTd.dataStatus, 'unavailable');
        const mappedErr = provider.licensedQuoteToMarketItem(errorTd);
        assert.equal(mappedErr.valueLabel, 'Unavailable');

        const usdInrInst = provider.CANONICAL_MARKET_INSTRUMENTS[5];
        const validAv = provider.parseAlphaVantageFxPayload(
          usdInrInst,
          {
            'Realtime Currency Exchange Rate': {
              '5. Exchange Rate': '84.4520',
              '6. Last Refreshed': '2026-12-13 10:15:00',
            },
          },
          '2026-12-13T10:30:00.000Z'
        );
        assert.equal(validAv.currentValue, 84.452);
        assert.equal(validAv.providerName, 'Alpha Vantage');
      }
    );

    runCase('Market & IPO validators block fabricated unavailable prices and validate bounds', () => {
      const unavail = mktVal.validateMarketUpdateInput(
        {
          symbol: 'NIFTY 50',
          name: 'NSE Nifty 50 Index',
          exchange: 'NSE',
          dataStatus: 'unavailable',
          currentValue: '99999', // must be stripped to null when unavailable
          sourceName: 'NSE',
          status: 'published',
        },
        { actorRole: 'editor' }
      );
      assert.equal(unavail.current_value, null);
      assert.equal(unavail.data_status, 'unavailable');

      assert.throws(
        () =>
          mktVal.validateMarketUpdateInput(
            {
              symbol: 'DAILY MARKET SUMMARY',
              name: 'Daily Market Wrap',
              exchange: 'NSE / BSE',
              dataStatus: 'delayed',
              isDailySummary: true,
              summary: 'Too short',
              sourceName: 'Editorial Desk',
              status: 'published',
            },
            { actorRole: 'editor' }
          ),
        /at least 15 characters/
      );

      assert.throws(
        () =>
          mktVal.validateIpoAnnouncementInput(
            {
              companyName: 'Invalid Band Ltd',
              sector: 'SaaS',
              priceBandMin: 500,
              priceBandMax: 400,
              status: 'draft',
            },
            { actorRole: 'editor' }
          ),
        /cannot be lower/
      );
    });

    runCase('SQL migration 0007 supports null market prices & delayed/unavailable statuses', () => {
      const sql = fs.readFileSync(
        path.join(ROOT, 'supabase/migrations/202612130007_modules_and_market_provider.sql'),
        'utf8'
      );
      assert.ok(sql.includes('ALTER COLUMN current_value DROP NOT NULL'));
      assert.ok(sql.includes("CHECK (data_status IN ('live', 'delayed', 'unavailable'))"));
      assert.ok(sql.includes('is_daily_summary'));
    });

    console.log(`PASSED: ${passed} Phase 07 integrated module tests passed.`);
  } finally {
    fs.rmSync(OUT_DIR, { recursive: true, force: true });
  }
}

await main();
