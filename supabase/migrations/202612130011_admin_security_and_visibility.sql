-- ============================================================================
-- Migration 0011: Admin Security Hardening, Research Bucket Isolation &
-- Website Visibility Controls
-- REDIC PULSE — Phase 11 Complete Admin Integration & RLS Verification
-- ============================================================================

-- 1. Tighten private research-reports storage bucket SELECT policy so public or
--    registered users cannot download unverified/unpublished draft PDFs directly
--    via Storage URLs (public/subscriber access goes strictly through /api/research/[slug]/pdf
--    after status = 'published' AND is_verified = true checks).
DROP POLICY IF EXISTS "storage_research_reports_read_auth" ON storage.objects;
CREATE POLICY "storage_research_reports_read_auth"
  ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'research-reports' AND public.is_editorial_staff());

-- 2. Seed default public website visibility keys idempotently
INSERT INTO public.website_settings (key, value, description, is_public)
VALUES
  ('maintenance_mode', 'false'::jsonb, 'Display operational maintenance banner across public pages', true),
  ('breaking_ticker_enabled', 'true'::jsonb, 'Show or hide Breaking News strip on homepage', true),
  ('hidden_sections', '[]'::jsonb, 'List of public vertical routes hidden from global navigation and sitemap', true),
  ('site_announcement', '""'::jsonb, 'Optional sitewide editorial or operational announcement banner', true)
ON CONFLICT (key) DO NOTHING;
