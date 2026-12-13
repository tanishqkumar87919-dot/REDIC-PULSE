-- ============================================================================
-- Migration 0007: Integrated Business, Stock Market & Technology Modules
-- REDIC PULSE — Phase 07 Market Telemetry & Module Privacy Alignment
-- ============================================================================

-- 1. Allow nullable current_value in public.market_updates so unavailable or
--    text-only daily summaries never require storing invented numeric values.
ALTER TABLE public.market_updates
  ALTER COLUMN current_value DROP NOT NULL;

-- 2. Add explicit telemetry provenance, delay window, and daily-summary flag
ALTER TABLE public.market_updates
  ADD COLUMN IF NOT EXISTS data_status text NOT NULL DEFAULT 'delayed',
  ADD COLUMN IF NOT EXISTS delay_minutes integer NOT NULL DEFAULT 15,
  ADD COLUMN IF NOT EXISTS provider_name text NOT NULL DEFAULT 'Licensed Provider Pending',
  ADD COLUMN IF NOT EXISTS is_daily_summary boolean NOT NULL DEFAULT false;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'chk_market_updates_data_status'
  ) THEN
    ALTER TABLE public.market_updates
      ADD CONSTRAINT chk_market_updates_data_status
      CHECK (data_status IN ('live', 'delayed', 'unavailable'));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'chk_market_updates_delay_minutes'
  ) THEN
    ALTER TABLE public.market_updates
      ADD CONSTRAINT chk_market_updates_delay_minutes
      CHECK (delay_minutes >= 0);
  END IF;
END
$$;

-- 3. Tighten public read RLS on market_updates & ipo_information to honor
--    scheduled/future timestamps consistently with articles.
DROP POLICY IF EXISTS "market_updates_public_read" ON public.market_updates;
CREATE POLICY "market_updates_public_read"
  ON public.market_updates FOR SELECT TO anon, authenticated
  USING (
    (status = 'published' AND (published_at IS NULL OR published_at <= now()))
    OR public.is_editorial_staff()
  );

DROP POLICY IF EXISTS "ipo_information_public_read" ON public.ipo_information;
CREATE POLICY "ipo_information_public_read"
  ON public.ipo_information FOR SELECT TO anon, authenticated
  USING (
    (status = 'published' AND (published_at IS NULL OR published_at <= now()))
    OR public.is_editorial_staff()
  );
