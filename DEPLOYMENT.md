# REDIC PULSE — Production Deployment Guide

This guide documents end-to-end production provisioning for **REDIC PULSE** across **Supabase** (PostgreSQL, Auth, RLS, Storage) and **Vercel** (Next.js 16 App Router, HTTPS custom domains, security headers, and scheduled publishing Cron).

---

## Current Environment Status (Honest Pre-Flight Check)

As verified during Phase 12 preparation on this workstation:
- **Local Build & Codebase Readiness**: Production build (`npm run build`), TypeScript (`npm run typecheck`), automated suites (`db:validate`, `cms:test`, `modules:test`, `phase8:test`–`phase12:test`), security headers (`next.config.ts`, `vercel.json`), rate limiting, canonical SEO + JSON-LD, and Chrome 4-viewport QA run cleanly on localhost.
- **Unauthenticated External Services (User Action Required)**:
  - No `.env.local` or Supabase project credentials exist on this machine.
  - The Supabase CLI (`supabase`) is not installed locally.
  - The Vercel CLI (`/opt/homebrew/bin/vercel`) is installed, `.vercel/` is not linked, and `vercel whoami` requires interactive browser login (`Waiting for authentication...`).
  - Therefore, live Supabase database provisioning and live Vercel production deployment **have not been executed** from this sandbox and require your Supabase & Vercel account credentials.

---

## Part 1 — Provision Supabase Production Environment

### 1. Create Project & Apply Database Migrations
1. Create a production Supabase project in the **ap-south-1 (Mumbai)** region for optimal Indian latency.
2. Open **SQL Editor** (or use `supabase db push` after `supabase login` and `supabase link --project-ref <ref>`) and apply all 11 migrations in strict chronological order:
   1. `supabase/migrations/202612130001_enums_and_core_rbac.sql`
   2. `supabase/migrations/202612130002_editorial_and_media.sql`
   3. `supabase/migrations/202612130003_intelligence_modules.sql`
   4. `supabase/migrations/202612130004_engagement_governance_settings.sql`
   5. `supabase/migrations/202612130005_indexes_rls_and_storage.sql`
   6. `supabase/migrations/202612130006_cms_scheduled_publishing.sql`
   7. `supabase/migrations/202612130007_modules_and_market_provider.sql`
   8. `supabase/migrations/202612130008_phase08_modules_lifecycle.sql`
   9. `supabase/migrations/202612130009_future_research_intelligence.sql`
   10. `supabase/migrations/202612130010_auth_roles_preferences_history.sql`
   11. `supabase/migrations/202612130011_admin_security_and_visibility.sql`
3. Run `supabase/seed.sql` to populate the 5 RBAC roles, 7 intelligence categories, and initial `website_settings`.

### 2. Configure Supabase Auth URLs & Email Verification
In **Supabase Dashboard -> Authentication -> URL Configuration**:
- **Site URL**: `https://your-domain.com` (or `https://your-project.vercel.app`)
- **Redirect URLs** (add all applicable origins):
  - `https://your-domain.com/auth/callback`
  - `https://*.vercel.app/auth/callback`
- Under **Authentication -> Providers -> Email**: keep **Confirm email** enabled so verification (`/auth/callback`) and password recovery (`/reset-password`) flows function properly.

### 3. Bootstrap the Initial `super_admin` Account
Because Migration `0010` includes `guard_user_role_escalation()`, users signing up via the public UI default to `registered_user` and cannot self-promote. After your editorial lead registers via `/register`:
Run once inside the **Supabase SQL Editor** (`postgres` superuser role bypasses escalation restriction safely):

```sql
UPDATE public.users
SET role_id = (SELECT id FROM public.user_roles WHERE slug = 'super_admin')
WHERE email = 'founder@your-domain.com';
```

### 4. Verify Storage Buckets
Confirm in **Supabase -> Storage** that all 3 buckets exist from Migrations `0005` and `0011`:
- `public-media` (Public read, 10 MB limit)
- `research-reports` (Private bucket, 50 MB PDF limit — served strictly via signed URLs in `/api/research/[slug]/pdf`)
- `user-avatars` (Public read scoped to `<auth.uid()>/`, 5 MB limit)

---

## Part 2 — Deploy Frontend & API Routes to Vercel

### 1. Repository & Build Configuration
`vercel.json` is preconfigured in the repository root:
- `"framework": "nextjs"`
- `"crons"`: `{ "path": "/api/cron/publish-scheduled", "schedule": "0 2 * * *" }` (daily at `02:00 UTC`, compatible with Vercel Hobby & Pro plans; adjust cadence if upgrading on Pro).
- `"headers"`:
  - `/frames/(.*)` -> `Cache-Control: public, max-age=31536000, immutable`
  - `/(.*)` -> `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), microphone=(), geolocation=()`, `Strict-Transport-Security: max-age=31536000; includeSubDomains`

### 2. Deploy via CLI or Vercel Git Integration
Either connect `https://github.com/tanishqkumar87919-dot/REDIC-PULSE` in the Vercel Dashboard **Add New Project**, or deploy via terminal after authenticating:

```bash
vercel login
vercel link
```

Configure **Environment Variables** in Vercel (`Production` & `Preview`) matching [`ENVIRONMENT.md`](./ENVIRONMENT.md):
- `NEXT_PUBLIC_APP_URL` = `https://your-domain.com`
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` (mark Sensitive)
- `TWELVE_DATA_API_KEY` (optional, Sensitive)
- `ALPHA_VANTAGE_API_KEY` (optional, Sensitive)
- `CRON_SECRET` (generate with `openssl rand -hex 32`, Sensitive — Vercel automatically sends `Authorization: Bearer <CRON_SECRET>` to `/api/cron/publish-scheduled`)

Then promote to production:

```bash
vercel --prod
```

---

## Part 3 — Custom Domain & HTTPS Configuration

1. Open **Vercel Project -> Settings -> Domains -> Add Domain** (e.g. `redicpulse.in` and `www.redicpulse.in`).
2. Configure DNS at your registrar:
   - Apex (`redicpulse.in`): `A` record -> `76.76.21.21` (or DNS provider `ALIAS`/`ANAME` if supported)
   - Subdomain (`www`): `CNAME` record -> `cname.vercel-dns.com`
   - Prefer redirecting `www` -> apex (or vice versa) in Vercel Domain Settings and ensure `NEXT_PUBLIC_APP_URL` matches the primary canonical domain cleanly (no trailing slash).
3. Wait for automatic Let's Encrypt TLS certificate provisioning by Vercel (typically 1–5 minutes). Verify HTTPS + HSTS headers once active:

```bash
curl -I https://your-domain.com/
curl -s https://your-domain.com/api/health
curl -s https://your-domain.com/api/db-status
```

4. Confirm `/api/health` returns `"status": "connected"` and `/sitemap.xml` emits your production domain URLs cleanly.
