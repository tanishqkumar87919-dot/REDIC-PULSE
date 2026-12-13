-- ============================================================================
-- Migration 0006: Complete CMS Publishing Lifecycle & Scheduled Visibility
-- REDIC PULSE — Phase 06 Content Management System
-- ============================================================================

-- 1. Ensure publish_status enum supports all 5 CMS workflow states:
--    draft | in_review (Pending Review) | scheduled | published | archived
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_type WHERE typname = 'publish_status')
     AND NOT EXISTS (
       SELECT 1
       FROM pg_enum e
       JOIN pg_type t ON t.oid = e.enumtypid
       WHERE t.typname = 'publish_status' AND e.enumlabel = 'scheduled'
     )
  THEN
    ALTER TYPE public.publish_status ADD VALUE 'scheduled' AFTER 'in_review';
  END IF;
END
$$;

-- 2. Add scheduled_at timestamp on public.articles for scheduled publishing
ALTER TABLE public.articles
  ADD COLUMN IF NOT EXISTS scheduled_at timestamptz;

CREATE INDEX IF NOT EXISTS idx_articles_scheduled_due
  ON public.articles(scheduled_at ASC)
  WHERE scheduled_at IS NOT NULL;

-- 3. Strengthen public read RLS so unpublished, scheduled, or future-dated
--    articles remain strictly private from non-staff visitors.
DROP POLICY IF EXISTS "articles_public_read" ON public.articles;
CREATE POLICY "articles_public_read"
  ON public.articles FOR SELECT TO anon, authenticated
  USING (
    (status = 'published' AND (published_at IS NULL OR published_at <= now()))
    OR public.is_editorial_staff()
  );

DROP POLICY IF EXISTS "article_tags_public_read" ON public.article_tags;
CREATE POLICY "article_tags_public_read"
  ON public.article_tags FOR SELECT TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.articles a
      WHERE a.id = article_id
        AND (
          (a.status = 'published' AND (a.published_at IS NULL OR a.published_at <= now()))
          OR public.is_editorial_staff()
        )
    )
  );

DROP POLICY IF EXISTS "article_sources_public_read" ON public.article_sources;
CREATE POLICY "article_sources_public_read"
  ON public.article_sources FOR SELECT TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.articles a
      WHERE a.id = article_id
        AND (
          (a.status = 'published' AND (a.published_at IS NULL OR a.published_at <= now()))
          OR public.is_editorial_staff()
        )
    )
  );

-- 4. Allow authorized editorial staff (analysts, editors, admins) to manage author bylines
DROP POLICY IF EXISTS "authors_admin_write" ON public.authors;
CREATE POLICY "authors_staff_write"
  ON public.authors FOR ALL TO authenticated
  USING (public.is_editorial_staff())
  WITH CHECK (public.is_editorial_staff());
