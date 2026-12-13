-- ============================================================================
-- Migration 0003: Domain Intelligence Modules
-- Consistent Architecture: category_id -> categories, media FKs, publish_status
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 9. Market Updates
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.market_updates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id uuid NOT NULL REFERENCES public.categories(id) ON DELETE RESTRICT,
  symbol text NOT NULL,
  name text NOT NULL,
  exchange text NOT NULL,
  asset_class text NOT NULL DEFAULT 'equity_index',
  current_value numeric(18, 4) NOT NULL,
  change_value numeric(18, 4) NOT NULL DEFAULT 0,
  change_percent numeric(8, 4) NOT NULL DEFAULT 0,
  direction public.market_direction NOT NULL DEFAULT 'flat',
  currency text NOT NULL DEFAULT 'INR',
  summary text,
  source_name text NOT NULL,
  recorded_at timestamptz NOT NULL DEFAULT now(),
  status public.publish_status NOT NULL DEFAULT 'draft',
  published_at timestamptz,
  created_by uuid REFERENCES public.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_market_updates_updated_at
  BEFORE UPDATE ON public.market_updates
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 10. IPO Information
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.ipo_information (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id uuid NOT NULL REFERENCES public.categories(id) ON DELETE RESTRICT,
  company_name text NOT NULL,
  slug text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9-]+$'),
  exchange text NOT NULL DEFAULT 'NSE / BSE',
  sector text NOT NULL,
  ipo_status public.ipo_status NOT NULL DEFAULT 'upcoming',
  price_band_min numeric(12, 2) CHECK (price_band_min IS NULL OR price_band_min >= 0),
  price_band_max numeric(12, 2) CHECK (price_band_max IS NULL OR price_band_max >= 0),
  lot_size integer CHECK (lot_size IS NULL OR lot_size > 0),
  issue_size_crores numeric(14, 2) CHECK (issue_size_crores IS NULL OR issue_size_crores >= 0),
  subscription_times numeric(10, 2) CHECK (subscription_times IS NULL OR subscription_times >= 0),
  open_date date,
  close_date date,
  listing_date date,
  listing_price numeric(12, 2),
  drhp_media_id uuid REFERENCES public.media_library(id) ON DELETE SET NULL,
  notes text,
  status public.publish_status NOT NULL DEFAULT 'draft',
  published_at timestamptz,
  created_by uuid REFERENCES public.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT chk_ipo_price_band CHECK (
    price_band_min IS NULL OR price_band_max IS NULL OR price_band_max >= price_band_min
  )
);

CREATE TRIGGER trg_ipo_information_updated_at
  BEFORE UPDATE ON public.ipo_information
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 11. Government Schemes
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.government_schemes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id uuid NOT NULL REFERENCES public.categories(id) ON DELETE RESTRICT,
  slug text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9-]+$'),
  title text NOT NULL,
  ministry text NOT NULL,
  jurisdiction text NOT NULL DEFAULT 'Union Government',
  sector_focus text NOT NULL,
  eligibility_summary text NOT NULL,
  benefits_summary text NOT NULL,
  outlay_crores numeric(14, 2) CHECK (outlay_crores IS NULL OR outlay_crores >= 0),
  launch_date date,
  deadline_date date,
  official_url text CHECK (official_url IS NULL OR official_url ~ '^https?://'),
  document_media_id uuid REFERENCES public.media_library(id) ON DELETE SET NULL,
  status public.publish_status NOT NULL DEFAULT 'draft',
  published_at timestamptz,
  created_by uuid REFERENCES public.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_government_schemes_updated_at
  BEFORE UPDATE ON public.government_schemes
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 12. Upcoming Launches
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.upcoming_launches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id uuid NOT NULL REFERENCES public.categories(id) ON DELETE RESTRICT,
  slug text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9-]+$'),
  title text NOT NULL,
  organization text NOT NULL,
  launch_type text NOT NULL,
  region text NOT NULL DEFAULT 'Pan-India',
  expected_date date,
  expected_window text,
  launch_status public.launch_status NOT NULL DEFAULT 'announced',
  summary text NOT NULL,
  reference_url text CHECK (reference_url IS NULL OR reference_url ~ '^https?://'),
  cover_media_id uuid REFERENCES public.media_library(id) ON DELETE SET NULL,
  status public.publish_status NOT NULL DEFAULT 'draft',
  published_at timestamptz,
  created_by uuid REFERENCES public.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_upcoming_launches_updated_at
  BEFORE UPDATE ON public.upcoming_launches
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 13. Developer Projects (Open-Source & DPI Ecosystem)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.developer_projects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id uuid NOT NULL REFERENCES public.categories(id) ON DELETE RESTRICT,
  slug text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9-]+$'),
  name text NOT NULL,
  maintainer text NOT NULL,
  repo_url text NOT NULL CHECK (repo_url ~ '^https?://'),
  homepage_url text CHECK (homepage_url IS NULL OR homepage_url ~ '^https?://'),
  primary_language text NOT NULL,
  license text NOT NULL DEFAULT 'MIT',
  ecosystem_tag text NOT NULL DEFAULT 'open-source',
  stars_snapshot integer NOT NULL DEFAULT 0 CHECK (stars_snapshot >= 0),
  summary text NOT NULL,
  cover_media_id uuid REFERENCES public.media_library(id) ON DELETE SET NULL,
  status public.publish_status NOT NULL DEFAULT 'draft',
  published_at timestamptz,
  created_by uuid REFERENCES public.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_developer_projects_updated_at
  BEFORE UPDATE ON public.developer_projects
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 14. Industry Research
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.industry_research (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id uuid NOT NULL REFERENCES public.categories(id) ON DELETE RESTRICT,
  author_id uuid REFERENCES public.authors(id) ON DELETE SET NULL,
  slug text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9-]+$'),
  title text NOT NULL,
  sector text NOT NULL,
  horizon_years smallint NOT NULL DEFAULT 5 CHECK (horizon_years > 0),
  projected_cagr numeric(6, 2),
  summary text NOT NULL,
  methodology text,
  key_findings jsonb NOT NULL DEFAULT '[]'::jsonb,
  cover_media_id uuid REFERENCES public.media_library(id) ON DELETE SET NULL,
  status public.publish_status NOT NULL DEFAULT 'draft',
  published_at timestamptz,
  created_by uuid REFERENCES public.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_industry_research_updated_at
  BEFORE UPDATE ON public.industry_research
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 15. Research Reports (Downloadable PDF / Whitepaper Assets)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.research_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id uuid NOT NULL REFERENCES public.categories(id) ON DELETE RESTRICT,
  author_id uuid REFERENCES public.authors(id) ON DELETE SET NULL,
  industry_research_id uuid REFERENCES public.industry_research(id) ON DELETE SET NULL,
  slug text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9-]+$'),
  title text NOT NULL,
  summary text NOT NULL,
  report_media_id uuid REFERENCES public.media_library(id) ON DELETE SET NULL,
  cover_media_id uuid REFERENCES public.media_library(id) ON DELETE SET NULL,
  page_count integer CHECK (page_count IS NULL OR page_count > 0),
  is_subscriber_only boolean NOT NULL DEFAULT false,
  download_count integer NOT NULL DEFAULT 0 CHECK (download_count >= 0),
  status public.publish_status NOT NULL DEFAULT 'draft',
  published_at timestamptz,
  created_by uuid REFERENCES public.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_research_reports_updated_at
  BEFORE UPDATE ON public.research_reports
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();
