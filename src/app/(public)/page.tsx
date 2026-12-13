import Link from 'next/link';
import { ArticleListGrid } from '@/components/cards/ArticleListGrid';
import { MarketCard } from '@/components/cards/MarketCard';
import { BriefingPreferencesForm } from '@/components/forms/BriefingPreferencesForm';
import { ScrollSequenceShowcase } from '@/components/showcase/ScrollSequenceShowcase';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardBody, CardFooter, CardHeader } from '@/components/ui/Card';
import { Container } from '@/components/ui/Container';
import { SampleContentBanner } from '@/components/ui/SampleContentBanner';
import { SectionHeading } from '@/components/ui/SectionHeading';
import {
  getHomepageIntelligenceData,
  getPublicWebsiteVisibilitySettings,
} from '@/lib/data/queries';
import { checkSupabaseHealth } from '@/lib/supabase/health';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const [supabaseHealth, data, visibility] = await Promise.all([
    checkSupabaseHealth(),
    getHomepageIntelligenceData(),
    getPublicWebsiteVisibilitySettings(),
  ]);

  return (
    <div className="bg-[var(--rp-bg-canvas)] text-[var(--rp-text-primary)]">
      {/* Preserved 141-Frame Smooth Scroll Animation Hero */}
      <ScrollSequenceShowcase supabaseStatus={supabaseHealth.status} />

      {/* 1. Breaking News */}
      {visibility.breakingTickerEnabled ? (
        <section
          id="breaking"
          className="scroll-mt-16 border-t border-[var(--rp-border-subtle)] bg-[var(--rp-bg-surface)] py-8"
        >
        <Container className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <Badge variant="negative">BREAKING NEWS</Badge>
              <Badge variant={data.dataOrigin === 'supabase' ? 'positive' : 'warning'}>
                {data.dataOrigin === 'supabase' ? 'LIVE DATABASE' : 'DEVELOPMENT SAMPLE'}
              </Badge>
            </div>
            <Link
              href="/news"
              className="font-mono text-xs text-[var(--rp-accent-ink)] hover:underline"
            >
              All Latest News →
            </Link>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            {data.breaking.map((item) => (
              <Link
                key={item.id}
                href={`/news/${item.slug}`}
                className="flex flex-col justify-between gap-2 rounded-md border border-[var(--rp-border-subtle)] bg-[var(--rp-bg-canvas)] p-4 transition-colors hover:border-[var(--rp-accent)]"
              >
                <div className="flex items-center justify-between gap-2 font-mono text-[11px]">
                  <span className="text-[var(--rp-accent-ink)]">{item.categoryShortLabel}</span>
                  <span className="text-[var(--rp-text-muted)]">
                    {item.isSample ? 'SAMPLE' : 'LIVE'} · {item.readTimeMinutes}m
                  </span>
                </div>
                <p className="font-editorial text-lg leading-snug font-semibold text-[var(--rp-text-primary)]">
                  {item.title}
                </p>
              </Link>
            ))}
          </div>

          <SampleContentBanner dataOrigin={data.dataOrigin} />
        </Container>
        </section>
      ) : null}

      {/* 2. Today's Headlines */}
      <section id="headlines" className="border-t border-[var(--rp-border-subtle)] py-14 sm:py-16">
        <Container className="space-y-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <SectionHeading
              eyebrow="TODAY'S HEADLINES"
              title="Daily India & Global Business Dispatch"
              description="Lead reporting across capital markets, technology, regulatory policy, and enterprise execution."
            />
            <Button href="/news" variant="outline" size="sm">
              Browse Full Newsroom →
            </Button>
          </div>

          <ArticleListGrid articles={data.headlines} />
        </Container>
      </section>

      {/* 3. Featured Stories */}
      <section
        id="featured"
        className="border-t border-[var(--rp-border-subtle)] bg-[var(--rp-bg-surface)] py-14 sm:py-16"
      >
        <Container className="space-y-8">
          <SectionHeading
            eyebrow="FEATURED STORIES"
            title="In-Depth Briefings & Sector Analysis"
            description="Longform intelligence reports backed by primary regulatory filings and market data."
          />

          <ArticleListGrid
            articles={data.featured}
            layout="featured"
            columnsClass="grid gap-5 lg:grid-cols-3"
          />
        </Container>
      </section>

      {/* 4. Market Snapshot */}
      <section id="markets" className="border-t border-[var(--rp-border-subtle)] py-14 sm:py-16">
        <Container className="space-y-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <SectionHeading
              eyebrow="MARKET SNAPSHOT"
              title="Indian Benchmarks, Yields & Currency"
              description="Structured telemetry slots backed by public.market_updates and primary-market IPO filings."
            />
            <Button href="/markets" variant="outline" size="sm">
              Stock Market &amp; IPO Desk →
            </Button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {data.markets.map((item) => (
              <MarketCard
                key={item.id}
                symbol={item.symbol}
                name={item.name}
                exchange={item.exchange}
                valueLabel={item.valueLabel}
                deltaLabel={item.deltaLabel}
                direction={item.direction}
                dataStatus={item.dataStatus}
                updatedLabel={item.sourceName}
                recordedAtLabel={
                  Number.isNaN(Date.parse(item.recordedAt))
                    ? item.recordedAt
                    : new Date(item.recordedAt).toLocaleString('en-IN', {
                        dateStyle: 'medium',
                        timeStyle: 'short',
                      })
                }
                statusTag={
                  item.dataStatus === 'live'
                    ? 'LIVE FEED'
                    : item.dataStatus === 'delayed'
                      ? `DELAYED ${item.delayMinutes}m`
                      : 'UNAVAILABLE'
                }
              />
            ))}
          </div>
        </Container>
      </section>

      {/* 5. Business Updates & 6. Technology Updates */}
      <section className="border-t border-[var(--rp-border-subtle)] bg-[var(--rp-bg-surface)] py-14 sm:py-16">
        <Container className="grid gap-12 lg:grid-cols-2">
          <div id="business" className="min-w-0 space-y-6">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <SectionHeading eyebrow="01 // BUSINESS UPDATES" title="Business & Startups" />
              <Link
                href="/business"
                className="shrink-0 font-mono text-xs text-[var(--rp-accent-ink)] hover:underline"
              >
                View Desk →
              </Link>
            </div>
            <ArticleListGrid
              articles={data.business}
              columnsClass="grid gap-4 sm:grid-cols-1"
            />
          </div>

          <div id="technology" className="min-w-0 space-y-6">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <SectionHeading eyebrow="03 // TECHNOLOGY UPDATES" title="Technology & AI" />
              <Link
                href="/technology"
                className="shrink-0 font-mono text-xs text-[var(--rp-accent-ink)] hover:underline"
              >
                View Desk →
              </Link>
            </div>
            <ArticleListGrid
              articles={data.technology}
              columnsClass="grid gap-4 sm:grid-cols-1"
            />
          </div>
        </Container>
      </section>

      {/* 7. Government Updates & 8. Upcoming Launches */}
      <section className="border-t border-[var(--rp-border-subtle)] py-14 sm:py-16">
        <Container className="grid gap-12 lg:grid-cols-2">
          <div id="government" className="min-w-0 space-y-6">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <SectionHeading
                eyebrow="04 // GOVERNMENT UPDATES"
                title="Schemes & Regulatory Policy"
              />
              <Link
                href="/government"
                className="shrink-0 font-mono text-xs text-[var(--rp-accent-ink)] hover:underline"
              >
                All Schemes →
              </Link>
            </div>

            <div className="grid gap-4">
              {data.government.schemes.map((scheme) => (
                <Card key={scheme.id} className="min-w-0 overflow-hidden">
                  <CardHeader className="flex min-w-0 flex-wrap items-center justify-between gap-2">
                    <span className="min-w-0 break-words font-mono text-[11px] text-[var(--rp-text-muted)]">
                      {scheme.ministry}
                    </span>
                    <Badge variant="warning" className="shrink-0">
                      {scheme.isSample ? 'SAMPLE' : 'SCHEME'}
                    </Badge>
                  </CardHeader>
                  <CardBody className="space-y-2">
                    <h3 className="font-editorial text-lg font-semibold text-[var(--rp-text-primary)]">
                      {scheme.title}
                    </h3>
                    <p className="text-sm text-[var(--rp-text-secondary)]">
                      {scheme.benefitsSummary}
                    </p>
                  </CardBody>
                  <CardFooter className="flex min-w-0 flex-wrap items-center justify-between gap-2 font-mono text-xs">
                    <span className="text-[var(--rp-text-muted)]">
                      Outlay: ₹{scheme.outlayCrores.toLocaleString('en-IN')} Cr
                    </span>
                    <Link
                      href="/government"
                      className="shrink-0 text-[var(--rp-accent-ink)] hover:underline"
                    >
                      Details →
                    </Link>
                  </CardFooter>
                </Card>
              ))}
            </div>
          </div>

          <div id="upcoming" className="min-w-0 space-y-6">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <SectionHeading
                eyebrow="05 // UPCOMING LAUNCHES"
                title="Projects & Infrastructure Rollouts"
              />
              <Link
                href="/upcoming"
                className="shrink-0 font-mono text-xs text-[var(--rp-accent-ink)] hover:underline"
              >
                All Launches →
              </Link>
            </div>

            <div className="grid gap-4">
              {data.upcoming.launches.slice(0, 2).map((launch) => (
                <Card key={launch.id} className="min-w-0 overflow-hidden">
                  <CardHeader className="flex min-w-0 flex-wrap items-center justify-between gap-2">
                    <span className="min-w-0 break-words font-mono text-[11px] text-[var(--rp-text-muted)]">
                      {launch.launchStatus.replace('_', ' ').toUpperCase()} · {launch.region}
                    </span>
                    <Badge variant="electric" className="shrink-0">
                      {launch.expectedWindow}
                    </Badge>
                  </CardHeader>
                  <CardBody className="space-y-2">
                    <h3 className="font-editorial text-lg font-semibold text-[var(--rp-text-primary)]">
                      {launch.title}
                    </h3>
                    <p className="text-sm text-[var(--rp-text-secondary)]">{launch.summary}</p>
                  </CardBody>
                  <CardFooter className="flex min-w-0 items-center justify-between gap-2 font-mono text-xs">
                    <span className="min-w-0 flex-1 truncate text-[var(--rp-text-muted)]">
                      Source: {launch.sourceName}
                    </span>
                    <Link
                      href="/upcoming"
                      className="shrink-0 text-[var(--rp-accent-ink)] hover:underline"
                    >
                      Track →
                    </Link>
                  </CardFooter>
                </Card>
              ))}
            </div>
          </div>
        </Container>
      </section>

      {/* 9. Developer Updates & 10. Future Markets */}
      <section className="border-t border-[var(--rp-border-subtle)] bg-[var(--rp-bg-surface)] py-14 sm:py-16">
        <Container className="grid gap-12 lg:grid-cols-2">
          <div id="developers" className="min-w-0 space-y-6">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <SectionHeading
                eyebrow="06 // DEVELOPER UPDATES"
                title="Open Source & DPI Ecosystem"
              />
              <Link
                href="/developers"
                className="shrink-0 font-mono text-xs text-[var(--rp-accent-ink)] hover:underline"
              >
                Developer Hub →
              </Link>
            </div>

            <div className="grid gap-4">
              {data.developers.projects.slice(0, 2).map((project) => (
                <Card key={project.id} className="min-w-0 overflow-hidden">
                  <CardHeader className="flex min-w-0 flex-wrap items-center justify-between gap-2">
                    <span className="min-w-0 break-words font-mono text-xs font-semibold text-[var(--rp-text-primary)]">
                      {project.name}
                    </span>
                    <Badge variant="electric" className="shrink-0">
                      {project.primaryLanguage}
                    </Badge>
                  </CardHeader>
                  <CardBody className="space-y-2">
                    <p className="text-sm text-[var(--rp-text-secondary)]">{project.summary}</p>
                  </CardBody>
                  <CardFooter className="flex min-w-0 flex-wrap items-center justify-between gap-2 font-mono text-xs text-[var(--rp-text-muted)]">
                    <span className="min-w-0 break-words">
                      {project.license} · {project.ecosystemTag}
                    </span>
                    <span className="shrink-0">★ {project.starsSnapshot.toLocaleString('en-IN')}</span>
                  </CardFooter>
                </Card>
              ))}
            </div>
          </div>

          <div id="future" className="min-w-0 space-y-6">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <SectionHeading
                eyebrow="07 // FUTURE MARKETS"
                title="Sector Research & Long-Horizon Theses"
              />
              <Link
                href="/future"
                className="shrink-0 font-mono text-xs text-[var(--rp-accent-ink)] hover:underline"
              >
                Future Markets →
              </Link>
            </div>

            <div className="grid gap-4">
              {data.futureMarkets.studies.map((study) => (
                <Card key={study.id} className="min-w-0 overflow-hidden">
                  <CardHeader className="flex min-w-0 flex-wrap items-center justify-between gap-2">
                    <span className="min-w-0 break-words font-mono text-[11px] text-[var(--rp-text-muted)]">
                      {study.sector}
                    </span>
                    <Badge
                      variant={study.projectedCagr !== null ? 'warning' : 'electric'}
                      className="shrink-0"
                    >
                      {study.projectedCagr !== null
                        ? `Forecast ${study.projectedCagr}% CAGR (${study.horizonYears}Y)`
                        : `${study.horizonYears}Y Sector Horizon`}
                    </Badge>
                  </CardHeader>
                  <CardBody className="space-y-2">
                    <h3 className="font-editorial text-lg font-semibold text-[var(--rp-text-primary)]">
                      {study.title}
                    </h3>
                    <p className="text-sm text-[var(--rp-text-secondary)]">{study.summary}</p>
                  </CardBody>
                  <CardFooter className="flex min-w-0 flex-wrap items-center justify-between gap-2 font-mono text-xs">
                    <span className="text-[var(--rp-text-muted)]">
                      {study.isSample ? 'SAMPLE STUDY' : 'RESEARCH'}
                    </span>
                    <Link
                      href={`/future/${study.researchCategory}`}
                      className="shrink-0 text-[var(--rp-accent-ink)] hover:underline"
                    >
                      9-Section Dossier →
                    </Link>
                  </CardFooter>
                </Card>
              ))}
            </div>
          </div>
        </Container>
      </section>

      {/* 11. Newsletter Subscription */}
      <section id="newsletter" className="border-t border-[var(--rp-border-subtle)] py-16 sm:py-20">
        <Container className="space-y-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <SectionHeading
              eyebrow="NEWSLETTER SUBSCRIPTION"
              title="Stay Informed. Stay Ahead."
              description="Subscribe to curated daily briefings, market close summaries, and weekly deep sector research."
            />
            <div className="flex items-center gap-3">
              <Button href="/newsletter" variant="outline" size="sm">
                Full Newsletter Page →
              </Button>
              <Button href="/#sequence" variant="secondary" size="sm">
                Replay Scroll Sequence ↑
              </Button>
            </div>
          </div>

          <BriefingPreferencesForm />
        </Container>
      </section>
    </div>
  );
}
