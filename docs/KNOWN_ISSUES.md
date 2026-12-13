# REDIC PULSE — Known Issues, Limitations & Production Readiness Gaps

This document records all honest operational limitations, unexecuted external environment checks, and known engineering considerations observed at the close of Phase 12 QA.

---

## 1. Deployment & Live Database Gaps (User Credentials Required)

1. **Vercel Production Deployment Not Executed**:
   - Vercel CLI (`/opt/homebrew/bin/vercel`) is present locally, but `.vercel/` is unlinked and no interactive authentication session exists in this environment (`vercel whoami` awaits browser login).
   - **Action Required**: Run `vercel login && vercel link`, set environment variables per [`../ENVIRONMENT.md`](../ENVIRONMENT.md), and run `vercel --prod` (or connect GitHub repo to Vercel Dashboard).
2. **Supabase Production Instance Not Connected (`.env.local` Absent)**:
   - Neither `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, nor `SUPABASE_SERVICE_ROLE_KEY` is configured on this workstation, and the `supabase` CLI is not installed locally.
   - **Consequence on QA Scope**: Authenticated end-to-end runtime database queries (live CMS publishing inside `/admin`, email verification callback `/auth/callback`, live `research-reports` signed PDF download, Postgres `RLS` enforcement on real auth JWTs, and `/api/cron/publish-scheduled` database promotion) were validated statically (`npm run db:validate`, unit suites, and unauthenticated fail-closed checks) rather than executed against a live cloud Supabase project.
   - **Action Required**: Provision Supabase, execute Migrations `0001`–`0011` + `seed.sql` as documented in [`../DEPLOYMENT.md`](../DEPLOYMENT.md), configure Auth URLs, promote initial `super_admin`, and verify `GET /api/db-status`.

---

## 2. Functional & Infrastructure Considerations

1. **Canonical URL Default (`http://localhost:3000`) When `NEXT_PUBLIC_APP_URL` Unset**:
   - During local QA without `.env.local`, `<link rel="canonical">`, `og:url`, and `/sitemap.xml` fall back to `http://localhost:3000` (`getPublicEnv().appUrl`).
   - **Remediation**: Always configure `NEXT_PUBLIC_APP_URL=https://<your-production-domain>` in Vercel Environment Variables before indexing or custom domain launch.
2. **In-Memory Sliding-Window Rate Limiter Per Serverless Isolate (`src/lib/security/rate-limit.ts`)**:
   - The rate limiter enforces `429 RATE_LIMITED` (`Retry-After` + `X-RateLimit-*` headers) using a bounded per-process sliding-window `Map` (`MAX_STORE_ENTRIES = 10_000`). On single-instance Node servers it is global; on multi-instance serverless platforms like Vercel Functions, quotas apply per warm isolate rather than globally across regions.
   - **Future Enhancement**: Swap the store backend inside `src/lib/security/rate-limit.ts` with Upstash Redis / Vercel KV when scaling high-volume multi-region traffic.
3. **Licensed Market Feeds Default to `Unavailable` Without Provider Keys**:
   - Without `TWELVE_DATA_API_KEY` or `ALPHA_VANTAGE_API_KEY`, `/markets` and homepage benchmark cards display truthful `Unavailable` notices with `0` invented prices. Daily Market Summaries and live provider sync require valid keys and/or admin-published PostgreSQL records.
4. **`/api/contact` Ticket Persistence**:
   - `/api/contact` enforces rate limiting and strict server-side payload validation and returns a reference ID (`RP-...`), but does not currently forward tickets to an SMTP/transactional email provider or dedicated support inbox table.
5. **141-Frame PNG Hero Asset Size (`/public/frames/*.png`)**:
   - The preserved 141-frame smooth-scroll hero loads frame PNGs on demand via priority scheduling (`ScrollSequenceShowcase.tsx`), and is now backed by `Cache-Control: public, max-age=31536000, immutable` headers in `next.config.ts` and `vercel.json`. Converting frames to AVIF/WebP image sequences in a future media pass could further reduce first-visit payload size on slow mobile networks.
6. **Vercel Hobby Plan Cron Cadence (`vercel.json`)**:
   - `vercel.json` schedules `/api/cron/publish-scheduled` once daily (`0 2 * * *` UTC) so deployments succeed on both Vercel Hobby and Pro plans. Editorial teams needing sub-hourly scheduled publication on Vercel Pro can tighten the cron schedule (e.g. `*/15 * * * *`) or trigger `POST /api/admin/cms/publish-due` from the Admin panel.
