-- ============================================================================
-- Seed Data: Core RBAC Roles, 7 Canonical Intelligence Categories & Site Config
-- Idempotent (safe to re-run). Contains NO synthetic articles or fake figures.
-- ============================================================================

INSERT INTO public.user_roles (slug, name, description, permissions)
VALUES
  ('reader', 'Reader', 'Authenticated reader with bookmarking and alert preferences', '{"read": true, "bookmark": true}'::jsonb),
  ('analyst', 'Analyst', 'Research contributor able to author drafts and market updates', '{"read": true, "draft": true, "research": true}'::jsonb),
  ('editor', 'Editor', 'Editorial desk lead with full publishing permissions', '{"read": true, "draft": true, "publish": true, "media": true}'::jsonb),
  ('admin', 'Administrator', 'Full system, RBAC, settings, and audit governance access', '{"all": true}'::jsonb)
ON CONFLICT (slug) DO UPDATE SET
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  permissions = EXCLUDED.permissions;

INSERT INTO public.categories (slug, code, name, short_label, description, sort_order, is_active)
VALUES
  (
    'business-startups',
    '01',
    'Business & Startups',
    'Startups',
    'Indian venture rounds, unit-economics breakdowns, corporate restructurings, M&A filings, and founder execution.',
    1,
    true
  ),
  (
    'stock-markets',
    '02',
    'Stock Markets & Financial Updates',
    'Markets',
    'NSE/BSE equity flows, RBI monetary policy liquidity, quarterly earnings quality, and domestic institutional trends.',
    2,
    true
  ),
  (
    'technology-ai',
    '03',
    'Technology & AI Developments',
    'Tech & AI',
    'Foundation models, sovereign AI compute infrastructure, semiconductor fabrication, and enterprise automation across India.',
    3,
    true
  ),
  (
    'government-policies',
    '04',
    'Government Schemes & Policies',
    'Policy',
    'Union budgets, PLI production incentives, regulatory circulars, digital public infrastructure, and compliance shifts.',
    4,
    true
  ),
  (
    'upcoming-launches',
    '05',
    'Upcoming Launches & Projects',
    'Launches',
    'Infrastructure corridors, commercial real estate flagships, EV platforms, fintech product rollouts, and industrial parks.',
    5,
    true
  ),
  (
    'developer-ecosystem',
    '06',
    'Developer Ecosystem & Open Source',
    'Developers',
    'Open-source releases from Indian engineering teams, ONDC/UPI protocol updates, tooling benchmarks, and developer communities.',
    6,
    true
  ),
  (
    'future-markets',
    '07',
    'Future Markets & Industry Research',
    'Research',
    'Deep primary sector reports spanning green hydrogen, space-tech, defense manufacturing, and multi-year capital theses.',
    7,
    true
  )
ON CONFLICT (slug) DO UPDATE SET
  code = EXCLUDED.code,
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  description = EXCLUDED.description,
  sort_order = EXCLUDED.sort_order,
  is_active = EXCLUDED.is_active;

INSERT INTO public.website_settings (key, value, description, is_public)
VALUES
  ('site_name', '"REDIC PULSE"'::jsonb, 'Primary editorial brand name', true),
  ('tagline', '"Stay Informed. Stay Ahead."'::jsonb, 'Official platform tagline', true),
  ('region_focus', '"India · Global Markets"'::jsonb, 'Primary editorial coverage scope', true),
  ('maintenance_mode', 'false'::jsonb, 'Operational maintenance banner toggle', true),
  ('editorial_retention_days', '3650'::jsonb, 'Internal archive retention window in days', false)
ON CONFLICT (key) DO UPDATE SET
  value = EXCLUDED.value,
  description = EXCLUDED.description,
  is_public = EXCLUDED.is_public;
