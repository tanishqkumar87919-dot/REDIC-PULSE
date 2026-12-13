-- ============================================================================
-- Migration 0001: Enums, Audit Trigger, User Roles & Users (RBAC)
-- REDIC PULSE — Supabase PostgreSQL Schema
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Shared lifecycle and domain enumerations
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'publish_status') THEN
    CREATE TYPE public.publish_status AS ENUM ('draft', 'in_review', 'published', 'archived');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'market_direction') THEN
    CREATE TYPE public.market_direction AS ENUM ('up', 'down', 'flat');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'ipo_status') THEN
    CREATE TYPE public.ipo_status AS ENUM ('upcoming', 'open', 'closed', 'listed', 'withdrawn');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'launch_status') THEN
    CREATE TYPE public.launch_status AS ENUM ('announced', 'in_progress', 'launched', 'delayed');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'digest_cadence') THEN
    CREATE TYPE public.digest_cadence AS ENUM ('daily_morning', 'market_close', 'weekly_research');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'subscription_status') THEN
    CREATE TYPE public.subscription_status AS ENUM ('pending', 'active', 'unsubscribed');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'notification_type') THEN
    CREATE TYPE public.notification_type AS ENUM (
      'breaking',
      'market_alert',
      'policy_update',
      'report_release',
      'system'
    );
  END IF;
END
$$;

-- Shared updated_at trigger helper
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- ----------------------------------------------------------------------------
-- 1. User Roles (RBAC Definitions)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE CHECK (slug ~ '^[a-z][a-z0-9_]{1,31}$'),
  name text NOT NULL,
  description text NOT NULL DEFAULT '',
  permissions jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_user_roles_updated_at
  BEFORE UPDATE ON public.user_roles
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 2. Users (Extends Supabase auth.users 1:1)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.users (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role_id uuid NOT NULL REFERENCES public.user_roles(id) ON DELETE RESTRICT,
  email text NOT NULL UNIQUE,
  full_name text,
  bio text,
  avatar_storage_path text,
  is_active boolean NOT NULL DEFAULT true,
  last_seen_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_users_updated_at
  BEFORE UPDATE ON public.users
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- Auto-provision public.users row when a Supabase Auth user signs up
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
  WHERE slug = 'reader'
  LIMIT 1;

  IF default_role_id IS NULL THEN
    INSERT INTO public.user_roles (slug, name, description, permissions)
    VALUES ('reader', 'Reader', 'Standard authenticated reader access', '{"read": true}'::jsonb)
    ON CONFLICT (slug) DO UPDATE SET slug = EXCLUDED.slug
    RETURNING id INTO default_role_id;
  END IF;

  INSERT INTO public.users (id, role_id, email, full_name)
  VALUES (
    NEW.id,
    default_role_id,
    COALESCE(NEW.email, NEW.id::text || '@users.local'),
    NULLIF(TRIM(COALESCE(NEW.raw_user_meta_data ->> 'full_name', '')), '')
  )
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_auth_user();

-- ----------------------------------------------------------------------------
-- Security-Definer RBAC Helper Functions (prevent RLS recursion)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.current_user_role_slug()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT r.slug
  FROM public.users u
  INNER JOIN public.user_roles r ON r.id = u.role_id
  WHERE u.id = auth.uid() AND u.is_active = true
  LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.is_editorial_staff()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT COALESCE(public.current_user_role_slug() IN ('analyst', 'editor', 'admin'), false);
$$;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT COALESCE(public.current_user_role_slug() = 'admin', false);
$$;
