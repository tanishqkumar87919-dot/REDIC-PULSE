# REDIC PULSE — Environment Configuration Documentation

This document describes every environment variable recognized by **REDIC PULSE**, its exposure scope, validation rules enforced in [`src/config/env.ts`](./src/config/env.ts), and setup instructions for local development and Vercel production deployments.

---

## 1. Template Reference (`.env.example`)

Copy `.env.example` to `.env.local` for local development (never commit `.env.local` or secret values to Git):

```bash
cp .env.example .env.local
```

---

## 2. Variable Catalog

All environment lookups flow through centralized helpers in `src/config/env.ts` and `src/app/api/cron/publish-scheduled/route.ts`.

| Variable | Exposure | Required? | Default / Fallback | Purpose |
| :--- | :--- | :--- | :--- | :--- |
| `NEXT_PUBLIC_APP_URL` | Client & Server | Recommended (`http(s)://...`) | `http://localhost:3000` | Base canonical origin used by `metadataBase`, `<link rel="canonical">`, JSON-LD schemas, `/sitemap.xml`, `/robots.txt`, and Supabase email `redirectTo` callbacks. Set to your production HTTPS origin (e.g. `https://redicpulse.in`). |
| `NEXT_PUBLIC_SUPABASE_URL` | Client & Server | Required for live DB/Auth | `null` (app renders truthful unconfigured / sample banners) | Supabase Project API URL (`https://<project-ref>.supabase.co`). Also dynamically whitelisted in `next.config.ts` (`buildSupabaseImagePatterns()`) for Next.js `<Image>` optimization. |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Client & Server | Required for live DB/Auth | `null` | Supabase public anonymous (`anon`) JWT key used by Browser and SSR cookie clients under PostgreSQL Row Level Security (RLS). |
| `SUPABASE_SERVICE_ROLE_KEY` | **Server-Only Secret** | Required for admin mutations & PDF signed URLs | Throws via `requireSupabaseServiceRoleKey()` if accessed unconfigured | Privileged service role key bypassing RLS for admin/CMS writes (`src/lib/supabase/admin.ts`), cron auto-publication, user role provisioning, and private `research-reports` signed URL generation. **Never prefix with `NEXT_PUBLIC_`.** |
| `TWELVE_DATA_API_KEY` | **Server-Only Secret** | Optional (Markets module) | `null` (`Markets` displays explicit `UNAVAILABLE` notice) | Primary licensed API credential for real-time/delayed index, FX (`USD/INR`), and commodity (`Gold`, `Silver`) quotes (`src/lib/markets/provider.ts`). |
| `ALPHA_VANTAGE_API_KEY` | **Server-Only Secret** | Optional fallback (Markets module) | `null` | Secondary licensed market-data provider credential consulted only when `TWELVE_DATA_API_KEY` is unset or fails. |
| `CRON_SECRET` | **Server-Only Secret** | Required for scheduled publishing | Fails closed (`503 CONFIGURATION_ERROR` / `401 UNAUTHORIZED`) | Shared Bearer token checked with `crypto.timingSafeEqual` by `GET` and `POST /api/cron/publish-scheduled` to promote due `scheduled` articles and module records. Automatically injected by Vercel Cron when configured in Vercel Environment Variables. |

---

## 3. Security & Runtime Guardrails

1. **Client-Context Protection (`typeof window !== 'undefined'`)**:
   - `requireSupabaseServiceRoleKey()` and `getMarketDataProviderEnv()` explicitly throw `"Security violation: ... accessed in browser context"` if ever executed in client code.
   - Verified automatically by `npm run phase12:test` (`Client components and client hooks never access server-only secrets or admin client`).
2. **Fail-Closed Without Crashes**:
   - When `NEXT_PUBLIC_SUPABASE_URL` or `NEXT_PUBLIC_SUPABASE_ANON_KEY` are absent, `isSupabasePublicConfigured()` returns `false`:
     - Public editorial routes render deterministic development sample content clearly labeled with `<SampleContentBanner dataOrigin="sample" />`.
     - Markets telemetry displays `UNAVAILABLE` rather than fabricating live prices.
     - Protected user/admin APIs fail closed (`401`/`503`) and `/admin` + `/profile` + `/bookmarks` + `/notifications` redirect cleanly to login gates.
3. **Production Secret Hygiene**:
   - Set **Production** vs **Preview** scopes separately in Vercel Project Settings (`Settings -> Environment Variables`).
   - Rotate `SUPABASE_SERVICE_ROLE_KEY` and `CRON_SECRET` immediately if exposed in CI logs or screenshots.
