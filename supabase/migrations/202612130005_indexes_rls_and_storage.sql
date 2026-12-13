-- ============================================================================
-- Migration 0005: Indexes, Row Level Security (RLS), Access Policies & Storage
-- REDIC PULSE — Production Security & Performance Layer
-- ============================================================================

-- ============================================================================
-- 1. Database Indexes (Foreign Keys, Feed Ordering, Uniqueness, Full-Text)
-- ============================================================================
CREATE INDEX IF NOT EXISTS idx_users_role_id ON public.users(role_id);
CREATE INDEX IF NOT EXISTS idx_media_library_uploaded_by ON public.media_library(uploaded_by);
CREATE INDEX IF NOT EXISTS idx_authors_beat_category ON public.authors(beat_category_id);
CREATE INDEX IF NOT EXISTS idx_authors_avatar_media ON public.authors(avatar_media_id);

CREATE INDEX IF NOT EXISTS idx_articles_category_published
  ON public.articles(category_id, published_at DESC)
  WHERE status = 'published';
CREATE INDEX IF NOT EXISTS idx_articles_author_id ON public.articles(author_id);
CREATE INDEX IF NOT EXISTS idx_articles_status_created ON public.articles(status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_articles_search_tsv
  ON public.articles USING gin (to_tsvector('english', coalesce(title, '') || ' ' || coalesce(summary, '')));
CREATE INDEX IF NOT EXISTS idx_article_tags_tag_id ON public.article_tags(tag_id);
CREATE INDEX IF NOT EXISTS idx_article_sources_article_id ON public.article_sources(article_id);

CREATE INDEX IF NOT EXISTS idx_market_updates_symbol_recorded
  ON public.market_updates(symbol, recorded_at DESC);
CREATE INDEX IF NOT EXISTS idx_market_updates_category_status
  ON public.market_updates(category_id, status, recorded_at DESC);

CREATE INDEX IF NOT EXISTS idx_ipo_information_status_dates
  ON public.ipo_information(status, ipo_status, open_date DESC);
CREATE INDEX IF NOT EXISTS idx_ipo_information_category ON public.ipo_information(category_id);

CREATE INDEX IF NOT EXISTS idx_government_schemes_category_status
  ON public.government_schemes(category_id, status, published_at DESC);

CREATE INDEX IF NOT EXISTS idx_upcoming_launches_category_status
  ON public.upcoming_launches(category_id, status, expected_date ASC);

CREATE INDEX IF NOT EXISTS idx_developer_projects_category_status
  ON public.developer_projects(category_id, status, stars_snapshot DESC);

CREATE INDEX IF NOT EXISTS idx_industry_research_category_status
  ON public.industry_research(category_id, status, published_at DESC);

CREATE INDEX IF NOT EXISTS idx_research_reports_category_status
  ON public.research_reports(category_id, status, published_at DESC);
CREATE INDEX IF NOT EXISTS idx_research_reports_industry ON public.research_reports(industry_research_id);

CREATE INDEX IF NOT EXISTS idx_newsletter_subscribers_category
  ON public.newsletter_subscribers(preferred_category_id);
CREATE INDEX IF NOT EXISTS idx_newsletter_subscribers_status
  ON public.newsletter_subscribers(status, created_at DESC);

CREATE UNIQUE INDEX IF NOT EXISTS uq_bookmarks_user_article
  ON public.bookmarks(user_id, article_id)
  WHERE article_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS uq_bookmarks_user_report
  ON public.bookmarks(user_id, research_report_id)
  WHERE research_report_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_bookmarks_user_created ON public.bookmarks(user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_notifications_user_unread
  ON public.notifications(user_id, is_read, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_admin_activity_logs_actor_created
  ON public.admin_activity_logs(actor_user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_admin_activity_logs_target
  ON public.admin_activity_logs(target_table, target_id);

-- ============================================================================
-- 2. Enable Row Level Security Across All Tables
-- ============================================================================
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.media_library ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.authors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tags ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.articles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.article_tags ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.article_sources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.market_updates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ipo_information ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.government_schemes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.upcoming_launches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.developer_projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.industry_research ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.research_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.newsletter_subscribers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookmarks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_activity_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.website_settings ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- 3. Access Policies (Least-Privilege RBAC)
-- ============================================================================

-- user_roles: readable by authenticated users; manageable by admins
CREATE POLICY "user_roles_select_authenticated"
  ON public.user_roles FOR SELECT TO authenticated
  USING (true);

CREATE POLICY "user_roles_admin_all"
  ON public.user_roles FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- users: self read/update (cannot escalate role_id or is_active); admins full control
CREATE POLICY "users_select_self_or_staff"
  ON public.users FOR SELECT TO authenticated
  USING (id = auth.uid() OR public.is_editorial_staff());

CREATE POLICY "users_update_self_safe"
  ON public.users FOR UPDATE TO authenticated
  USING (id = auth.uid())
  WITH CHECK (
    id = auth.uid()
    AND role_id = (SELECT u.role_id FROM public.users u WHERE u.id = auth.uid())
    AND is_active = (SELECT u.is_active FROM public.users u WHERE u.id = auth.uid())
  );

CREATE POLICY "users_admin_all"
  ON public.users FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- categories: public read active categories; admin write
CREATE POLICY "categories_public_read"
  ON public.categories FOR SELECT TO anon, authenticated
  USING (is_active = true OR public.is_editorial_staff());

CREATE POLICY "categories_admin_write"
  ON public.categories FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- media_library: public read for public assets; staff manage
CREATE POLICY "media_public_read"
  ON public.media_library FOR SELECT TO anon, authenticated
  USING (is_public = true OR public.is_editorial_staff() OR uploaded_by = auth.uid());

CREATE POLICY "media_staff_write"
  ON public.media_library FOR ALL TO authenticated
  USING (public.is_editorial_staff())
  WITH CHECK (public.is_editorial_staff());

-- authors: public read active profiles; admins manage
CREATE POLICY "authors_public_read"
  ON public.authors FOR SELECT TO anon, authenticated
  USING (is_active = true OR public.is_editorial_staff());

CREATE POLICY "authors_admin_write"
  ON public.authors FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- tags & article_tags: public read; editorial staff write
CREATE POLICY "tags_public_read"
  ON public.tags FOR SELECT TO anon, authenticated
  USING (true);

CREATE POLICY "tags_staff_write"
  ON public.tags FOR ALL TO authenticated
  USING (public.is_editorial_staff())
  WITH CHECK (public.is_editorial_staff());

CREATE POLICY "article_tags_public_read"
  ON public.article_tags FOR SELECT TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.articles a
      WHERE a.id = article_id AND (a.status = 'published' OR public.is_editorial_staff())
    )
  );

CREATE POLICY "article_tags_staff_write"
  ON public.article_tags FOR ALL TO authenticated
  USING (public.is_editorial_staff())
  WITH CHECK (public.is_editorial_staff());

-- article_sources: public read for published articles; staff write
CREATE POLICY "article_sources_public_read"
  ON public.article_sources FOR SELECT TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.articles a
      WHERE a.id = article_id AND (a.status = 'published' OR public.is_editorial_staff())
    )
  );

CREATE POLICY "article_sources_staff_write"
  ON public.article_sources FOR ALL TO authenticated
  USING (public.is_editorial_staff())
  WITH CHECK (public.is_editorial_staff());

-- Editorial & Intelligence Tables (published = public read, staff = full CRUD)
CREATE POLICY "articles_public_read"
  ON public.articles FOR SELECT TO anon, authenticated
  USING (status = 'published' OR public.is_editorial_staff());

CREATE POLICY "articles_staff_write"
  ON public.articles FOR ALL TO authenticated
  USING (public.is_editorial_staff())
  WITH CHECK (public.is_editorial_staff());

CREATE POLICY "market_updates_public_read"
  ON public.market_updates FOR SELECT TO anon, authenticated
  USING (status = 'published' OR public.is_editorial_staff());

CREATE POLICY "market_updates_staff_write"
  ON public.market_updates FOR ALL TO authenticated
  USING (public.is_editorial_staff())
  WITH CHECK (public.is_editorial_staff());

CREATE POLICY "ipo_information_public_read"
  ON public.ipo_information FOR SELECT TO anon, authenticated
  USING (status = 'published' OR public.is_editorial_staff());

CREATE POLICY "ipo_information_staff_write"
  ON public.ipo_information FOR ALL TO authenticated
  USING (public.is_editorial_staff())
  WITH CHECK (public.is_editorial_staff());

CREATE POLICY "government_schemes_public_read"
  ON public.government_schemes FOR SELECT TO anon, authenticated
  USING (status = 'published' OR public.is_editorial_staff());

CREATE POLICY "government_schemes_staff_write"
  ON public.government_schemes FOR ALL TO authenticated
  USING (public.is_editorial_staff())
  WITH CHECK (public.is_editorial_staff());

CREATE POLICY "upcoming_launches_public_read"
  ON public.upcoming_launches FOR SELECT TO anon, authenticated
  USING (status = 'published' OR public.is_editorial_staff());

CREATE POLICY "upcoming_launches_staff_write"
  ON public.upcoming_launches FOR ALL TO authenticated
  USING (public.is_editorial_staff())
  WITH CHECK (public.is_editorial_staff());

CREATE POLICY "developer_projects_public_read"
  ON public.developer_projects FOR SELECT TO anon, authenticated
  USING (status = 'published' OR public.is_editorial_staff());

CREATE POLICY "developer_projects_staff_write"
  ON public.developer_projects FOR ALL TO authenticated
  USING (public.is_editorial_staff())
  WITH CHECK (public.is_editorial_staff());

CREATE POLICY "industry_research_public_read"
  ON public.industry_research FOR SELECT TO anon, authenticated
  USING (status = 'published' OR public.is_editorial_staff());

CREATE POLICY "industry_research_staff_write"
  ON public.industry_research FOR ALL TO authenticated
  USING (public.is_editorial_staff())
  WITH CHECK (public.is_editorial_staff());

CREATE POLICY "research_reports_public_read"
  ON public.research_reports FOR SELECT TO anon, authenticated
  USING (
    (status = 'published' AND (is_subscriber_only = false OR auth.uid() IS NOT NULL))
    OR public.is_editorial_staff()
  );

CREATE POLICY "research_reports_staff_write"
  ON public.research_reports FOR ALL TO authenticated
  USING (public.is_editorial_staff())
  WITH CHECK (public.is_editorial_staff());

-- newsletter_subscribers: allow public signup insert (pending only); admins read/manage
CREATE POLICY "subscribers_public_insert"
  ON public.newsletter_subscribers FOR INSERT TO anon, authenticated
  WITH CHECK (status = 'pending' AND verified_at IS NULL);

CREATE POLICY "subscribers_self_select"
  ON public.newsletter_subscribers FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.is_admin());

CREATE POLICY "subscribers_admin_write"
  ON public.newsletter_subscribers FOR UPDATE TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "subscribers_admin_delete"
  ON public.newsletter_subscribers FOR DELETE TO authenticated
  USING (public.is_admin());

-- bookmarks: strictly scoped to owner user_id
CREATE POLICY "bookmarks_owner_all"
  ON public.bookmarks FOR ALL TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- notifications: strictly scoped to owner user_id; staff/admin can insert
CREATE POLICY "notifications_owner_read_update"
  ON public.notifications FOR SELECT TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "notifications_owner_mark_read"
  ON public.notifications FOR UPDATE TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "notifications_admin_insert"
  ON public.notifications FOR INSERT TO authenticated
  WITH CHECK (public.is_admin());

-- admin_activity_logs: immutable append-only audit log for admins
CREATE POLICY "audit_logs_admin_select"
  ON public.admin_activity_logs FOR SELECT TO authenticated
  USING (public.is_admin());

CREATE POLICY "audit_logs_staff_insert"
  ON public.admin_activity_logs FOR INSERT TO authenticated
  WITH CHECK (public.is_editorial_staff() AND actor_user_id = auth.uid());

-- website_settings: public read only where is_public = true; admin write
CREATE POLICY "website_settings_public_read"
  ON public.website_settings FOR SELECT TO anon, authenticated
  USING (is_public = true OR public.is_admin());

CREATE POLICY "website_settings_admin_write"
  ON public.website_settings FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- ============================================================================
-- 4. Supabase Storage Buckets & Object Policies
-- ============================================================================
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  (
    'public-media',
    'public-media',
    true,
    10485760,
    ARRAY['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml']
  ),
  (
    'research-reports',
    'research-reports',
    false,
    52428800,
    ARRAY['application/pdf']
  ),
  (
    'user-avatars',
    'user-avatars',
    true,
    5242880,
    ARRAY['image/png', 'image/jpeg', 'image/webp']
  )
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- Storage access policies
CREATE POLICY "storage_public_media_read"
  ON storage.objects FOR SELECT TO anon, authenticated
  USING (bucket_id IN ('public-media', 'user-avatars'));

CREATE POLICY "storage_public_media_staff_write"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'public-media' AND public.is_editorial_staff());

CREATE POLICY "storage_public_media_staff_update"
  ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'public-media' AND public.is_editorial_staff())
  WITH CHECK (bucket_id = 'public-media' AND public.is_editorial_staff());

CREATE POLICY "storage_public_media_staff_delete"
  ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'public-media' AND public.is_editorial_staff());

CREATE POLICY "storage_research_reports_read_auth"
  ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'research-reports');

CREATE POLICY "storage_research_reports_staff_write"
  ON storage.objects FOR ALL TO authenticated
  USING (bucket_id = 'research-reports' AND public.is_editorial_staff())
  WITH CHECK (bucket_id = 'research-reports' AND public.is_editorial_staff());

CREATE POLICY "storage_user_avatars_owner_write"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'user-avatars'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "storage_user_avatars_owner_update"
  ON storage.objects FOR UPDATE TO authenticated
  USING (
    bucket_id = 'user-avatars'
    AND (storage.foldername(name))[1] = auth.uid()::text
  )
  WITH CHECK (
    bucket_id = 'user-avatars'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "storage_user_avatars_owner_delete"
  ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id = 'user-avatars'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );
