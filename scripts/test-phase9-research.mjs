import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import ts from 'typescript';

const ROOT = process.cwd();
const OUT_DIR = path.join(ROOT, '.phase9-test-tmp');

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

const VALID_NINE_SECTIONS = {
  overview: 'Baseline industry footprint and value-chain structure observed across India.',
  currentSituation: 'Operational capacity, active regulatory mandates, and institutional filings.',
  importantCompanies: 'Primary domestic manufacturers, labs, utilities, and platform operators.',
  governmentInitiatives: 'Notified ministry frameworks, PLI guidelines, and statutory agencies.',
  marketDevelopments: 'Recent capex announcements, commissionings, and policy circular updates.',
  growthDrivers: 'Structural demand expansion, grid/fab buildout, and export integration trends.',
  challenges: 'Supply-chain bottlenecks, capex payback, and standards compliance hurdles.',
  potentialOpportunities:
    'Editorial assessment of domestic component localization and R&D niches.',
  futureOutlook:
    'Analytical outlook distinguishing verified capacity pipelines from scenario forecasts.',
};

const VALID_REF = {
  title: 'Ministry of Electronics & Information Technology Official Portal',
  url: 'https://www.meity.gov.in/',
  sourceType: 'government',
  classification: 'factual',
};

async function main() {
  fs.rmSync(OUT_DIR, { recursive: true, force: true });

  try {
    compileModule('src/lib/api/errors.ts', 'lib/api/errors.mjs');
    compileModule('src/lib/auth/rbac.ts', 'lib/auth/rbac.mjs');
    compileModule('src/lib/cms/rich-text.ts', 'lib/cms/rich-text.mjs');
    compileModule('src/config/module-beats.ts', 'config/module-beats.mjs');
    compileModule('src/lib/cms/validation.ts', 'lib/cms/validation.mjs');
    const industriesPath = compileModule(
      'src/config/future-industries.ts',
      'config/future-industries.mjs'
    );
    const valPath = compileModule(
      'src/lib/research/validation.ts',
      'lib/research/validation.mjs'
    );
    const samplePath = compileModule(
      'src/lib/data/sample-content.ts',
      'lib/data/sample-content.mjs'
    );

    const industries = await import(pathToFileURL(industriesPath).href);
    const researchVal = await import(pathToFileURL(valPath).href);
    const sampleData = await import(pathToFileURL(samplePath).href);

    let passed = 0;
    const runCase = (name, fn) => {
      fn();
      passed += 1;
      console.log(`  ✓ ${name}`);
    };

    console.log('Running REDIC PULSE Phase 09 Research & Future Markets Tests...');

    runCase('All 10 canonical Future Research Categories and 9 industry sections exist', () => {
      assert.deepEqual(
        industries.FUTURE_RESEARCH_CATEGORIES.map((c) => c.name),
        [
          'Artificial Intelligence',
          'Semiconductor Manufacturing',
          'Renewable Energy',
          'Electric Vehicles',
          'Defence Manufacturing',
          'Space Technology',
          'Biotechnology',
          'Fintech',
          'Agriculture Technology',
          'Infrastructure and Logistics',
        ]
      );

      assert.equal(industries.RESEARCH_SECTION_LABELS.length, 9);
      const factualCount = industries.RESEARCH_SECTION_LABELS.filter(
        (s) => s.classification === 'FACTUAL / CONTEXT'
      ).length;
      const forecastCount = industries.RESEARCH_SECTION_LABELS.filter(
        (s) => s.classification === 'FORECAST / OPINION'
      ).length;
      assert.equal(factualCount, 7);
      assert.equal(forecastCount, 2);

      for (const cat of industries.FUTURE_RESEARCH_CATEGORIES) {
        for (const sec of industries.RESEARCH_SECTION_LABELS) {
          assert.ok(
            cat.defaultFrameworkSections[sec.key]?.length >= 20,
            `Category ${cat.slug} missing default section ${sec.key}`
          );
        }
      }
    });

    runCase('Statistics validator rejects unsourced or fabricated metrics and unsafe URLs', () => {
      assert.throws(() => {
        researchVal.validateStatisticsArray([
          {
            label: 'Invented Market Share',
            value: '74.2%',
            sourceName: '',
            sourceUrl: '',
            kind: 'factual',
          },
        ]);
      }, /cited source name/i);

      assert.throws(() => {
        researchVal.validateStatisticsArray([
          {
            label: 'Unsafe URL Stat',
            value: '10',
            sourceName: 'Test',
            sourceUrl: 'javascript:alert(1)',
            kind: 'factual',
          },
        ]);
      }, /valid http/i);

      const cleaned = researchVal.validateStatisticsArray([
        {
          label: 'India AI Mission Cabinet Outlay',
          value: '10,371.92',
          unit: 'INR Crore',
          period: 'FY24 Approval',
          sourceName: 'PIB / MeitY Release',
          sourceUrl: 'https://pib.gov.in/',
          kind: 'factual',
        },
        {
          label: 'Scenario Projection Only',
          value: '5-Year',
          sourceName: 'Editorial Range',
          sourceUrl: 'https://www.meity.gov.in/',
          kind: 'forecast',
        },
      ]);
      assert.equal(cleaned.length, 2);
      assert.equal(cleaned[0].kind, 'factual');
      assert.equal(cleaned[1].kind, 'forecast');
    });

    runCase('Chart validator enforces 2+ finite points, unit, and source attribution', () => {
      assert.throws(() => {
        researchVal.validateChartsArray([
          {
            title: 'Single Point Chart',
            unit: 'GW',
            chartType: 'bar',
            kind: 'factual',
            sourceName: 'MNRE',
            points: [{ label: '2024', value: 100 }],
          },
        ]);
      }, /at least 2/i);

      assert.throws(() => {
        researchVal.validateChartsArray([
          {
            title: 'Non-Numeric Point',
            unit: 'GW',
            chartType: 'line',
            kind: 'forecast',
            sourceName: 'CEA',
            points: [
              { label: '2024', value: 10 },
              { label: '2025', value: 'not-a-number' },
            ],
          },
        ]);
      }, /non-numeric/i);

      const validCharts = researchVal.validateChartsArray([
        {
          title: 'Factual Series',
          unit: 'MW',
          chartType: 'line',
          kind: 'factual',
          sourceName: 'Central Electricity Authority',
          points: [
            { label: 'FY23', value: 120 },
            { label: 'FY24', value: 145 },
          ],
        },
      ]);
      assert.equal(validCharts.length, 1);
      assert.equal(validCharts[0].points[1].value, 145);
    });

    runCase('PDF validator rejects non-PDF MIME, empty files, and >50MB binaries', () => {
      assert.throws(() => researchVal.validatePdfUploadFile(null), /PDF file/i);
      assert.throws(
        () =>
          researchVal.validatePdfUploadFile(
            new File([new Uint8Array([1, 2, 3])], 'image.png', { type: 'image/png' })
          ),
        /application\/pdf/i
      );
      assert.throws(
        () =>
          researchVal.validatePdfUploadFile(
            new File([], 'empty.pdf', { type: 'application/pdf' })
          ),
        /between 1 byte/i
      );

      const oversized = new File([new Uint8Array([0x25])], 'huge.pdf', {
        type: 'application/pdf',
      });
      Object.defineProperty(oversized, 'size', { value: 51 * 1024 * 1024 });
      assert.throws(() => researchVal.validatePdfUploadFile(oversized), /50 MB/i);

      const validPdf = researchVal.validatePdfUploadFile(
        new File([new TextEncoder().encode('%PDF-1.4\n')], 'report.pdf', {
          type: 'application/pdf',
        })
      );
      assert.equal(validPdf.type, 'application/pdf');
    });

    runCase('Industry study enforces 9 sections, verification, RBAC, and optional blank CAGR', () => {
      // Unverified publish blocked
      assert.throws(() => {
        researchVal.validateIndustryStudyInput(
          {
            title: 'Semiconductor Manufacturing Dossier',
            researchCategory: 'semiconductor-manufacturing',
            summary: 'Baseline fabs and ATMP pipeline across India.',
            sections: VALID_NINE_SECTIONS,
            references: [VALID_REF],
            isVerified: false,
            status: 'published',
          },
          { actorRole: 'editor' }
        );
      }, /verified before scheduling or publishing/i);

      // Missing section blocked on publish
      assert.throws(() => {
        researchVal.validateIndustryStudyInput(
          {
            title: 'Semiconductor Manufacturing Dossier',
            researchCategory: 'semiconductor-manufacturing',
            summary: 'Baseline fabs and ATMP pipeline across India.',
            sections: { ...VALID_NINE_SECTIONS, challenges: '' },
            references: [VALID_REF],
            isVerified: true,
            status: 'published',
          },
          { actorRole: 'editor' }
        );
      }, /All 9 industry sections/i);

      // Analyst blocked from direct publish, allowed draft/in_review
      assert.throws(() => {
        researchVal.validateIndustryStudyInput(
          {
            title: 'Semiconductor Manufacturing Dossier',
            researchCategory: 'semiconductor-manufacturing',
            summary: 'Baseline fabs and ATMP pipeline across India.',
            sections: VALID_NINE_SECTIONS,
            references: [VALID_REF],
            isVerified: true,
            status: 'published',
          },
          { actorRole: 'analyst' }
        );
      }, /only editors and admins/i);

      // Valid editor publish with blank CAGR (no invented CAGR!)
      const published = researchVal.validateIndustryStudyInput(
        {
          title: 'Semiconductor Manufacturing Dossier',
          researchCategory: 'semiconductor-manufacturing',
          summary: 'Baseline fabs and ATMP pipeline across India.',
          projectedCagr: '',
          horizonYears: 5,
          sections: VALID_NINE_SECTIONS,
          references: [VALID_REF],
          isVerified: true,
          status: 'published',
        },
        { actorRole: 'editor' }
      );
      assert.equal(published.status, 'published');
      assert.equal(published.projected_cagr, null);
      assert.equal(published.is_verified, true);
      assert.ok(published.published_at);

      // Valid schedule requires timestamp
      const futureIso = new Date(Date.now() + 86_400_000).toISOString();
      const scheduled = researchVal.validateIndustryStudyInput(
        {
          title: 'Scheduled EV Dossier',
          researchCategory: 'electric-vehicles',
          summary: 'EV charging corridors and ACC battery allocation review.',
          sections: VALID_NINE_SECTIONS,
          references: [VALID_REF],
          isVerified: true,
          scheduledAt: futureIso,
          status: 'scheduled',
        },
        { actorRole: 'admin' }
      );
      assert.equal(scheduled.status, 'scheduled');
      assert.equal(scheduled.published_at, null);
      assert.equal(scheduled.scheduled_at, futureIso);
    });

    runCase('Research report validator links PDF media UUID, subscriber flag, and references', () => {
      assert.throws(() => {
        researchVal.validateResearchReportInput(
          {
            title: 'Report Without References',
            researchCategory: 'fintech',
            summary: 'UPI cross-border linkages and regulated fintech infrastructure review.',
            references: [],
            isVerified: true,
            status: 'published',
          },
          { actorRole: 'editor' }
        );
      }, /primary reference/i);

      const mediaUuid = '11111111-1111-4111-8111-111111111111';
      const validReport = researchVal.validateResearchReportInput(
        {
          title: 'Space Technology Launch Readiness Review',
          researchCategory: 'space-technology',
          summary: 'IN-SPACe regulatory milestones and launch pad licensing structure.',
          reportMediaId: mediaUuid,
          isSubscriberOnly: true,
          pageCount: null,
          references: [
            VALID_REF,
            {
              title: 'Analytical Commercial Capacity Scenario',
              url: 'https://www.inspace.gov.in/',
              sourceType: 'analysis',
              classification: 'forecast_opinion',
            },
          ],
          isVerified: true,
          status: 'published',
        },
        { actorRole: 'editor' }
      );

      assert.equal(validReport.report_media_id, mediaUuid);
      assert.equal(validReport.is_subscriber_only, true);
      assert.equal(validReport.page_count, null);
      assert.equal(validReport.is_verified, true);
    });

    runCase('Sample content has zero invented CAGR/pageCount numbers and SQL migration 0009 enforces RLS', () => {
      for (const s of sampleData.SAMPLE_INDUSTRY_RESEARCH) {
        assert.equal(
          s.projectedCagr,
          null,
          `Sample study "${s.slug}" must not carry unverified CAGR`
        );
      }
      for (const r of sampleData.SAMPLE_RESEARCH_REPORTS) {
        assert.equal(
          r.pageCount,
          null,
          `Sample report "${r.slug}" must not carry invented pageCount`
        );
      }

      const migSql = fs.readFileSync(
        path.join(ROOT, 'supabase/migrations/202612130009_future_research_intelligence.sql'),
        'utf8'
      );
      assert.match(migSql, /ADD COLUMN IF NOT EXISTS research_category/i);
      assert.match(migSql, /ADD COLUMN IF NOT EXISTS sections jsonb/i);
      assert.match(migSql, /ADD COLUMN IF NOT EXISTS statistics jsonb/i);
      assert.match(migSql, /ADD COLUMN IF NOT EXISTS charts jsonb/i);
      assert.match(migSql, /ADD COLUMN IF NOT EXISTS references_list jsonb/i);
      assert.match(migSql, /industry_research_public_read/);
      assert.match(migSql, /research_reports_public_read/);
      assert.match(migSql, /is_verified = true/);
    });

    console.log(`\nAll ${passed} Phase 09 verification tests passed cleanly.`);
  } finally {
    fs.rmSync(OUT_DIR, { recursive: true, force: true });
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
