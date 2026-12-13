import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import ts from 'typescript';

const ROOT = process.cwd();
const OUT_DIR = path.join(ROOT, '.phase12-test-tmp');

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

function collectSourceFiles(dir, result = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      collectSourceFiles(full, result);
    } else if (/\.(ts|tsx)$/.test(entry.name)) {
      result.push(full);
    }
  }
  return result;
}

async function main() {
  fs.rmSync(OUT_DIR, { recursive: true, force: true });

  try {
    compileModule('src/types/api.ts', 'types/api.mjs');
    compileModule('src/types/content.ts', 'types/content.mjs');
    const errorsPath = compileModule('src/lib/api/errors.ts', 'lib/api/errors.mjs');
    const rateLimitPath = compileModule(
      'src/lib/security/rate-limit.ts',
      'lib/security/rate-limit.mjs'
    );
    compileModule('src/config/env.ts', 'config/env.mjs');
    compileModule('src/config/site.ts', 'config/site.mjs');
    const seoPath = compileModule('src/lib/seo/structured-data.ts', 'lib/seo/structured-data.mjs');

    const apiErrors = await import(pathToFileURL(errorsPath).href);
    const rateLimit = await import(pathToFileURL(rateLimitPath).href);
    const seo = await import(pathToFileURL(seoPath).href);

    let passed = 0;
    const runCase = (name, fn) => {
      fn();
      passed += 1;
      console.log(`  ✓ ${name}`);
    };

    console.log('Running REDIC PULSE Phase 12 Production Security, SEO & Performance Tests...');

    runCase('Rate limiter enforces sliding-window quotas, Retry-After headers, and IP isolation', () => {
      rateLimit.resetRateLimitStoreForTests();
      const rule = { id: 'test-rule', maxRequests: 3, windowMs: 60_000 };
      const t0 = 1_700_000_000_000;

      const r1 = rateLimit.consumeRateLimit('198.51.100.10', rule, t0);
      const r2 = rateLimit.consumeRateLimit('198.51.100.10', rule, t0 + 100);
      const r3 = rateLimit.consumeRateLimit('198.51.100.10', rule, t0 + 200);
      assert.equal(r1.allowed, true);
      assert.equal(r1.remaining, 2);
      assert.equal(r2.remaining, 1);
      assert.equal(r3.remaining, 0);

      const blocked = rateLimit.consumeRateLimit('198.51.100.10', rule, t0 + 300);
      assert.equal(blocked.allowed, false);
      assert.equal(blocked.remaining, 0);
      assert.ok(Number(blocked.headers['Retry-After']) >= 1);
      assert.equal(blocked.headers['X-RateLimit-Limit'], '3');

      // Different IP keeps an independent quota bucket
      const otherIp = rateLimit.consumeRateLimit('198.51.100.11', rule, t0 + 300);
      assert.equal(otherIp.allowed, true);
      assert.equal(otherIp.remaining, 2);

      // Expired window recovers
      const recovered = rateLimit.consumeRateLimit('198.51.100.10', rule, t0 + 60_005);
      assert.equal(recovered.allowed, true);
    });

    runCase('enforceRateLimit throws RateLimitError (429) and extractClientIdentifier bounds key size', () => {
      rateLimit.resetRateLimitStoreForTests();
      const oversizedIp = '203.0.113.5,'.padEnd(250, 'x');
      const req = new Request('http://localhost:3000/api/contact', {
        method: 'POST',
        headers: { 'x-forwarded-for': `${oversizedIp}, 10.0.0.1` },
      });
      const extracted = rateLimit.extractClientIdentifier(req);
      assert.ok(extracted.length <= 128);

      const strictRule = { id: 'strict', maxRequests: 1, windowMs: 10_000 };
      rateLimit.enforceRateLimit(req, strictRule);
      assert.throws(
        () => rateLimit.enforceRateLimit(req, strictRule, 'Slow down'),
        (err) => {
          assert.ok(err instanceof apiErrors.RateLimitError);
          assert.equal(err.statusCode, 429);
          assert.equal(err.code, 'RATE_LIMITED');
          assert.ok(Number(err.headers['Retry-After']) >= 1);
          return true;
        }
      );
    });

    runCase('serializeJsonLd neutralizes script-tag breakout payloads (<, >, &)', () => {
      const dangerous = {
        headline: '</script><script>alert("xss")</script> & More > 0',
      };
      const serialized = seo.serializeJsonLd(dangerous);
      assert.equal(serialized.includes('<'), false);
      assert.equal(serialized.includes('>'), false);
      assert.equal(serialized.includes('&'), false);
      assert.ok(serialized.includes('\\u003c/script\\u003e'));
      assert.deepEqual(JSON.parse(serialized), dangerous);
    });

    runCase('SEO structured-data and canonical metadata builders emit valid schema.org payloads', () => {
      const org = seo.buildOrganizationJsonLd();
      const site = seo.buildWebsiteJsonLd();
      const breadcrumb = seo.buildBreadcrumbJsonLd([
        { name: 'Home', path: '/' },
        { name: 'Markets', path: '/markets' },
      ]);
      const meta = seo.buildPublicPageMetadata({
        title: 'Markets Desk',
        description: 'NSE and BSE coverage.',
        path: '/markets',
      });
      const privateMeta = seo.buildPublicPageMetadata({
        title: 'Profile',
        description: 'Private account.',
        path: '/profile',
        noIndex: true,
      });

      assert.equal(org['@type'], 'NewsMediaOrganization');
      assert.equal(site['@type'], 'WebSite');
      assert.equal(breadcrumb['@type'], 'BreadcrumbList');
      assert.equal(breadcrumb.itemListElement.length, 2);
      assert.equal(meta.alternates.canonical, '/markets');
      assert.equal(meta.openGraph.url, '/markets');
      assert.deepEqual(privateMeta.robots, { index: false, follow: false });
    });

    runCase('All 8 sensitive/public mutation & download API routes enforce rate limits', () => {
      const guardedRoutes = [
        'src/app/api/contact/route.ts',
        'src/app/api/briefing-preferences/route.ts',
        'src/app/api/auth/login/route.ts',
        'src/app/api/auth/register/route.ts',
        'src/app/api/auth/forgot-password/route.ts',
        'src/app/api/auth/resend-verification/route.ts',
        'src/app/api/admin/auth/login/route.ts',
        'src/app/api/research/[slug]/pdf/route.ts',
      ];
      for (const relPath of guardedRoutes) {
        const content = fs.readFileSync(path.join(ROOT, relPath), 'utf8');
        assert.ok(
          content.includes('enforceRateLimit('),
          `${relPath} must call enforceRateLimit(...)`
        );
      }
    });

    runCase('Client components and client hooks never access server-only secrets or admin client', () => {
      const forbiddenTokens = [
        'process.env.SUPABASE_SERVICE_ROLE_KEY',
        'process.env.TWELVE_DATA_API_KEY',
        'process.env.ALPHA_VANTAGE_API_KEY',
        'process.env.CRON_SECRET',
        'createSupabaseAdminClient',
        '@/lib/supabase/admin',
      ];

      const files = collectSourceFiles(path.join(ROOT, 'src'));
      for (const file of files) {
        const content = fs.readFileSync(file, 'utf8');
        const isClient =
          content.includes("'use client'") ||
          content.includes('"use client"') ||
          file.includes(`${path.sep}src${path.sep}components${path.sep}`);

        if (isClient) {
          for (const token of forbiddenTokens) {
            assert.equal(
              content.includes(token),
              false,
              `Secret/admin symbol ${token} leaked into client-adjacent file ${path.relative(ROOT, file)}`
            );
          }
        }
      }
    });

    runCase('Production config (next.config.ts, vercel.json, cron, robots, sitemap) meets deployment standards', () => {
      const nextCfg = fs.readFileSync(path.join(ROOT, 'next.config.ts'), 'utf8');
      assert.ok(nextCfg.includes('poweredByHeader: false'));
      assert.ok(nextCfg.includes('compress: true'));
      assert.ok(nextCfg.includes("'image/avif'"));
      assert.ok(nextCfg.includes('/frames/:path*'));
      assert.ok(nextCfg.includes('X-Content-Type-Options'));
      assert.ok(nextCfg.includes('Strict-Transport-Security'));

      const vercelRaw = fs.readFileSync(path.join(ROOT, 'vercel.json'), 'utf8');
      const vercelCfg = JSON.parse(vercelRaw);
      assert.equal(vercelCfg.framework, 'nextjs');
      assert.ok(
        vercelCfg.crons.some((c) => c.path === '/api/cron/publish-scheduled'),
        'vercel.json must configure scheduled publishing cron'
      );
      assert.ok(
        vercelCfg.headers.some((h) => h.source === '/frames/(.*)'),
        'vercel.json must configure immutable caching on /frames/(.*)'
      );

      const cronSrc = fs.readFileSync(
        path.join(ROOT, 'src/app/api/cron/publish-scheduled/route.ts'),
        'utf8'
      );
      assert.ok(cronSrc.includes('export async function POST'));
      assert.ok(cronSrc.includes('export async function GET'));

      assert.equal(fs.existsSync(path.join(ROOT, 'src/app/robots.ts')), true);
      assert.equal(fs.existsSync(path.join(ROOT, 'src/app/sitemap.ts')), true);
      assert.equal(fs.existsSync(path.join(ROOT, '.env.example')), true);
    });

    console.log(`\nPhase 12 production verification passed: ${passed}/${passed} checks.`);
  } finally {
    fs.rmSync(OUT_DIR, { recursive: true, force: true });
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
