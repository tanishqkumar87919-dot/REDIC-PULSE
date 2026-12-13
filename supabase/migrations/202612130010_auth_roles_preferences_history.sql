-- ============================================================================
-- Migration 0010: Complete Auth Roles (5-Tier RBAC), User Preferences,
-- Category Follows & Reading History
-- REDIC PULSE — Phase 10 Authentication, Personalization & Authorization
-- ============================================================================

-- 1. Extend public.users with optional profile/verification metadata
ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS organization text,
  ADD COLUMN IF NOT EXISTS job_title text,
  ADD COLUMN IF NOT EXISTS email_verified_at timestamptz;

-- 2. Seed all 5 canonical roles: Super Admin, Admin, Editor, Author, Registered User
--    (while keeping existing analyst/reader slugs intact if already referenced)
INSERT INTO public.user_roles (slug, name, description, permissions)
VALUES
  (
    'super_admin',
    'Super Admin',
    'Full root platform governance including admin elevation, security policies, and system settings',
    '{"all": true, "manage_admins": true, "publish": true, "draft": true, "read": true}'::jsonb
  ),
  (
    'admin',
    'Admin',
    'Platform governance for editorial operations, user moderation, and settings',
    '{"admin": true, "manage_staff": true, "publish": true, "draft": true, "read": true}'::jsonb
  ),
  (
    'editor',
    'Editor',
    'Editorial desk lead with full review, scheduling, publishing, and media permissions',
    '{"publish": true, "schedule": true, "draft": true, "media": true, "read": true}'::jsonb
  ),
  (
    'author',
    'Author',
    'Contributor able to author verified drafts and submit content for editorial review',
    '{"draft": true, "submit_review": true, "read": true}'::jsonb
  ),
  (
    'registered_user',
    'Registered User',
    'Authenticated public member with bookmarks, category follows, notifications, and reading history',
    '{"read": true, "bookmark": true, "follow": true, "history": true}'::jsonb
  )
ON CONFLICT (slug) DO UPDATE SET
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  permissions = EXCLUDED.permissions;

-- 3. Update RBAC helper functions to recognize all 5 canonical roles + aliases
CREATE OR REPLACE FUNCTION public.is_editorial_staff()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT COALESCE(
    public.current_user_role_slug() IN ('super_admin', 'admin', 'editor', 'author', 'analyst'),
    false
  );
$$;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT COALESCE(public.current_user_role_slug() IN ('super_admin', 'admin'), false);
$$;

CREATE OR REPLACE FUNCTION public.is_super_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT COALESCE(public.current_user_role_slug() = 'super_admin', false);
$$;

-- 4. Guard against privilege escalation into super_admin or admin by non-super-admins
CREATE OR REPLACE FUNCTION public.guard_user_role_escalation()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  actor_role text;
  old_role text;
  new_role text;
BEGIN
  -- Allow trusted backend/service-role migrations where auth.uid() is NULL
  IF auth.uid() IS NULL THEN
    RETURN NEW;
  END IF;

  SELECT public.current_user_role_slug() INTO actor_role;
  SELECT slug INTO old_role FROM public.user_roles WHERE id = OLD.role_id;
  SELECT slug INTO new_role FROM public.user_roles WHERE id = NEW.role_id;

  IF (OLD.role_id IS DISTINCT FROM NEW.role_id OR OLD.is_active IS DISTINCT FROM NEW.is_active) THEN
    IF actor_role NOT IN ('super_admin', 'admin') THEN
      RAISE EXCEPTION 'Forbidden: Only administrators can modify account roles or status.';
    END IF;

    IF actor_role <> 'super_admin' AND (
      old_role IN ('super_admin', 'admin') OR new_role IN ('super_admin', 'admin')
    ) THEN
      RAISE EXCEPTION 'Forbidden: Only Super Admin may manage admin or super_admin privileges.';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_user_role_escalation ON public.users;
CREATE TRIGGER trg_guard_user_role_escalation
  BEFORE UPDATE ON public.users
  FOR EACH ROW
  EXECUTE FUNCTION public.guard_user_role_escalation();

-- 5. Update auto-provisioning & email-verification sync triggers on auth.users
CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  default_role_id uuid;
BEGIN
  SELECT id INTO default_role_id
  FROM public.user_roles
  WHERE slug IN ('registered_user', 'reader')
  ORDER BY CASE WHEN slug = 'registered_user' THEN 0 ELSE 1 END
  LIMIT 1;

  IF default_role_id IS NULL THEN
    INSERT INTO public.user_roles (slug, name, description, permissions)
    VALUES (
      'registered_user',
      'Registered User',
      'Authenticated public member with bookmarks and personalization',
      '{"read": true, "bookmark": true, "follow": true}'::jsonb
    )
    ON CONFLICT (slug) DO UPDATE SET slug = EXCLUDED.slug
    RETURNING id INTO default_role_id;
  END IF;

  INSERT INTO public.users (id, role_id, email, full_name, email_verified_at)
  VALUES (
    NEW.id,
    default_role_id,
    COALESCE(NEW.email, NEW.id::text || '@users.local'),
    NULLIF(TRIM(COALESCE(NEW.raw_user_meta_data ->> 'full_name', '')), ''),
    NEW.email_confirmed_at
  )
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.notifications (user_id, notification_type, title, body, action_url)
  VALUES (
    NEW.id,
    'system',
    'Welcome to REDIC PULSE',
    'Customize your followed intelligence verticals, newsletter digest cadence, and saved briefings from your profile.',
    '/profile'
  );

  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.handle_auth_user_email_sync()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
BEGIN
  IF NEW.email_confirmed_at IS DISTINCT FROM OLD.email_confirmed_at OR NEW.email IS DISTINCT FROM OLD.email THEN
    UPDATE public.users
    SET
      email = COALESCE(NEW.email, email),
      email_verified_at = NEW.email_confirmed_at
    WHERE id = NEW.id;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_updated_sync ON auth.users;
CREATE TRIGGER on_auth_user_updated_sync
  AFTER UPDATE OF email_confirmed_at, email ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_auth_user_email_sync();

-- 6. User Category Follows (Feature 3: Follow categories & Feature 7: Personalized feed)
CREATE TABLE IF NOT EXISTS public.user_category_follows (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  category_id uuid NOT NULL REFERENCES public.categories(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_user_category_follow UNIQUE (user_id, category_id)
);

CREATE INDEX IF NOT EXISTS idx_user_category_follows_user
  ON public.user_category_follows(user_id, created_at DESC);

ALTER TABLE public.user_category_follows ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "user_category_follows_owner_all" ON public.user_category_follows;
CREATE POLICY "user_category_follows_owner_all"
  ON public.user_category_follows FOR ALL TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- 7. Reading History (Articles & Research Reports without duplicate tables)
CREATE TABLE IF NOT EXISTS public.reading_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  article_id uuid REFERENCES public.articles(id) ON DELETE CASCADE,
  research_report_id uuid REFERENCES public.research_reports(id) ON DELETE CASCADE,
  progress_percent smallint NOT NULL DEFAULT 100 CHECK (progress_percent >= 0 AND progress_percent <= 100),
  read_count integer NOT NULL DEFAULT 1 CHECK (read_count >= 1),
  last_read_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT chk_reading_history_single_target CHECK (
    (article_id IS NOT NULL)::int + (research_report_id IS NOT NULL)::int = 1
  )
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_reading_history_user_article
  ON public.reading_history(user_id, article_id)
  WHERE article_id IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS uq_reading_history_user_report
  ON public.reading_history(user_id, research_report_id)
  WHERE research_report_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_reading_history_user_recent
  ON public.reading_history(user_id, last_read_at DESC);

ALTER TABLE public.reading_history ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "reading_history_owner_all" ON public.reading_history;
CREATE POLICY "reading_history_owner_all"
  ON public.reading_history FOR ALL TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- 8. Allow authenticated users to manage their own newsletter preferences & notifications
DROP POLICY IF EXISTS "subscribers_self_insert" ON public.newsletter_subscribers;
CREATE POLICY "subscribers_self_insert"
  ON public.newsletter_subscribers FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid() AND status IN ('pending', 'active'));

DROP POLICY IF EXISTS "subscribers_self_update" ON public.newsletter_subscribers;
CREATE POLICY "subscribers_self_update"
  ON public.newsletter_subscribers FOR UPDATE TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "notifications_owner_delete" ON public.notifications;
CREATE POLICY "notifications_owner_delete"
  ON public.notifications FOR DELETE TO authenticated
  USING (user_id = auth.uid());
