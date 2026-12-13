# REDIC PULSE — System Architecture (Production Preparation)

> **Tagline:** Stay Informed. Stay Ahead.  
> **Scope:** Indian News & Business Intelligence Platform Architecture

## 1. Directory Structure

```text
├── public/
│   ├── frames/                  # Preserved 141 spatial PNG frames
│   ├── index.html               # Preserved standalone scroll showcase
│   ├── styles.css               # Preserved showcase styles
│   └── app.js                   # Preserved showcase canvas/scrubber runtime
├── server.mjs                   # Preserved standalone localhost server (`npm run showcase`)
├── src/
│   ├── app/                     # Next.js 16 App Router routes, layouts, error boundaries
│   │   ├── (public)/            # Public REDIC PULSE editorial routes with SiteHeader & SiteFooter
│   │   │   ├── about/           # About Us (/about)
│   │   │   ├── bookmarks/       # Saved Articles, Reports & History (/bookmarks, protected)
│   │   │   ├── business/        # Business & Startups (/business)
│   │   │   ├── contact/         # Contact Us (/contact)
│   │   │   ├── design-system/   # Visual identity, light/dark themes, and UI component lab
│   │   │   ├── developers/      # Developer Hub (/developers)
│   │   │   ├── forgot-password/ # Password Recovery request (/forgot-password)
│   │   │   ├── future/          # Future Markets (/future) + 10-Sector 9-Section Dossiers (/future/[slug])
│   │   │   ├── government/      # Government & Policies (/government)
│   │   │   ├── login/           # Member Sign In (/login)
│   │   │   ├── markets/         # Stock Market & IPOs (/markets)
│   │   │   ├── news/            # Latest News (/news) + Personalized Feed (?feed=following) + Dynamic Detail (/news/[slug])
│   │   │   ├── newsletter/      # Newsletter Subscription (/newsletter)
│   │   │   ├── notifications/   # Reader Notifications Inbox (/notifications, protected)
│   │   │   ├── profile/         # Member Profile, Followed Verticals & Preferences (/profile, protected)
│   │   │   ├── register/        # Member Registration & Email Verification (/register)
│   │   │   ├── research/        # Industry Research & Reports (/research) + Report Detail & PDF (/research/[slug])
│   │   │   ├── reset-password/  # Supabase Recovery Password Reset (/reset-password)
│   │   │   ├── search/          # Global Search Results (/search)
│   │   │   ├── technology/      # Technology & AI (/technology)
│   │   │   ├── upcoming/        # Upcoming Launches (/upcoming)
│   │   │   ├── verticals/[slug]/# Dynamic vertical detail route
│   │   │   └── page.tsx         # 141-frame smooth-scroll showcase + 11 public editorial/market sections
│   │   ├── auth/callback/       # Server PKCE / OTP email verification & recovery callback (/auth/callback)
│   │   ├── admin/               # Protected RBAC Admin Control Panel (`/admin`, isolated from public layout)
│   │   │   ├── login/           # Staff Supabase Auth sign-in gate (`/admin/login`)
│   │   │   └── (panel)/         # Auth/RBAC-guarded 16 sections + Approval Queue + Global Search + Media/SEO/Settings consoles
│   │   ├── sitemap.ts           # Dynamic XML Sitemap (`/sitemap.xml`) reflecting published content & hidden_sections
│   │   ├── robots.ts            # Search engine crawler policy (`/robots.txt`)
│   │   ├── api/
│   │   │   ├── auth/            # Supabase Auth handlers (`login`, `register`, `resend-verification`, `forgot-password`, `reset-password`, `logout`, `session`)
│   │   │   ├── user/            # Authenticated member APIs (`profile`, `follows`, `bookmarks`, `notifications`, `history`)
│   │   │   ├── admin/           # RBAC-guarded admin, CMS, Market, Module, Research, Bulk (`bulk`), Search (`search`) & Media (`cms/media/[id]`) APIs
│   │   │   ├── research/[slug]/pdf/route.ts # Verified PDF download resolver with signed Supabase Storage URLs
│   │   │   ├── cron/publish-scheduled/route.ts # Scheduled publishing (`GET` Vercel Cron + `POST` webhook) secured by `CRON_SECRET`
│   │   │   ├── briefing-preferences/route.ts # Rate-limited validation + `newsletter_subscribers` persistence
│   │   │   ├── contact/route.ts # Rate-limited newsroom & enterprise contact API validation
│   │   │   ├── db-status/route.ts # Live database connectivity, RLS & Storage diagnostics
│   │   │   └── health/route.ts  # Health & Supabase config/connectivity diagnostics
│   │   ├── error.tsx            # Route-level error boundary
│   │   ├── global-error.tsx     # Root fatal error boundary
│   │   ├── loading.tsx          # Streaming route skeleton state
│   │   ├── not-found.tsx        # 404 fallback
│   │   ├── globals.css          # Tailwind CSS v4 entry, Light/Dark theme CSS variables, skeleton shimmer
│   │   └── layout.tsx           # Root document shell, Newsreader/Inter/JetBrains Mono fonts, ThemeProvider
│   ├── components/
│   │   ├── admin/               # AdminShell, AdminCharts, AdminGlobalSearchPanel, BulkActionBar, AdminModuleClient, MediaAdminClient, SeoAdminClient, SettingsAdminClient, Phase8ModuleAdminClient, ResearchAdminClient, ConfirmDialog
│   │   ├── auth/                # Authentication UI (`PublicAuthClient`)
│   │   ├── brand/               # BrandLogo lockups (horizontal, stacked, mark)
│   │   ├── cards/               # NewsCard, ArticleCard, MarketCard, ArticleListGrid + Skeletons
│   │   ├── cms/                 # ArticleRichContent renderer shared by /news/[slug], /research/[slug] and /admin preview
│   │   ├── design-system/       # Interactive DesignSystemLab visual tester
│   │   ├── forms/               # BriefingPreferencesForm & ContactForm
│   │   ├── layout/              # Responsive SiteHeader (with MemberHeaderControls & mobile drawer) and SiteFooter
│   │   ├── research/            # ResearchChartsView accessible SVG bar/line renderer with Factual vs Forecast tags
│   │   ├── search/              # SearchFilterBar with query & category filtering
│   │   ├── sections/            # Reusable VerticalDeskPage section template
│   │   ├── seo/                 # Safe `JsonLdScript` JSON-LD emitter component
│   │   ├── showcase/            # Reusable 141-frame smooth-scroll canvas showcase component
│   │   ├── theme/               # ThemeProvider and accessible Light/Dark ThemeToggle
│   │   ├── ui/                  # Button, Card, Badge, Pagination, SampleContentBanner, Inputs, Skeleton, Spinner
│   │   ├── user/                # ProfileDashboardClient, BookmarksClient, NotificationsClient, SaveBookmarkButton, FollowCategoryButton, ReadingHistoryBeacon
│   │   └── verticals/           # Interactive VerticalExplorer filter/search grid
│   ├── config/
│   │   ├── env.ts               # Validated public vs. server-only environment helpers
│   │   ├── future-industries.ts # Canonical 10 Future Research categories + 9-section Factual/Forecast structure
│   │   ├── site.ts              # Brand metadata and global navigation links
│   │   └── verticals.ts         # Canonical definitions for all 7 coverage verticals
│   ├── lib/
│   │   ├── admin/               # Bulk operation specifications, RBAC checks & section table matrix (`bulk.ts`)
│   │   ├── api/                 # Error hierarchy (`AppError`), HTTP client (`apiRequest`), JSON response builders
│   │   ├── auth/                # 5-role RBAC matrix (`rbac.ts`), staff guard (`admin-guard.ts`), member guard & data (`user-guard.ts`, `user-data.ts`), route classifiers (`proxy-routes.ts`), validators (`validation.ts`)
│   │   ├── cms/                 # Rich text AST (`rich-text.ts`), CMS validators (`validation.ts`), CRUD/publish service (`service.ts`), cache revalidation (`revalidation.ts`)
│   │   ├── markets/             # Licensed market-data provider adapter (`provider.ts`) and quote/IPO validators (`validation.ts`)
│   │   ├── modules/             # Verified Gov/DevHub/Launches validators (`validation.ts`) and shared CRUD/scheduling handler (`api-handler.ts`)
│   │   ├── research/            # Research dossier/report validators, PDF checks (`validation.ts`) & shared CRUD API handler (`api-handler.ts`)
│   │   ├── data/                # React `cache()`-memoized public queries (`queries.ts`), admin DB queries (`admin-queries.ts`), sample dataset (`sample-content.ts`)
│   │   ├── security/            # Sliding-window HTTP rate limiter (`rate-limit.ts`) for auth, login, forms & PDF downloads
│   │   ├── seo/                 # Canonical metadata, OpenGraph & XSS-escaped JSON-LD builders (`structured-data.ts`)
│   │   ├── supabase/            # Browser, SSR server, server-only admin, Proxy session refresh, Storage & health
│   │   └── utils/               # Lightweight `cn` class helper and `formatShortDate`
│   ├── types/
│   │   ├── api.ts               # Standardized API response & health check payloads (`RATE_LIMITED` included)
│   │   ├── content.ts           # Editorial, market telemetry, research & visibility interfaces
│   │   ├── database.ts          # Typed PostgreSQL / Supabase table contracts
│   │   └── domain.ts            # Core platform domain types
│   └── proxy.ts                 # Next.js 16 request proxy refreshing Supabase Auth cookies & enforcing route gates
├── .env.example                 # Safe documented environment template (no secrets)
├── next.config.ts               # Security headers, AVIF/WebP image formats, `/frames/*` immutable cache & Supabase Storage patterns
├── postcss.config.mjs           # Tailwind CSS v4 PostCSS plugin configuration
├── tsconfig.json                # Strict TypeScript config with `@/*` path mapping
└── vercel.json                  # Vercel framework config, daily scheduled publish cron (`0 2 * * *`), and edge HTTP headers
```

## 2. Core Intelligence Verticals (`src/config/verticals.ts`)
1. **Business & Startups** (`/verticals/business-startups`)
2. **Stock Markets & Financial Updates** (`/verticals/stock-markets`)
3. **Technology & AI Developments** (`/verticals/technology-ai`)
4. **Government Schemes & Policies** (`/verticals/government-policies`)
5. **Upcoming Launches & Projects** (`/verticals/upcoming-launches`)
6. **Developer Ecosystem & Open Source** (`/verticals/developer-ecosystem`)
7. **Future Markets & Industry Research** (`/verticals/future-markets`)

## 3. Environment & Security Model (`src/config/env.ts`)
- **Public variables** (`NEXT_PUBLIC_APP_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`): statically accessed so Next.js safely inlines them for browser/SSR use under PostgreSQL Row-Level Security (RLS).
- **Server-only secrets** (`SUPABASE_SERVICE_ROLE_KEY`): read exclusively through `requireSupabaseServiceRoleKey()` inside server-only modules (`src/lib/supabase/admin.ts`), guarded with `typeof window !== 'undefined'` checks and never serialized in API responses.
- **No crash on unconfigured setup**: `getSupabaseConfigStatus()` and `checkSupabaseHealth()` truthfully report `unconfigured` status until `.env.local` or Vercel Environment Variables are populated.

## 4. Supabase Integration Architecture (`src/lib/supabase/`)
- **Browser Client (`client.ts`)**: `createBrowserClient<Database>` singleton for client-side auth and RLS-protected queries.
- **Server Client (`server.ts`)**: async `createServerClient<Database>` wired to Next.js `cookies()` for Server Components and Route Handlers.
- **Admin Client (`admin.ts`)**: non-persisted `createClient<Database>` strictly for trusted backend jobs.
- **Session Refresh Proxy (`proxy.ts` + `src/proxy.ts`)**: Next.js 16 `proxy` convention refreshing Supabase Auth cookies on incoming requests while bypassing static/frame assets and safely passing through if Supabase keys are not yet configured.
- **Storage (`storage.ts`)**: typed helpers for `public-media`, `research-reports`, and `user-avatars` buckets (`getPublicStorageUrl`, `createSignedStorageUrl`, `createSignedUploadTarget`).
- **Database Schema Contract (`src/types/database.ts` & `DATABASE.md`)**: 22 core domain tables plus `article_tags` (**23 RLS-enabled tables** across Migrations `0001`–`0011`) and 3 Storage buckets.

## 5. API & Error Handling Layer (`src/lib/api/` & `src/lib/security/`)
- **`errors.ts`**: `AppError` base class with typed codes (`BAD_REQUEST`, `UNAUTHORIZED`, `FORBIDDEN`, `NOT_FOUND`, `RATE_LIMITED`, `CONFIGURATION_ERROR`, `UPSTREAM_ERROR`, `TIMEOUT_ERROR`, `INTERNAL_ERROR`). Non-operational errors are scrubbed before leaving the server.
- **`rate-limit.ts`**: Per-client sliding-window limiter (`429 RATE_LIMITED`, `Retry-After`, `X-RateLimit-*` headers) applied across login, admin login, registration, password reset/verification resend, contact, briefing preferences, and research PDF downloads.
- **`response.ts`**: `apiSuccess` and `apiError` produce consistent `{ ok, data | error, timestamp }` JSON envelopes (forwarding `Retry-After` headers for `RateLimitError`).
- **`client.ts`**: `apiRequest` enforces JSON parsing, `AbortController` timeouts, and normalized error propagation.

## 6. Deployment & Local Scripts
- `npm run dev` — Start Next.js App Router development server (`http://localhost:3000` or `-p <port>`).
- `npm run typecheck` — Run strict TypeScript checking (`tsc --noEmit`).
- `npm run build` / `npm start` — Production build and server ready for Vercel deployment.
- `npm run showcase` — Launch the preserved standalone 141-frame spatial showcase (`server.mjs` on port `4173`).
