import Link from 'next/link';
import { MarketCard } from '@/components/cards/MarketCard';
import { BriefingPreferencesForm } from '@/components/forms/BriefingPreferencesForm';
import { ApiPredictionGraphsPanel } from '@/components/markets/ApiPredictionGraphsPanel';
import { LiveRatePredictionBoard } from '@/components/markets/LiveRatePredictionBoard';
import { ScrollSequenceShowcase } from '@/components/showcase/ScrollSequenceShowcase';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';
import { SampleContentBanner } from '@/components/ui/SampleContentBanner';
import { SectionHeading } from '@/components/ui/SectionHeading';
import {
  getHomepageIntelligenceData,
  getPublicWebsiteVisibilitySettings,
} from '@/lib/data/queries';
import { checkSupabaseHealth } from '@/lib/supabase/health';
import { formatShortDate } from '@/lib/utils/date';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const [supabaseHealth, data, visibility] = await Promise.all([
    checkSupabaseHealth(),
    getHomepageIntelligenceData(),
    getPublicWebsiteVisibilitySettings(),
  ]);

  const leadStory = data.featured[0] ?? data.headlines[0] ?? null;
  const secondaryFeatured = data.featured.slice(1, 3).length > 0
    ? data.featured.slice(1, 3)
    : data.headlines.slice(1, 3);
  const wireHeadlines = data.headlines.slice(0, 6);

  const leadBusiness = data.business[0] ?? null;
  const briefBusiness = data.business.slice(1, 3);

  return (
    <div className="bg-[var(--rp-bg-canvas)] text-[var(--rp-text-primary)]">
      {/* Preserved 141-Frame Smooth Scroll Animation Hero */}
      <ScrollSequenceShowcase supabaseStatus={supabaseHealth.status} />

      {/* 1. Breaking News Wire */}
      {visibility.breakingTickerEnabled ? (
        <section
          id="breaking"
          className="scroll-mt-16 border-t-4 border-[#111111] bg-[var(--rp-bg-surface)] py-5 dark:border-[#F5C518]"
        >
          <Container className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[var(--rp-border-box)] pb-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <Badge variant="yellow">BREAKING DISPATCH</Badge>
                <span className="font-mono text-[10px] tracking-[0.12em] text-[var(--rp-text-muted)] uppercase">
                  {data.dataOrigin === 'supabase' ? 'LIVE DATABASE' : 'DEVELOPMENT SAMPLE'}
                </span>
              </div>
              <Link
                href="/news"
                className="font-mono text-xs font-semibold text-[var(--rp-text-primary)] underline decoration-[#F5C518] decoration-2 underline-offset-4 hover:text-[var(--rp-accent-ink)]"
              >
                All Latest News →
              </Link>
            </div>

            <div className="grid divide-y-2 divide-[var(--rp-border-subtle)] md:grid-cols-2 md:divide-x-2 md:divide-y-0">
              {data.breaking.map((item) => (
                <Link
                  key={item.id}
                  href={`/news/${item.slug}`}
                  className="group flex min-w-0 flex-col justify-between gap-1.5 py-3 md:px-5 md:first:pl-0 md:last:pr-0"
                >
                  <div className="flex items-center justify-between gap-2 font-mono text-[10px] tracking-[0.1em] uppercase">
                    <Badge variant="electric">{item.categoryShortLabel}</Badge>
                    <span className="text-[var(--rp-text-muted)] tabular-nums">
                      {item.readTimeMinutes}m read
                    </span>
                  </div>
                  <p className="font-editorial text-[1.1rem] leading-[1.28] font-medium text-[var(--rp-text-primary)] group-hover:underline group-hover:decoration-[#F5C518] group-hover:decoration-2 group-hover:underline-offset-4">
                    {item.title}
                  </p>
                </Link>
              ))}
            </div>

            <SampleContentBanner dataOrigin={data.dataOrigin} />
          </Container>
        </section>
      ) : null}

      {/* 2. Front Page: Black Lead Featured Story, Secondary Features & Latest News Wire */}
      <section
        id="headlines"
        className="border-t-4 border-[#111111] py-12 dark:border-[#3E3E3B] sm:py-14"
      >
        <Container className="space-y-8">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b-2 border-[var(--rp-border-box)] pb-4">
            <SectionHeading
              eyebrow="FRONT PAGE EDITION"
              title="Lead Dispatches & Today's Wire"
              description="High-signal journalism across Indian capital markets, enterprise strategy, technology, and policy."
            />
            <Button href="/news" variant="outline" size="sm">
              Full Newsroom Archive →
            </Button>
          </div>

          <div id="featured" className="grid gap-10 lg:grid-cols-12">
            {/* Left 8 Cols: Black Featured Lead Story + Bold Secondary Boxes */}
            <div className="min-w-0 space-y-8 lg:col-span-8">
              {leadStory ? (
                <article className="group border-2 border-[#3E3E3B] border-t-[6px] border-t-[#F5C518] bg-[#111111] p-5 text-white shadow-[5px_5px_0_0_#F5C518] sm:p-7">
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <Badge variant="yellow">{leadStory.categoryShortLabel}</Badge>
                      <span className="font-mono text-[10px] font-medium tracking-[0.12em] text-[#FFD84D] uppercase">
                        Featured Lead Report
                      </span>
                    </div>
                    <span className="font-mono text-[11px] text-[#B8B5AC] tabular-nums">
                      {formatShortDate(leadStory.publishedAt)} · {leadStory.readTimeMinutes} min read
                    </span>
                  </div>

                  {leadStory.coverImageUrl ? (
                    <div className="mb-5 overflow-hidden border-2 border-[#3A3A37] bg-[#222222]">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={leadStory.coverImageUrl}
                        alt={leadStory.coverImageAlt || leadStory.title}
                        loading="lazy"
                        decoding="async"
                        className="aspect-[16/9] w-full object-cover"
                      />
                    </div>
                  ) : null}

                  <h3 className="font-editorial text-2xl leading-[1.12] font-medium tracking-[-0.02em] text-white sm:text-4xl">
                    <Link
                      href={`/news/${leadStory.slug}`}
                      className="transition-colors hover:text-[#FFD84D]"
                    >
                      {leadStory.title}
                    </Link>
                  </h3>

                  <p className="mt-3 max-w-[66ch] text-[15px] leading-[1.65] text-[#DEDCD4]">
                    {leadStory.summary}
                  </p>

                  <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t-2 border-[#2E2E2B] pt-4">
                    <span className="font-mono text-[11px] text-[#B8B5AC]">
                      By <strong className="font-medium text-white">{leadStory.authorName}</strong> · {leadStory.authorTitle}
                    </span>
                    <Button href={`/news/${leadStory.slug}`} variant="primary" size="sm">
                      Read Lead Brief →
                    </Button>
                  </div>
                </article>
              ) : null}

              {/* Secondary Editorial Stories */}
              {secondaryFeatured.length > 0 ? (
                <div className="grid gap-6 border-t-2 border-[var(--rp-border-box)] pt-6 md:grid-cols-2">
                  {secondaryFeatured.map((story) => (
                    <article
                      key={story.id}
                      className="min-w-0 space-y-2.5 rounded-[2px] border-2 border-[var(--rp-border-box)] border-t-4 border-t-[#F5C518] bg-[var(--rp-bg-surface)] p-4 shadow-[3px_3px_0_0_var(--rp-box-shadow)] md:p-5"
                    >
                      <div className="flex items-center justify-between gap-2 font-mono text-[10px] tracking-[0.1em] uppercase">
                        <Badge variant="electric">{story.categoryShortLabel}</Badge>
                        <span className="text-[var(--rp-text-muted)] tabular-nums">
                          {story.readTimeMinutes}m
                        </span>
                      </div>
                      <h4 className="font-editorial text-xl leading-[1.2] font-medium tracking-[-0.01em] text-[var(--rp-text-primary)]">
                        <Link
                          href={`/news/${story.slug}`}
                          className="hover:underline hover:decoration-[#F5C518] hover:decoration-2 hover:underline-offset-4"
                        >
                          {story.title}
                        </Link>
                      </h4>
                      <p className="text-[13.5px] leading-[1.55] text-[var(--rp-text-secondary)]">
                        {story.summary}
                      </p>
                      <div className="border-t-2 border-[var(--rp-border-subtle)] pt-2 font-mono text-[11px] text-[var(--rp-text-muted)]">
                        {story.authorName} · {formatShortDate(story.publishedAt)}
                      </div>
                    </article>
                  ))}
                </div>
              ) : null}
            </div>

            {/* Right 4 Cols: Latest News Chronological Rail */}
            <aside
              aria-label="Latest News Wire"
              className="min-w-0 space-y-4 lg:col-span-4 lg:border-l-2 lg:border-[var(--rp-border-box)] lg:pl-7"
            >
              <div className="flex items-baseline justify-between border-b-2 border-[var(--rp-text-primary)] pb-2.5">
                <h3 className="font-display text-xs font-bold tracking-[0.1em] text-[var(--rp-text-primary)] uppercase">
                  Latest News Feed
                </h3>
                <Link
                  href="/news"
                  className="font-mono text-[11px] font-semibold text-[var(--rp-text-primary)] underline decoration-[#F5C518] decoration-2 underline-offset-4 hover:text-[var(--rp-accent-ink)]"
                >
                  All Wire →
                </Link>
              </div>

              <div className="divide-y divide-[var(--rp-border-subtle)]">
                {wireHeadlines.map((item, idx) => (
                  <article key={item.id} className="group py-3.5 first:pt-1 last:pb-0">
                    <Link href={`/news/${item.slug}`} className="block space-y-1.5">
                      <div className="flex items-center justify-between gap-2 font-mono text-[10px] tracking-[0.08em] uppercase">
                        <span className="flex items-center gap-1.5">
                          <span
                            className={
                              idx === 0
                                ? 'rounded-[2px] bg-[#F5C518] px-1.5 py-0.5 font-bold text-[#111111]'
                                : 'text-[var(--rp-text-muted)]'
                            }
                          >
                            {String(idx + 1).padStart(2, '0')}
                          </span>
                          <span className="text-[var(--rp-text-muted)]">· {item.categoryShortLabel}</span>
                        </span>
                        <span className="text-[var(--rp-text-muted)] tabular-nums">
                          {formatShortDate(item.publishedAt)}
                        </span>
                      </div>
                      <h4 className="font-editorial text-[1.06rem] leading-[1.26] font-medium text-[var(--rp-text-primary)] group-hover:underline group-hover:decoration-[#F5C518] group-hover:decoration-2 group-hover:underline-offset-4">
                        {item.title}
                      </h4>
                      <p className="line-clamp-2 text-xs leading-relaxed text-[var(--rp-text-secondary)]">
                        {item.summary}
                      </p>
                    </Link>
                  </article>
                ))}
              </div>
            </aside>
          </div>
        </Container>
      </section>

      {/* 3. Indian Stock Market Overview — Black & Charcoal Market Section + Live Rate Prediction Graph */}
      <section
        id="markets"
        className="border-t-4 border-[#F5C518] bg-[#111111] py-12 text-white sm:py-14"
      >
        <Container className="space-y-8">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b-2 border-[#2E2E2B] pb-4">
            <div className="max-w-2xl space-y-1.5">
              <p className="font-mono text-[11px] font-medium tracking-[0.14em] text-[#FFD84D] uppercase">
                INDIAN CAPITAL MARKETS &amp; RATE PREDICTION
              </p>
              <h2 className="font-display text-2xl leading-[1.18] font-bold tracking-[-0.02em] text-white sm:text-3xl">
                Live Benchmarks, Trends &amp; Statistical Rate Projections
              </h2>
              <p className="text-sm leading-relaxed text-[#CFCBC0] sm:text-base">
                Real session telemetry paired with quantitative regression projections and 80% empirical volatility corridors.
              </p>
            </div>
            <Button href="/markets" variant="primary" size="sm">
              Stock Market &amp; IPO Desk →
            </Button>
          </div>

          <LiveRatePredictionBoard
            initialSeriesList={data.liveSeries}
            defaultSymbol="USD/INR"
          />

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
                sparkline={item.sparkline}
                projectedTargetLabel={item.projectedTargetLabel}
                projectedDeltaLabel={item.projectedDeltaLabel}
                tone="dark"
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

          <ApiPredictionGraphsPanel initialPayload={data.externalPredictions} />
        </Container>
      </section>

      {/* 4. Business & Startup Intelligence */}
      <section
        id="business"
        className="border-t-4 border-[#111111] py-12 dark:border-[#3E3E3B] sm:py-14"
      >
        <Container className="space-y-8">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b-2 border-[var(--rp-border-box)] pb-4">
            <SectionHeading
              eyebrow="DESK 01 // BUSINESS & STARTUPS"
              title="Corporate Strategy, Capital Raises & M&A"
            />
            <Link
              href="/business"
              className="font-mono text-xs font-semibold text-[var(--rp-text-primary)] underline decoration-[#F5C518] decoration-2 underline-offset-4 hover:text-[var(--rp-accent-ink)]"
            >
              View Business Desk →
            </Link>
          </div>

          <div className="grid gap-8 lg:grid-cols-12">
            {leadBusiness ? (
              <article className="min-w-0 rounded-[2px] border-2 border-[var(--rp-border-box)] border-l-[6px] border-l-[#F5C518] bg-[var(--rp-bg-surface)] p-6 shadow-[4px_4px_0_0_var(--rp-box-shadow)] lg:col-span-6">
                <div className="mb-3 flex items-center justify-between gap-2 font-mono text-[10px] tracking-[0.1em] uppercase">
                  <Badge variant="electric">
                    {leadBusiness.moduleMeta?.highlightLabel || 'Venture & Enterprise'}
                  </Badge>
                  <span className="text-[var(--rp-text-muted)]">
                    {formatShortDate(leadBusiness.publishedAt)}
                  </span>
                </div>
                <h3 className="font-editorial text-2xl leading-[1.16] font-medium text-[var(--rp-text-primary)]">
                  <Link
                    href={`/news/${leadBusiness.slug}`}
                    className="hover:underline hover:decoration-[#F5C518] hover:decoration-2 hover:underline-offset-4"
                  >
                    {leadBusiness.title}
                  </Link>
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-[var(--rp-text-secondary)]">
                  {leadBusiness.summary}
                </p>
                <div className="mt-5 flex items-center justify-between border-t-2 border-[var(--rp-border-subtle)] pt-3 font-mono text-[11px] text-[var(--rp-text-muted)]">
                  <span>{leadBusiness.authorName}</span>
                  <Link
                    href={`/news/${leadBusiness.slug}`}
                    className="font-semibold text-[var(--rp-text-primary)] underline decoration-[#F5C518] decoration-2 underline-offset-4 hover:text-[var(--rp-accent-ink)]"
                  >
                    Read Brief →
                  </Link>
                </div>
              </article>
            ) : null}

            <div className="min-w-0 divide-y-2 divide-[var(--rp-border-subtle)] lg:col-span-6 lg:border-l-2 lg:border-[var(--rp-border-box)] lg:pl-7">
              {briefBusiness.map((story) => (
                <article key={story.id} className="py-4 first:pt-0 last:pb-0">
                  <div className="mb-1.5 flex items-center justify-between gap-2 font-mono text-[10px] uppercase">
                    <Badge variant="electric">
                      {story.moduleMeta?.highlightLabel || story.categoryShortLabel}
                    </Badge>
                    <span className="text-[var(--rp-text-muted)] tabular-nums">
                      {story.readTimeMinutes}m read
                    </span>
                  </div>
                  <h4 className="font-editorial text-xl leading-snug font-medium text-[var(--rp-text-primary)]">
                    <Link
                      href={`/news/${story.slug}`}
                      className="hover:underline hover:decoration-[#F5C518] hover:decoration-2 hover:underline-offset-4"
                    >
                      {story.title}
                    </Link>
                  </h4>
                  <p className="mt-1.5 text-sm leading-relaxed text-[var(--rp-text-secondary)]">
                    {story.summary}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </Container>
      </section>

      {/* 5. Technology Developments */}
      <section
        id="technology"
        className="border-t-4 border-[#111111] bg-[var(--rp-bg-surface)] py-12 dark:border-[#3E3E3B] sm:py-14"
      >
        <Container className="space-y-8">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b-2 border-[var(--rp-border-box)] pb-4">
            <SectionHeading
              eyebrow="DESK 03 // TECHNOLOGY & AI"
              title="Sovereign Compute, Semiconductors & Deep Tech"
            />
            <Link
              href="/technology"
              className="font-mono text-xs font-semibold text-[var(--rp-text-primary)] underline decoration-[#F5C518] decoration-2 underline-offset-4 hover:text-[var(--rp-accent-ink)]"
            >
              View Technology Desk →
            </Link>
          </div>

          <div className="grid gap-6 divide-y-2 divide-[var(--rp-border-box)] md:grid-cols-3 md:gap-0 md:divide-x-2 md:divide-y-0">
            {data.technology.map((story) => (
              <article
                key={story.id}
                className="min-w-0 space-y-2.5 pt-4 first:pt-0 md:px-6 md:pt-0 md:first:pl-0 md:last:pr-0"
              >
                <div className="flex items-center justify-between gap-2 font-mono text-[10px] tracking-[0.08em] uppercase">
                  <Badge variant="electric">
                    {story.moduleMeta?.highlightLabel || 'TECH WIRE'}
                  </Badge>
                  <span className="text-[var(--rp-text-muted)] tabular-nums">
                    {formatShortDate(story.publishedAt)}
                  </span>
                </div>
                <h3 className="font-editorial text-xl leading-[1.2] font-medium text-[var(--rp-text-primary)]">
                  <Link
                    href={`/news/${story.slug}`}
                    className="hover:underline hover:decoration-[#F5C518] hover:decoration-2 hover:underline-offset-4"
                  >
                    {story.title}
                  </Link>
                </h3>
                <p className="text-[13.5px] leading-[1.55] text-[var(--rp-text-secondary)]">
                  {story.summary}
                </p>
                <p className="pt-1 font-mono text-[11px] text-[var(--rp-text-muted)]">
                  {story.authorName} · {story.readTimeMinutes}m read
                </p>
              </article>
            ))}
          </div>
        </Container>
      </section>

      {/* 6. Government Policies & 7. Upcoming Launches */}
      <section className="border-t-4 border-[#111111] py-12 dark:border-[#3E3E3B] sm:py-14">
        <Container className="grid gap-12 lg:grid-cols-12">
          {/* Policy Gazette */}
          <div id="government" className="min-w-0 space-y-5 lg:col-span-7">
            <div className="flex flex-wrap items-end justify-between gap-3 border-b-2 border-[var(--rp-border-box)] pb-3">
              <SectionHeading
                eyebrow="DESK 04 // GOVERNMENT & POLICIES"
                title="Schemes, Fiscal Outlays & Regulatory Circulars"
              />
              <Link
                href="/government"
                className="shrink-0 font-mono text-xs font-semibold text-[var(--rp-text-primary)] underline decoration-[#F5C518] decoration-2 underline-offset-4 hover:text-[var(--rp-accent-ink)]"
              >
                All Schemes →
              </Link>
            </div>

            <div className="divide-y-2 divide-[var(--rp-border-subtle)] rounded-[2px] border-2 border-[var(--rp-border-box)] bg-[var(--rp-bg-surface)] shadow-[3px_3px_0_0_var(--rp-box-shadow)]">
              {data.government.schemes.map((scheme) => (
                <div key={scheme.id} className="space-y-2 p-4 sm:p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-[11px] font-medium text-[var(--rp-text-muted)]">
                      {scheme.ministry}
                    </span>
                    <div className="flex items-center gap-2">
                      {scheme.outlayCrores > 0 ? (
                        <span className="font-mono text-[11px] font-semibold text-[var(--rp-text-primary)] tabular-nums">
                          Outlay: ₹{scheme.outlayCrores.toLocaleString('en-IN')} Cr
                        </span>
                      ) : null}
                      <Badge variant={scheme.isSample ? 'warning' : 'positive'}>
                        {scheme.isSample ? 'SAMPLE' : 'VERIFIED'}
                      </Badge>
                    </div>
                  </div>
                  <h3 className="font-editorial text-lg leading-snug font-medium text-[var(--rp-text-primary)]">
                    <Link
                      href="/government"
                      className="hover:underline hover:decoration-[#F5C518] hover:decoration-2 hover:underline-offset-4"
                    >
                      {scheme.title}
                    </Link>
                  </h3>
                  <p className="text-sm leading-relaxed text-[var(--rp-text-secondary)]">
                    {scheme.benefitsSummary}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Upcoming Launches Timeline */}
          <div id="upcoming" className="min-w-0 space-y-5 lg:col-span-5">
            <div className="flex flex-wrap items-end justify-between gap-3 border-b-2 border-[var(--rp-border-box)] pb-3">
              <SectionHeading
                eyebrow="DESK 05 // UPCOMING LAUNCHES"
                title="Verified Milestones & Rollouts"
              />
              <Link
                href="/upcoming"
                className="shrink-0 font-mono text-xs font-semibold text-[var(--rp-text-primary)] underline decoration-[#F5C518] decoration-2 underline-offset-4 hover:text-[var(--rp-accent-ink)]"
              >
                All Launches →
              </Link>
            </div>

            <div className="space-y-4 border-l-4 border-[#F5C518] pl-5">
              {data.upcoming.launches.slice(0, 3).map((launch) => (
                <div
                  key={launch.id}
                  className="relative min-w-0 rounded-[2px] border-2 border-[var(--rp-border-box)] bg-[var(--rp-bg-surface)] p-4 shadow-[3px_3px_0_0_var(--rp-box-shadow)]"
                >
                  <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                    <span className="min-w-0 break-words font-mono text-[10px] tracking-[0.08em] text-[var(--rp-text-muted)] uppercase">
                      {launch.launchStatus.replace('_', ' ')} · {launch.region}
                    </span>
                    <Badge variant="electric" className="shrink-0">
                      {launch.expectedWindow}
                    </Badge>
                  </div>
                  <h3 className="font-editorial text-lg leading-snug font-medium text-[var(--rp-text-primary)]">
                    <Link
                      href="/upcoming"
                      className="hover:underline hover:decoration-[#F5C518] hover:decoration-2 hover:underline-offset-4"
                    >
                      {launch.title}
                    </Link>
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[var(--rp-text-secondary)]">
                    {launch.summary}
                  </p>
                  <div className="mt-3 flex min-w-0 items-center justify-between gap-2 border-t border-[var(--rp-border-subtle)] pt-2 font-mono text-[10px] text-[var(--rp-text-muted)]">
                    <span className="min-w-0 flex-1 truncate">
                      Source: {launch.sourceName}
                    </span>
                    <Link
                      href="/upcoming"
                      className="shrink-0 font-semibold text-[var(--rp-text-primary)] underline decoration-[#F5C518] decoration-2 underline-offset-4 hover:text-[var(--rp-accent-ink)]"
                    >
                      Track →
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </Container>
      </section>

      {/* 8. Developer Ecosystem & 9. Future Markets + Research Reports */}
      <section className="border-t-4 border-[#111111] bg-[var(--rp-bg-surface)] py-12 dark:border-[#3E3E3B] sm:py-14">
        <Container className="space-y-12">
          {/* Developer Hub Ledger */}
          <div id="developers" className="min-w-0 space-y-5">
            <div className="flex flex-wrap items-end justify-between gap-3 border-b-2 border-[var(--rp-border-box)] pb-3">
              <SectionHeading
                eyebrow="DESK 06 // DEVELOPER HUB"
                title="Open-Source Engineering, DPI Protocols & Releases"
              />
              <Link
                href="/developers"
                className="shrink-0 font-mono text-xs font-semibold text-[var(--rp-text-primary)] underline decoration-[#F5C518] decoration-2 underline-offset-4 hover:text-[var(--rp-accent-ink)]"
              >
                Open Developer Hub →
              </Link>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {data.developers.projects.slice(0, 4).map((project) => (
                <div
                  key={project.id}
                  className="flex min-w-0 flex-col justify-between rounded-[2px] border-2 border-[var(--rp-border-box)] bg-[var(--rp-bg-canvas)] p-4 shadow-[3px_3px_0_0_var(--rp-box-shadow)] transition-colors hover:border-[#F5C518]"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate font-display text-sm font-semibold text-[var(--rp-text-primary)]">
                        {project.name}
                      </span>
                      <Badge variant="electric" className="shrink-0">
                        {project.primaryLanguage}
                      </Badge>
                    </div>
                    <p className="text-xs leading-relaxed text-[var(--rp-text-secondary)]">
                      {project.summary}
                    </p>
                  </div>
                  <div className="mt-4 flex items-center justify-between gap-2 border-t border-[var(--rp-border-subtle)] pt-2.5 font-mono text-[10px] text-[var(--rp-text-muted)]">
                    <span className="truncate">
                      {project.license} · {project.ecosystemTag}
                    </span>
                    {project.starsSnapshot > 0 ? (
                      <span className="shrink-0 tabular-nums">
                        ★ {project.starsSnapshot.toLocaleString('en-IN')}
                      </span>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Future Market Opportunities & Research Reports Split */}
          <div className="grid gap-10 border-t-2 border-[var(--rp-border-box)] pt-10 lg:grid-cols-12">
            {/* Future Markets Opportunities */}
            <div id="future" className="min-w-0 space-y-5 lg:col-span-6">
              <div className="flex flex-wrap items-end justify-between gap-3 border-b-2 border-[var(--rp-border-box)] pb-3">
                <SectionHeading
                  eyebrow="DESK 07 // FUTURE MARKETS"
                  title="Sector Dossiers & Structural Opportunities"
                />
                <Link
                  href="/future"
                  className="shrink-0 font-mono text-xs font-semibold text-[var(--rp-text-primary)] underline decoration-[#F5C518] decoration-2 underline-offset-4 hover:text-[var(--rp-accent-ink)]"
                >
                  10 Sectors →
                </Link>
              </div>

              <div className="divide-y-2 divide-[var(--rp-border-subtle)] rounded-[2px] border-2 border-[var(--rp-border-box)] bg-[var(--rp-bg-canvas)] shadow-[3px_3px_0_0_var(--rp-box-shadow)]">
                {data.futureMarkets.studies.map((study) => (
                  <div key={study.id} className="space-y-2 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono text-[10px] font-medium tracking-[0.08em] text-[var(--rp-text-muted)] uppercase">
                        {study.sector}
                      </span>
                      <Badge variant={study.projectedCagr !== null ? 'electric' : 'neutral'}>
                        {study.projectedCagr !== null
                          ? `Forecast ${study.projectedCagr}% CAGR (${study.horizonYears}Y)`
                          : `${study.horizonYears}Y Sector Horizon`}
                      </Badge>
                    </div>
                    <h3 className="font-editorial text-lg leading-snug font-medium text-[var(--rp-text-primary)]">
                      <Link
                        href={`/future/${study.researchCategory}`}
                        className="hover:underline hover:decoration-[#F5C518] hover:decoration-2 hover:underline-offset-4"
                      >
                        {study.title}
                      </Link>
                    </h3>
                    <p className="text-xs leading-relaxed text-[var(--rp-text-secondary)]">
                      {study.summary}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Industry Research & Reports */}
            <div id="research" className="min-w-0 space-y-5 lg:col-span-6">
              <div className="flex flex-wrap items-end justify-between gap-3 border-b-2 border-[var(--rp-border-box)] pb-3">
                <SectionHeading
                  eyebrow="RESEARCH ARCHIVE"
                  title="Verified Reports & Cited Monographs"
                />
                <Link
                  href="/research"
                  className="shrink-0 font-mono text-xs font-semibold text-[var(--rp-text-primary)] underline decoration-[#F5C518] decoration-2 underline-offset-4 hover:text-[var(--rp-accent-ink)]"
                >
                  All Reports →
                </Link>
              </div>

              <div className="divide-y-2 divide-[var(--rp-border-subtle)] rounded-[2px] border-2 border-[var(--rp-border-box)] bg-[var(--rp-bg-canvas)] shadow-[3px_3px_0_0_var(--rp-box-shadow)]">
                {data.futureMarkets.reports.map((report) => (
                  <div key={report.id} className="space-y-2 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono text-[10px] tracking-[0.08em] text-[var(--rp-text-muted)] uppercase">
                        {report.sectorLabel} · {formatShortDate(report.publishedAt)}
                      </span>
                      <Badge variant={report.isSubscriberOnly ? 'warning' : 'positive'}>
                        {report.isSubscriberOnly ? 'Subscriber Access' : 'Open Access'}
                      </Badge>
                    </div>
                    <h3 className="font-editorial text-lg leading-snug font-medium text-[var(--rp-text-primary)]">
                      <Link
                        href={`/research/${report.slug}`}
                        className="hover:underline hover:decoration-[#F5C518] hover:decoration-2 hover:underline-offset-4"
                      >
                        {report.title}
                      </Link>
                    </h3>
                    <p className="text-xs leading-relaxed text-[var(--rp-text-secondary)]">
                      {report.summary}
                    </p>
                    <p className="font-mono text-[10px] text-[var(--rp-text-muted)]">
                      {report.statistics.length} cited stats · {report.references.length} primary sources
                      {report.pageCount !== null ? ` · ${report.pageCount} pages` : ''}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </Container>
      </section>

      {/* 10. Newsletter Subscription */}
      <section id="newsletter" className="border-t-4 border-[#111111] py-14 dark:border-[#3E3E3B] sm:py-16">
        <Container className="grid gap-10 lg:grid-cols-12">
          <div className="min-w-0 space-y-5 lg:col-span-5">
            <SectionHeading
              eyebrow="NEWSLETTER SUBSCRIPTION"
              title="Stay Informed. Stay Ahead."
              description="Curated morning briefings, NSE/BSE close recaps, and empirical deep sector research crafted for decision-makers."
            />

            <div className="divide-y-2 divide-[var(--rp-border-subtle)] rounded-[2px] border-2 border-[var(--rp-border-box)] bg-[var(--rp-bg-surface)] text-xs shadow-[3px_3px_0_0_var(--rp-box-shadow)]">
              <div className="flex items-center justify-between px-4 py-3">
                <span className="font-display font-semibold text-[var(--rp-text-primary)]">
                  Daily Morning Dispatch
                </span>
                <span className="font-mono text-[var(--rp-text-muted)]">07:30 IST</span>
              </div>
              <div className="flex items-center justify-between px-4 py-3">
                <span className="font-display font-semibold text-[var(--rp-text-primary)]">
                  Market Close Summary
                </span>
                <span className="font-mono text-[var(--rp-text-muted)]">16:15 IST</span>
              </div>
              <div className="flex items-center justify-between px-4 py-3">
                <span className="font-display font-semibold text-[var(--rp-text-primary)]">
                  Weekly Sector Monograph
                </span>
                <span className="font-mono text-[var(--rp-text-muted)]">SUNDAY</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Button href="/newsletter" variant="outline" size="sm">
                Newsletter Hub →
              </Button>
              <Button href="/#sequence" variant="ghost" size="sm">
                Replay Scroll Sequence ↑
              </Button>
            </div>
          </div>

          <div className="min-w-0 lg:col-span-7">
            <BriefingPreferencesForm />
          </div>
        </Container>
      </section>
    </div>
  );
}
