-- ============================================================================
-- Migration 0008: Government Updates, Developer Hub & Upcoming Launches Modules
-- REDIC PULSE — Phase 08 Complete Schema, Verification & Scheduling Lifecycle
-- ============================================================================

-- 1. Government Schemes enhancements
ALTER TABLE public.government_schemes
  ADD COLUMN IF NOT EXISTS scheme_category text NOT NULL DEFAULT 'central-scheme',
  ADD COLUMN IF NOT EXISTS description text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS application_procedure text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS scheduled_at timestamptz,
  ADD COLUMN IF NOT EXISTS is_verified boolean NOT NULL DEFAULT false;

-- 2. Developer Projects (Developer Hub) enhancements
ALTER TABLE public.developer_projects
  ALTER COLUMN repo_url DROP NOT NULL;

ALTER TABLE public.developer_projects
  ADD COLUMN IF NOT EXISTS entry_type text NOT NULL DEFAULT 'github-project',
  ADD COLUMN IF NOT EXISTS release_or_event_label text,
  ADD COLUMN IF NOT EXISTS scheduled_at timestamptz,
  ADD COLUMN IF NOT EXISTS is_verified boolean NOT NULL DEFAULT false;

-- 3. Upcoming Launches enhancements (source attribution + verification + scheduling)
ALTER TABLE public.upcoming_launches
  ADD COLUMN IF NOT EXISTS source_name text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS scheduled_at timestamptz,
  ADD COLUMN IF NOT EXISTS is_verified boolean NOT NULL DEFAULT false;

CREATE INDEX IF NOT EXISTS idx_govt_schemes_scheduled_due
  ON public.government_schemes(scheduled_at ASC)
  WHERE scheduled_at IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_dev_projects_scheduled_due
  ON public.developer_projects(scheduled_at ASC)
  WHERE scheduled_at IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_upcoming_launches_scheduled_due
  ON public.upcoming_launches(scheduled_at ASC)
  WHERE scheduled_at IS NOT NULL;

-- 4. Strengthen public RLS policies so unverified, draft, pending-review, scheduled,
--    or archived entries NEVER surface publicly.
DROP POLICY IF EXISTS "government_schemes_public_read" ON public.government_schemes;
CREATE POLICY "government_schemes_public_read"
  ON public.government_schemes FOR SELECT TO anon, authenticated
  USING (
    (
      status = 'published'
      AND is_verified = true
      AND (published_at IS NULL OR published_at <= now())
    )
    OR public.is_editorial_staff()
  );

DROP POLICY IF EXISTS "developer_projects_public_read" ON public.developer_projects;
CREATE POLICY "developer_projects_public_read"
  ON public.developer_projects FOR SELECT TO anon, authenticated
  USING (
    (
      status = 'published'
      AND is_verified = true
      AND (published_at IS NULL OR published_at <= now())
    )
    OR public.is_editorial_staff()
  );

DROP POLICY IF EXISTS "upcoming_launches_public_read" ON public.upcoming_launches;
CREATE POLICY "upcoming_launches_public_read"
  ON public.upcoming_launches FOR SELECT TO anon, authenticated
  USING (
    (
      status = 'published'
      AND is_verified = true
      AND (published_at IS NULL OR published_at <= now())
    )
    OR public.is_editorial_staff()
  );
