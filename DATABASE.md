# REDIC PULSE — Supabase PostgreSQL Database Architecture (Production Ready Schema)

This document explains every table, relationship, index, Row Level Security (RLS) policy, migration file, and Supabase Storage bucket in the **REDIC PULSE** database architecture.

## Architecture Principles
- **Zero Duplicate Tables**: One canonical set of 22 domain tables plus the `article_tags` M:N join table (**23 RLS-enabled tables total**) — no overlapping `profiles`/`users` or `briefings`/`articles` duplicates.
- **Consistent Cross-Module Schema**:
  - Every editorial and vertical module links to `public.categories(id)` (the 7 core verticals).
  - Media references point strictly to `public.media_library(id)`.
  - Lifecycle visibility uses the shared `public.publish_status` enum (`draft`, `in_review`, `scheduled`, `published`, `archived`).
  - All mutable tables share the `public.set_updated_at()` trigger.
- **Least-Privilege RLS Everywhere**: RLS is enabled on all 23 tables (`public.*`) and `storage.objects`, backed by `SECURITY DEFINER` RBAC helpers (`current_user_role_slug()`, `is_editorial_staff()`, `is_admin()`, `guard_user_role_escalation()`).

---

## Migration Files (`supabase/migrations/`)

| Order | File | Purpose |
| :--- | :--- | :--- |
| `0001` | `202612130001_enums_and_core_rbac.sql` | Shared enums, `set_updated_at()`, `user_roles`, `users`, `handle_new_auth_user()` auth trigger, RBAC helpers |
| `0002` | `202612130002_editorial_and_media.sql` | `categories`, `media_library`, `authors`, `tags`, `articles`, `article_tags`, `article_sources` |
| `0003` | `202612130003_intelligence_modules.sql` | `market_updates`, `ipo_information`, `government_schemes`, `upcoming_launches`, `developer_projects`, `industry_research`, `research_reports` |
| `0004` | `202612130004_engagement_governance_settings.sql` | `newsletter_subscribers`, `bookmarks`, `notifications`, `admin_activity_logs`, `website_settings` |
| `0005` | `202612130005_indexes_rls_and_storage.sql` | B-tree/GIN/partial unique indexes, `ENABLE ROW LEVEL SECURITY`, all RLS policies, and Storage buckets/policies |
| `0006` | `202612130006_cms_scheduled_publishing.sql` | Adds `'scheduled'` to `publish_status`, `articles.scheduled_at` + partial index, strengthened privacy RLS, and staff author write policy |
| `0007` | `202612130007_modules_and_market_provider.sql` | Allows nullable `market_updates.current_value`, adds `data_status`/`delay_minutes`/`provider_name`/`is_daily_summary`, and tightens market/IPO RLS |
| `0008` | `202612130008_phase08_modules_lifecycle.sql` | Adds Government scheme fields (`scheme_category`, `description`, `application_procedure`), Developer Hub `entry_type`/`release_or_event_label`, Launches `source_name`, `scheduled_at`, and `is_verified` RLS guard |
| `0009` | `202612130009_future_research_intelligence.sql` | Extends `industry_research` and `research_reports` with 10 industry categories, 9-section dossier fields, structured factual/forecast stats, charts, citations, scheduling, and verified RLS |
| `0010` | `202612130010_auth_roles_preferences_history.sql` | Seeds canonical 5-role RBAC (`super_admin`, `admin`, `editor`, `author`, `registered_user`), privilege-escalation trigger, email verification sync, `user_category_follows`, and `reading_history` |
| `0011` | `202612130011_admin_security_and_visibility.sql` | Tightens `research-reports` bucket RLS to `is_editorial_staff()` (enforcing signed download checks) and seeds website visibility controls in `website_settings` |
| Seed | `supabase/seed.sql` | Idempotent seed for the 5 RBAC roles, 7 intelligence categories, and initial `website_settings` |

---

## Table-by-Table Documentation (All 22 Core Entities + `article_tags`)

### 1. `public.user_roles`
- **Purpose**: Role-based access control (RBAC) catalog defining 5 canonical platform roles (`super_admin`, `admin`, `editor`, `author`, `registered_user`, plus legacy `analyst`/`reader` compatibility).
- **Keys**: PK `id` (`uuid`); unique `slug`.
- **RLS**: Readable by authenticated users; full write access restricted to `admin` / `super_admin`.

### 2. `public.users`
- **Purpose**: Extends Supabase `auth.users` 1:1 with application role assignment, full name, bio, organization, job title, email verification timestamp, avatar path, and account status. Auto-provisioned via `on_auth_user_created` trigger with onboarding notification.
- **Keys**: PK & FK `id -> auth.users(id) ON DELETE CASCADE`; FK `role_id -> public.user_roles(id) ON DELETE RESTRICT`; unique `email`.
- **RLS**: Users can read/update their own row (explicitly blocked from mutating `role_id` or `is_active`); editorial staff can view; admins have controlled governance enforced by `guard_user_role_escalation()`.

### 3. `public.categories`
- **Purpose**: Canonical registry for the 7 REDIC PULSE intelligence verticals (`business-startups`, `stock-markets`, `technology-ai`, `government-policies`, `upcoming-launches`, `developer-ecosystem`, `future-markets`).
- **Keys**: PK `id`; unique `slug`, `code`.
- **RLS**: Public read for active categories; admin write.

### 4. `public.media_library`
- **Purpose**: Central metadata index for files stored in Supabase Storage (`public-media`, `research-reports`, `user-avatars`), tracking dimensions, MIME type, byte size, alt text, and uploader.
- **Keys**: PK `id`; FK `uploaded_by -> public.users(id)`; unique `(bucket_id, storage_path)`.
- **RLS**: Public read when `is_public = true`; editorial staff manage all assets.

### 5. `public.authors`
- **Purpose**: Editorial byline and analyst directory, optionally linked to a platform user account, primary beat category, and avatar media asset.
- **Keys**: PK `id`; FKs `user_id -> public.users(id)`, `beat_category_id -> public.categories(id)`, `avatar_media_id -> public.media_library(id)`; unique `slug`.
- **RLS**: Public read for active authors; admin write.

### 6. `public.tags` & `public.article_tags`
- **Purpose**: Normalized topic tagging (`tags`) and many-to-many association (`article_tags`) linking tags to `articles`.
- **Keys**: `tags` PK `id` (unique `slug`, `name`); `article_tags` composite PK `(article_id, tag_id)` with cascading FKs.
- **RLS**: Public read for tags and published-article associations; editorial staff write.

### 7. `public.articles`
- **Purpose**: Primary news, analysis, and editorial briefings table powering business, startup, market, AI, policy, and ecosystem stories.
- **Keys**: PK `id`; FKs `category_id -> categories(id)`, `author_id -> authors(id)`, `cover_media_id -> media_library(id)`, `created_by -> users(id)`; unique `slug`.
- **Indexes**: Partial published feed index `(category_id, published_at DESC) WHERE status = 'published'`, status/date index, and GIN full-text search index on `title || summary`.
- **RLS**: Public reads `status = 'published'`; editorial staff (`analyst`, `editor`, `admin`) manage drafts and publishing.

### 8. `public.article_sources`
- **Purpose**: Primary source citations (SEBI/RBI filings, PIB releases, GitHub repos, company announcements) attached to each article for editorial verification.
- **Keys**: PK `id`; FK `article_id -> articles(id) ON DELETE CASCADE`; HTTP(S) URL check constraint.
- **RLS**: Public read for sources belonging to published articles; editorial staff write.

### 9. `public.market_updates`
- **Purpose**: Structured Indian & global market telemetry snapshots (NSE, BSE, RBI yields, FX reference rates) with directional delta tracking.
- **Keys**: PK `id`; FKs `category_id -> categories(id)`, `created_by -> users(id)`.
- **Indexes**: `(symbol, recorded_at DESC)` and `(category_id, status, recorded_at DESC)`.
- **RLS**: Public reads `published`; editorial staff write.

### 10. `public.ipo_information`
- **Purpose**: Indian primary-market IPO tracker storing price band, lot size, issue size (`₹` crores), subscription multiples, open/close/listing dates, and DRHP PDF reference.
- **Keys**: PK `id`; FKs `category_id -> categories(id)`, `drhp_media_id -> media_library(id)`, `created_by -> users(id)`; unique `slug`; price band check (`price_band_max >= price_band_min`).
- **RLS**: Public reads `published`; editorial staff write.

### 11. `public.government_schemes`
- **Purpose**: Union and State government scheme directory (PLI incentives, budgets, subsidies, regulatory portals) with outlay, ministry, eligibility, and official URLs/documents.
- **Keys**: PK `id`; FKs `category_id -> categories(id)`, `document_media_id -> media_library(id)`, `created_by -> users(id)`; unique `slug`.
- **RLS**: Public reads `published`; editorial staff write.

### 12. `public.upcoming_launches`
- **Purpose**: Forward-looking tracker for infrastructure corridors, commercial real estate flagships, EV platforms, fintech rollouts, and industrial launches.
- **Keys**: PK `id`; FKs `category_id -> categories(id)`, `cover_media_id -> media_library(id)`, `created_by -> users(id)`; unique `slug`.
- **RLS**: Public reads `published`; editorial staff write.

### 13. `public.developer_projects`
- **Purpose**: Open-source software, DPI/ONDC protocols, and developer tooling released by Indian engineering teams (`repo_url`, language, license, star snapshot).
- **Keys**: PK `id`; FKs `category_id -> categories(id)`, `cover_media_id -> media_library(id)`, `created_by -> users(id)`; unique `slug`.
- **RLS**: Public reads `published`; editorial staff write.

### 14. `public.industry_research`
- **Purpose**: Long-horizon sector thesis studies covering emerging markets (clean energy, space-tech, defense, semiconductors) with projected CAGR, horizon years, and JSONB key findings.
- **Keys**: PK `id`; FKs `category_id -> categories(id)`, `author_id -> authors(id)`, `cover_media_id -> media_library(id)`, `created_by -> users(id)`; unique `slug`.
- **RLS**: Public reads `published`; editorial staff write.

### 15. `public.research_reports`
- **Purpose**: Downloadable whitepapers and deep-dive PDF reports stored in the private `research-reports` bucket, optionally linked to an `industry_research` study and gated for authenticated subscribers.
- **Keys**: PK `id`; FKs `category_id -> categories(id)`, `author_id -> authors(id)`, `industry_research_id -> industry_research(id)`, `report_media_id -> media_library(id)`, `cover_media_id -> media_library(id)`, `created_by -> users(id)`; unique `slug`.
- **RLS**: Public reads published non-subscriber-only reports; authenticated readers read subscriber-only reports; editorial staff write.

### 16. `public.newsletter_subscribers`
- **Purpose**: Reader email subscription registry capturing preferred intelligence vertical, digest cadence (`daily_morning`, `market_close`, `weekly_research`), and confirmation state.
- **Keys**: PK `id`; FKs `user_id -> users(id)`, `preferred_category_id -> categories(id)`; unique `email`.
- **RLS**: Public/anonymous users may `INSERT` pending subscriptions only; `SELECT` is strictly blocked for `anon` (owner or `admin` only) to protect reader PII.

### 17. `public.bookmarks`
- **Purpose**: Saved reading list allowing authenticated users to bookmark either an `article` or a `research_report` (enforced by a single-target CHECK constraint + partial unique indexes).
- **Keys**: PK `id`; FKs `user_id -> users(id)`, `article_id -> articles(id)`, `research_report_id -> research_reports(id)`.
- **RLS**: Strictly scoped to `user_id = auth.uid()`.

### 18. `public.notifications`
- **Purpose**: User-targeted alerts (`breaking`, `market_alert`, `policy_update`, `report_release`, `system`) with read/unread tracking.
- **Keys**: PK `id`; FK `user_id -> users(id) ON DELETE CASCADE`.
- **RLS**: Owners read and mark their own notifications as read; admins insert notifications.

### 19. `public.admin_activity_logs`
- **Purpose**: Immutable append-only audit log recording staff/admin mutations (`actor_user_id`, `action`, `target_table`, `target_id`, `summary`, `metadata`).
- **Keys**: PK `id`; FK `actor_user_id -> users(id) ON DELETE SET NULL`.
- **RLS**: Only `admin` can `SELECT`; editorial staff can `INSERT` logs attributed to `auth.uid()`; `UPDATE` and `DELETE` are disallowed by omission.

### 20. `public.website_settings`
- **Purpose**: Key-value JSONB configuration store for platform-level flags and metadata (`site_name`, `tagline`, `region_focus`, `maintenance_mode`, internal retention policy).
- **Keys**: PK `key` (`text`); FK `updated_by -> users(id)`.
- **RLS**: Public reads only rows where `is_public = true`; admins manage all settings.

### 21. `public.user_category_follows`
- **Purpose**: Tracks which REDIC PULSE intelligence verticals each authenticated user follows to drive their personalized news feed.
- **Keys**: PK `id`; FKs `user_id -> users(id) ON DELETE CASCADE`, `category_id -> categories(id) ON DELETE CASCADE`; unique `(user_id, category_id)`.
- **RLS**: Strictly scoped to `user_id = auth.uid()`.

### 22. `public.reading_history`
- **Purpose**: Tracks authenticated users' recently read articles and research reports (`read_count`, `progress_percent`, `last_read_at`) using a mutually exclusive single-target check constraint.
- **Keys**: PK `id`; FKs `user_id -> users(id)`, `article_id -> articles(id)`, `research_report_id -> research_reports(id)`.
- **RLS**: Strictly scoped to `user_id = auth.uid()`.

---

## Storage Buckets (`202612130005_indexes_rls_and_storage.sql`)

| Bucket ID | Visibility | Max File Size | Allowed MIME Types | Access Policy Summary |
| :--- | :--- | :--- | :--- | :--- |
| `public-media` | Public | 10 MB | `image/png`, `image/jpeg`, `image/webp`, `image/svg+xml` | Public read; editorial staff upload/update/delete |
| `research-reports` | Private | 50 MB | `application/pdf` | Strict staff/admin reads via signed download API (`/api/research/[slug]/pdf`) per Migration `0011`; editorial staff manage |
| `user-avatars` | Public | 5 MB | `image/png`, `image/jpeg`, `image/webp` | Public read; user manages objects inside `<auth.uid()>/` prefix |

---

## Applying Migrations & Testing Connectivity

1. **Configure Environment Variables**:
   Copy `.env.example` to `.env.local` and set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY`.
2. **Apply Migrations & Seed to Supabase**:
   - Using Supabase CLI: `supabase link --project-ref <ref>` then `supabase db push` and run `supabase/seed.sql`.
   - Or run `supabase/migrations/202612130001` through `202612130011` in chronological order followed by `supabase/seed.sql` inside the Supabase SQL Editor.
3. **Validate Local Schema & Live Connectivity**:
   - Offline schema & RLS audit: `npm run db:validate`
   - Live connectivity, RLS isolation (`newsletter_subscribers`, `admin_activity_logs`), and Storage bucket check: visit **`GET /api/db-status`** or **`GET /api/health`**.
