-- ============================================================================
-- Migration 0009: Future Markets (10 Industries) & Research Intelligence Reports
-- REDIC PULSE — Phase 09 Research Reports, Statistics, Charts & Citations
-- ============================================================================

-- 1. Extend public.industry_research with structured 9-section dossier,
--    statistics, chart series, references, verification, and scheduling.
ALTER TABLE public.industry_research
  ADD COLUMN IF NOT EXISTS research_category text NOT NULL DEFAULT 'artificial-intelligence',
  ADD COLUMN IF NOT EXISTS sections jsonb NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS statistics jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS charts jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS references_list jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS scheduled_at timestamptz,
  ADD COLUMN IF NOT EXISTS is_verified boolean NOT NULL DEFAULT false;

-- 2. Extend public.research_reports with category, rich narrative, verified stats,
--    charts, citations, factual-vs-forecast notice, verification, and scheduling.
ALTER TABLE public.research_reports
  ADD COLUMN IF NOT EXISTS research_category text NOT NULL DEFAULT 'artificial-intelligence',
  ADD COLUMN IF NOT EXISTS body_markdown text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS statistics jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS charts jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS references_list jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS forecast_notice text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS scheduled_at timestamptz,
  ADD COLUMN IF NOT EXISTS is_verified boolean NOT NULL DEFAULT false;

CREATE INDEX IF NOT EXISTS idx_industry_research_category_slug
  ON public.industry_research(research_category, status);

CREATE INDEX IF NOT EXISTS idx_industry_research_scheduled_due
  ON public.industry_research(scheduled_at ASC)
  WHERE scheduled_at IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_research_reports_category_slug
  ON public.research_reports(research_category, status);

CREATE INDEX IF NOT EXISTS idx_research_reports_scheduled_due
  ON public.research_reports(scheduled_at ASC)
  WHERE scheduled_at IS NOT NULL;

-- 3. Tighten public read RLS so unverified, scheduled, draft, or archived research
--    never surfaces on public /future or /research routes.
DROP POLICY IF EXISTS "industry_research_public_read" ON public.industry_research;
CREATE POLICY "industry_research_public_read"
  ON public.industry_research FOR SELECT TO anon, authenticated
  USING (
    (
      status = 'published'
      AND is_verified = true
      AND (published_at IS NULL OR published_at <= now())
    )
    OR public.is_editorial_staff()
  );

DROP POLICY IF EXISTS "research_reports_public_read" ON public.research_reports;
CREATE POLICY "research_reports_public_read"
  ON public.research_reports FOR SELECT TO anon, authenticated
  USING (
    (
      status = 'published'
      AND is_verified = true
      AND (published_at IS NULL OR published_at <= now())
      AND (is_subscriber_only = false OR auth.uid() IS NOT NULL)
    )
    OR public.is_editorial_staff()
  );
