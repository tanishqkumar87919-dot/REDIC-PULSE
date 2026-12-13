'use client';

import { useState } from 'react';
import { BrandLogo } from '@/components/brand/BrandLogo';
import { ArticleCard } from '@/components/cards/ArticleCard';
import { MarketCard } from '@/components/cards/MarketCard';
import { NewsCard } from '@/components/cards/NewsCard';
import { BriefingPreferencesForm } from '@/components/forms/BriefingPreferencesForm';
import { useTheme } from '@/components/theme/ThemeProvider';
import { ThemeToggle } from '@/components/theme/ThemeToggle';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { Container } from '@/components/ui/Container';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { Spinner } from '@/components/ui/Spinner';

const COLOR_TOKENS = [
  { name: 'Deep Navy', hex: '#08111F', role: 'Primary dark canvas & editorial ink', swatch: 'bg-[#08111F] border border-slate-700' },
  { name: 'Charcoal', hex: '#111827', role: 'Elevated dark structural surface', swatch: 'bg-[#111827] border border-slate-700' },
  { name: 'White', hex: '#FFFFFF', role: 'Primary light surface & dark-mode text', swatch: 'bg-white border border-slate-300' },
  { name: 'Off-white', hex: '#F7F8FA', role: 'Light editorial paper canvas', swatch: 'bg-[#F7F8FA] border border-slate-300' },
  { name: 'Electric Blue', hex: '#1D63FF', role: 'Primary interactive & focus accent', swatch: 'bg-[#1D63FF] border border-blue-400' },
  { name: 'Neutral Grey', hex: '#5C6675', role: 'Secondary metadata & hairline contrast', swatch: 'bg-[#5C6675] border border-slate-500' },
] as const;

export function DesignSystemLab() {
  const { theme, setTheme, mounted } = useTheme();
  const [simulateLoading, setSimulateLoading] = useState(false);
  const [buttonLoading, setButtonLoading] = useState(false);
  const [savedIds, setSavedIds] = useState<string[]>([]);

  const toggleSaved = (id: string) => {
    setSavedIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  };

  const triggerButtonSpinner = () => {
    setButtonLoading(true);
    setTimeout(() => setButtonLoading(false), 1200);
  };

  return (
    <div className="space-y-16 py-12 sm:py-16">
      {/* Masthead & Interactive Theme/Loading Controls */}
      <Container className="space-y-6 border-b border-[var(--rp-border-subtle)] pb-10">
        <div className="flex flex-wrap items-center gap-2.5">
          <Badge variant="electric">PHASE 02 · VISUAL IDENTITY SYSTEM</Badge>
          <Badge variant="neutral">
            Active Theme: {mounted ? theme.toUpperCase() : 'DARK'}
          </Badge>
          <Badge variant="neutral">Bookmarked Specimens: {savedIds.length}</Badge>
        </div>

        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-3xl space-y-3">
            <h1 className="font-editorial text-4xl font-semibold tracking-tight text-[var(--rp-text-primary)] sm:text-5xl">
              REDIC PULSE Visual &amp; Editorial System
            </h1>
            <p className="text-base leading-relaxed text-[var(--rp-text-secondary)]">
              International financial and business intelligence design tokens covering Deep Navy,
              Charcoal, White, Off-white, Electric Blue, and Neutral Grey across Light and Dark
              reading modes.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              type="button"
              variant={!mounted || theme === 'dark' ? 'primary' : 'outline'}
              size="sm"
              onClick={() => setTheme('dark')}
            >
              Dark Navy Theme
            </Button>
            <Button
              type="button"
              variant={mounted && theme === 'light' ? 'primary' : 'outline'}
              size="sm"
              onClick={() => setTheme('light')}
            >
              Light Off-White Theme
            </Button>
            <Button
              type="button"
              variant={simulateLoading ? 'primary' : 'secondary'}
              size="sm"
              aria-pressed={simulateLoading}
              onClick={() => setSimulateLoading((prev) => !prev)}
            >
              {simulateLoading ? 'Showing Skeleton States' : 'Simulate Loading States'}
            </Button>
          </div>
        </div>
      </Container>

      {/* 1. Brand Logo Placement & Lockups */}
      <Container className="space-y-6">
        <SectionHeading
          eyebrow="01 // LOGO PLACEMENT & LOCKUPS"
          title="Brand Mark & Tagline System"
          description="Geometric pulse emblem paired with bold tracked display wordmark and Stay Informed. Stay Ahead. tagline."
        />

        <div className="grid gap-5 md:grid-cols-3">
          <div className="rounded-lg border border-slate-800 bg-[#08111F] p-6 space-y-4">
            <span className="font-mono text-[10px] tracking-widest text-slate-400 uppercase">
              DARK NAVY SURFACE · HORIZONTAL
            </span>
            <div>
              <BrandLogo variant="horizontal" tone="dark-surface" size="lg" showTagline />
            </div>
          </div>

          <div className="rounded-lg border border-slate-300 bg-[#F7F8FA] p-6 space-y-4">
            <span className="font-mono text-[10px] tracking-widest text-[#5C6675] uppercase">
              OFF-WHITE PAPER · STACKED
            </span>
            <div>
              <BrandLogo
                variant="stacked"
                size="lg"
                showTagline
                className="[&_span]:text-[#08111F] [&>span:last-child>span:last-child]:text-[#5C6675]"
              />
            </div>
          </div>

          <Card>
            <CardHeader>
              <span className="font-mono text-[10px] tracking-widest text-[var(--rp-text-muted)] uppercase">
                ACTIVE THEME · COMPACT &amp; MARK
              </span>
            </CardHeader>
            <CardBody className="flex items-center justify-between gap-4">
              <BrandLogo variant="horizontal" size="md" showTagline={false} />
              <BrandLogo variant="mark" size="lg" />
              <ThemeToggle />
            </CardBody>
          </Card>
        </div>
      </Container>

      {/* 2. Color System */}
      <Container className="space-y-6">
        <SectionHeading
          eyebrow="02 // COLOR SYSTEM"
          title="Core Editorial Palette"
          description="Restrained structural hierarchy using crisp 1px borders without excessive gradients or visual clutter."
        />

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {COLOR_TOKENS.map((token) => (
            <Card key={token.name}>
              <CardBody className="flex items-center gap-4">
                <div className={`h-14 w-14 shrink-0 rounded-md ${token.swatch}`} />
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <h3 className="font-semibold text-[var(--rp-text-primary)]">{token.name}</h3>
                    <span className="font-mono text-xs text-[var(--rp-accent-ink)]">
                      {token.hex}
                    </span>
                  </div>
                  <p className="text-xs text-[var(--rp-text-muted)]">{token.role}</p>
                </div>
              </CardBody>
            </Card>
          ))}
        </div>
      </Container>

      {/* 3. Typography System */}
      <Container className="space-y-6">
        <SectionHeading
          eyebrow="03 // TYPOGRAPHY SYSTEM"
          title="Editorial Serif, UI Sans & Tabular Numerals"
          description="Newsreader anchors longform and breaking headlines; Inter governs dense UI clarity; JetBrains Mono aligns market figures."
        />

        <Card>
          <CardBody className="space-y-6">
            <div className="border-b border-[var(--rp-border-subtle)] pb-5">
              <span className="font-mono text-[11px] text-[var(--rp-text-muted)] uppercase">
                Editorial Display (Newsreader)
              </span>
              <p className="mt-1 font-editorial text-3xl font-semibold tracking-tight text-[var(--rp-text-primary)] sm:text-4xl">
                India&apos;s Industrial Capex &amp; AI Infrastructure Enter Next Expansion Cycle
              </p>
            </div>
            <div className="border-b border-[var(--rp-border-subtle)] pb-5">
              <span className="font-mono text-[11px] text-[var(--rp-text-muted)] uppercase">
                UI Body &amp; Analytical Deck (Inter)
              </span>
              <p className="mt-1 max-w-3xl text-base leading-relaxed text-[var(--rp-text-secondary)]">
                Structured executive intelligence written for founders, institutional investors,
                policy analysts, and engineers across India&apos;s public and private markets.
              </p>
            </div>
            <div>
              <span className="font-mono text-[11px] text-[var(--rp-text-muted)] uppercase">
                Financial &amp; Telemetry Monospace (JetBrains Mono · tabular-nums)
              </span>
              <p className="mt-1 font-mono text-lg text-[var(--rp-text-primary)] tabular-nums">
                NSE // VERTICAL 02 // 10:30:00 IST // SCHEMA READY
              </p>
            </div>
          </CardBody>
        </Card>
      </Container>

      {/* 4. Market Cards, News Cards, Article Cards & Loading States */}
      <Container className="space-y-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <SectionHeading
            eyebrow="04 // EDITORIAL & MARKET CARDS + LOADING STATES"
            title="News, Article & Market Card Components"
            description="Structural UI component specimens showing awaiting-feed, directional, bookmarked, and skeleton loading states. No live market prices are fabricated."
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setSimulateLoading((prev) => !prev)}
          >
            {simulateLoading ? 'Restore Loaded Cards' : 'Preview Skeleton Loaders'}
          </Button>
        </div>

        {/* Market Cards Row */}
        <div className="space-y-3">
          <h3 className="font-mono text-xs tracking-widest text-[var(--rp-text-muted)] uppercase">
            Market Cards (Component State Specimens)
          </h3>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <MarketCard
              symbol="NIFTY 50"
              name="Benchmark Index Slot"
              exchange="NSE"
              valueLabel="AWAITING FEED"
              deltaLabel="PHASE 03"
              direction="awaiting-feed"
              updatedLabel="Feed Adapter Pending"
              statusTag="SPECIMEN"
              loading={simulateLoading}
            />
            <MarketCard
              symbol="SENSEX"
              name="30-Stock Equity Slot"
              exchange="BSE"
              valueLabel="00,000.00"
              deltaLabel="+0.00% UP STATE"
              direction="up"
              updatedLabel="Positive Token Preview"
              statusTag="SPECIMEN"
              loading={simulateLoading}
            />
            <MarketCard
              symbol="INDIA 10Y"
              name="Sovereign Yield Slot"
              exchange="RBI"
              valueLabel="0.000%"
              deltaLabel="-0.00% DOWN STATE"
              direction="down"
              updatedLabel="Negative Token Preview"
              statusTag="SPECIMEN"
              loading={simulateLoading}
            />
            <MarketCard
              symbol="USD / INR"
              name="FX Reference Slot"
              exchange="FBIL"
              valueLabel="00.0000"
              deltaLabel="0.00% NEUTRAL"
              direction="flat"
              updatedLabel="Neutral Token Preview"
              statusTag="SPECIMEN"
              loading={simulateLoading}
            />
          </div>
        </div>

        {/* News & Article Cards Grid */}
        <div className="space-y-3">
          <h3 className="font-mono text-xs tracking-widest text-[var(--rp-text-muted)] uppercase">
            Article &amp; News Cards (Interactive Bookmarking + Skeletons)
          </h3>
          <div className="grid gap-5 lg:grid-cols-3">
            <ArticleCard
              id="specimen-article-1"
              verticalLabel="Technology & AI"
              deskLabel="COMPONENT SPECIMEN // FEATURED"
              title="Structured Longform Intelligence Briefing Card"
              excerpt="Reusable featured editorial container designed for deep policy memos, quarterly earnings breakdowns, and sovereign AI infrastructure reports once live Supabase ingestion connects in Phase 03."
              byline="REDIC PULSE Editorial Desk"
              readTimeLabel="SCHEMA BOUND"
              takeaways={[
                'PostgreSQL `public.articles` typed row mapping',
                'Interactive local bookmark toggle with aria-pressed',
              ]}
              href="/verticals/technology-ai"
              featured
              bookmarked={savedIds.includes('specimen-article-1')}
              onToggleBookmark={toggleSaved}
              loading={simulateLoading}
            />

            <NewsCard
              id="specimen-news-1"
              verticalLabel="Policy"
              statusLabel="SPECIMEN"
              title="Compact Regulatory & Union Policy Dispatch Card"
              summary="Designed for crisp scanability of PLI scheme notices, RBI circulars, and SEBI consultations."
              sourceLabel="Schema: public.government_schemes"
              publishedLabel="PHASE 02 UI"
              href="/verticals/government-policies"
              bookmarked={savedIds.includes('specimen-news-1')}
              onToggleBookmark={toggleSaved}
              loading={simulateLoading}
            />
          </div>
        </div>
      </Container>

      {/* 5. Buttons, Spinners & Forms */}
      <Container className="space-y-8">
        <SectionHeading
          eyebrow="05 // BUTTONS, LOADING INDICATORS & FORMS"
          title="Interactive Controls & Accessible Inputs"
          description="Every button and form primitive supports keyboard focus visibility, disabled guards, loading spinners, and Light/Dark contrast."
        />

        <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
          <Card>
            <CardHeader>
              <span className="font-mono text-xs text-[var(--rp-text-muted)] uppercase">
                Button Variants &amp; Spinner States
              </span>
            </CardHeader>
            <CardBody className="space-y-6">
              <div className="flex flex-wrap items-center gap-3">
                <Button variant="primary">Primary Electric</Button>
                <Button variant="secondary">Secondary</Button>
                <Button variant="outline">Outline</Button>
                <Button variant="ghost">Ghost</Button>
                <Button variant="danger">Danger</Button>
              </div>

              <div className="flex flex-wrap items-center gap-3 border-t border-[var(--rp-border-subtle)] pt-5">
                <Button size="sm" variant="primary">
                  Small
                </Button>
                <Button size="md" variant="primary">
                  Medium
                </Button>
                <Button size="lg" variant="primary">
                  Large
                </Button>
                <Button variant="primary" disabled>
                  Disabled
                </Button>
              </div>

              <div className="flex flex-wrap items-center gap-4 border-t border-[var(--rp-border-subtle)] pt-5">
                <Button
                  type="button"
                  variant="primary"
                  loading={buttonLoading}
                  onClick={triggerButtonSpinner}
                >
                  {buttonLoading ? 'Running Action…' : 'Test Loading Spinner'}
                </Button>
                <div className="flex items-center gap-2 font-mono text-xs text-[var(--rp-text-muted)]">
                  <Spinner size="sm" />
                  <Spinner size="md" />
                  <span>Standalone Spinners</span>
                </div>
              </div>
            </CardBody>
          </Card>

          <BriefingPreferencesForm />
        </div>
      </Container>
    </div>
  );
}
