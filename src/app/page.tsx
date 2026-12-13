import { MarketCard } from '@/components/cards/MarketCard';
import { BriefingPreferencesForm } from '@/components/forms/BriefingPreferencesForm';
import { ScrollSequenceShowcase } from '@/components/showcase/ScrollSequenceShowcase';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { Container } from '@/components/ui/Container';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { VerticalExplorer } from '@/components/verticals/VerticalExplorer';
import { SITE_CONFIG } from '@/config/site';
import { checkSupabaseHealth } from '@/lib/supabase/health';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const supabaseHealth = await checkSupabaseHealth();

  const supabaseBadgeVariant =
    supabaseHealth.status === 'connected'
      ? 'positive'
      : supabaseHealth.status === 'unconfigured'
        ? 'warning'
        : 'negative';

  return (
    <div className="bg-[var(--rp-bg-canvas)] text-[var(--rp-text-primary)]">
      {/* Preserved 141-Frame Smooth Scroll-Scrubbed Animation Hero */}
      <ScrollSequenceShowcase supabaseStatus={supabaseHealth.status} />

      {/* Seven Core Coverage Verticals + Interactive Search/Filter */}
      <section
        id="verticals"
        className="scroll-mt-16 border-t border-[var(--rp-border-subtle)] bg-[var(--rp-bg-canvas)] py-16 sm:py-20"
      >
        <Container className="space-y-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <SectionHeading
              eyebrow="CORE COVERAGE ARCHITECTURE"
              title="Seven Intelligence Verticals"
              description="Canonical domain modules configured for India-first business, capital market, technology, policy, infrastructure, developer, and research coverage."
            />
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="electric">{SITE_CONFIG.regionFocus}</Badge>
              <Badge variant={supabaseBadgeVariant}>
                Supabase: {supabaseHealth.status.toUpperCase()}
              </Badge>
            </div>
          </div>

          <VerticalExplorer />
        </Container>
      </section>

      {/* Editorial Market Slots & Briefing Dispatch Preferences */}
      <section className="border-t border-[var(--rp-border-subtle)] bg-[var(--rp-bg-surface)] py-16 sm:py-20">
        <Container className="space-y-12">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <SectionHeading
              eyebrow="PHASE 02 // EDITORIAL & MARKET INTERFACE"
              title="Financial Trackers & Reader Preferences"
              description="Structured market card slots awaiting Phase 03 data ingestion alongside live briefing preference validation and the visual design system."
            />
            <Button href="/design-system" variant="outline" size="sm">
              Open Design System Lab →
            </Button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <MarketCard
              symbol="NIFTY 50"
              name="NSE Benchmark Equity Index"
              exchange="NSE"
              valueLabel="AWAITING FEED"
              deltaLabel="PHASE 03"
              direction="awaiting-feed"
              updatedLabel="Feed Connector Pending"
              statusTag="SLOT READY"
            />
            <MarketCard
              symbol="BSE SENSEX"
              name="30-Stock Capital Market Index"
              exchange="BSE"
              valueLabel="AWAITING FEED"
              deltaLabel="PHASE 03"
              direction="awaiting-feed"
              updatedLabel="Feed Connector Pending"
              statusTag="SLOT READY"
            />
            <MarketCard
              symbol="INDIA 10Y"
              name="Sovereign Benchmark Yield"
              exchange="RBI"
              valueLabel="AWAITING FEED"
              deltaLabel="PHASE 03"
              direction="awaiting-feed"
              updatedLabel="Feed Connector Pending"
              statusTag="SLOT READY"
            />
            <MarketCard
              symbol="USD / INR"
              name="Reference FX Spot Rate"
              exchange="FBIL"
              valueLabel="AWAITING FEED"
              deltaLabel="PHASE 03"
              direction="awaiting-feed"
              updatedLabel="Feed Connector Pending"
              statusTag="SLOT READY"
            />
          </div>

          <BriefingPreferencesForm />
        </Container>
      </section>

      {/* Foundation & Integration Readiness */}
      <section className="border-t border-[var(--rp-border-subtle)] bg-[var(--rp-bg-canvas)] py-16 sm:py-20">
        <Container className="space-y-10">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <SectionHeading
              eyebrow="SYSTEM DIAGNOSTICS"
              title="Architecture & Visual System Status"
              description="Live checks across Next.js App Router, strict TypeScript, Light/Dark theme tokens, Supabase integration boundaries, and the 141-frame canvas engine."
            />
            <Button href="/#sequence" variant="secondary" size="sm">
              Replay Scroll Sequence ↑
            </Button>
          </div>

          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            <Card>
              <CardHeader className="flex items-center justify-between">
                <span className="font-mono text-xs text-[var(--rp-text-muted)]">
                  SUPABASE INTEGRATION
                </span>
                <Badge variant={supabaseBadgeVariant}>{supabaseHealth.status}</Badge>
              </CardHeader>
              <CardBody className="space-y-3 text-sm text-[var(--rp-text-secondary)]">
                <p>{supabaseHealth.message}</p>
                <dl className="grid grid-cols-2 gap-3 border-t border-[var(--rp-border-subtle)] pt-3 font-mono text-xs">
                  <div>
                    <dt className="text-[var(--rp-text-muted)]">PUBLIC ENV</dt>
                    <dd className="text-[var(--rp-text-primary)]">
                      {supabaseHealth.publicConfigured ? 'Configured' : 'Awaiting Keys'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[var(--rp-text-muted)]">ADMIN KEY</dt>
                    <dd className="text-[var(--rp-text-primary)]">
                      {supabaseHealth.adminConfigured ? 'Server-Only Ready' : 'Not Set'}
                    </dd>
                  </div>
                </dl>
                <a
                  href="/api/db-status"
                  className="inline-block font-mono text-xs text-[var(--rp-accent-ink)] hover:underline"
                >
                  Inspect /api/db-status diagnostics →
                </a>
              </CardBody>
            </Card>

            <Card>
              <CardHeader className="flex items-center justify-between">
                <span className="font-mono text-xs text-[var(--rp-text-muted)]">
                  DESIGN SYSTEM &amp; THEMING
                </span>
                <Badge variant="positive">Active</Badge>
              </CardHeader>
              <CardBody className="space-y-3 text-sm text-[var(--rp-text-secondary)]">
                <p>
                  Deep Navy, Charcoal, White, Off-white, Electric Blue, and Neutral Grey tokens
                  active across both Light and Dark reading themes.
                </p>
                <Button href="/design-system" variant="outline" size="sm">
                  Inspect All UI Components →
                </Button>
              </CardBody>
            </Card>

            <Card>
              <CardHeader className="flex items-center justify-between">
                <span className="font-mono text-xs text-[var(--rp-text-muted)]">
                  141-FRAME CANVAS ENGINE
                </span>
                <Badge variant="electric">Active</Badge>
              </CardHeader>
              <CardBody className="space-y-3 text-sm text-[var(--rp-text-secondary)]">
                <p>
                  Prioritized bitmap caching, inertial scroll damping, sub-frame optical blending,
                  and interactive chapter scrubbing preserved natively alongside{' '}
                  <code className="font-mono text-[var(--rp-accent-ink)]">server.mjs</code>.
                </p>
                <a
                  href="/index.html"
                  className="inline-block font-mono text-xs text-[var(--rp-accent-ink)] hover:underline"
                >
                  Open standalone HTML showcase →
                </a>
              </CardBody>
            </Card>
          </div>
        </Container>
      </section>
    </div>
  );
}
