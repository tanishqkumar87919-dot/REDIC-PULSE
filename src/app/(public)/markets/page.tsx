import type { Metadata } from 'next';
import { MarketCard } from '@/components/cards/MarketCard';
import { ApiPredictionGraphsPanel } from '@/components/markets/ApiPredictionGraphsPanel';
import { LiveRatePredictionBoard } from '@/components/markets/LiveRatePredictionBoard';
import { VerticalDeskPage } from '@/components/sections/VerticalDeskPage';
import { Badge } from '@/components/ui/Badge';
import { Card, CardBody, CardFooter, CardHeader } from '@/components/ui/Card';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { getVerticalBySlug } from '@/config/verticals';
import {
  getIpoInformation,
  getMarketUpdates,
  getPaginatedArticles,
} from '@/lib/data/queries';
import { buildPublicPageMetadata } from '@/lib/seo/structured-data';

export const dynamic = 'force-dynamic';

const vertical = getVerticalBySlug('stock-markets')!;

export const metadata: Metadata = buildPublicPageMetadata({
  title: 'Stock Market, Commodities & IPOs',
  description: vertical.summary,
  path: '/markets',
});

function formatTelemetryTimestamp(value: string): string {
  const parsed = Date.parse(value);
  if (Number.isNaN(parsed)) return value;
  return new Date(parsed).toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

export default async function MarketsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string }>;
}) {
  const sp = await searchParams;
  const query = sp.q?.trim() ?? '';
  const page = Math.max(1, Number(sp.page) || 1);

  const [marketData, ipoData, articles] = await Promise.all([
    getMarketUpdates(),
    getIpoInformation(),
    getPaginatedArticles({
      categorySlug: 'stock-markets',
      query: query || undefined,
      page,
      pageSize: 6,
    }),
  ]);

  const verifiedCount = marketData.items.filter((m) => m.hasVerifiedValue).length;

  const topModule = (
    <div className="space-y-12">
      {/* Live Data Provenance & Timestamp Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[2px] border-2 border-[var(--rp-border-box)] border-l-[6px] border-l-[#F5C518] bg-[var(--rp-bg-surface)] px-4 py-3 text-xs shadow-[3px_3px_0_0_var(--rp-box-shadow)]">
        <div className="flex flex-wrap items-center gap-2.5">
          <Badge variant={verifiedCount > 0 ? 'electric' : 'warning'}>
            {verifiedCount > 0 ? `${verifiedCount}/6 LIVE FEEDS ACTIVE` : 'FEEDS UNAVAILABLE'}
          </Badge>
          <span className="text-[var(--rp-text-secondary)]">
            Provider:{' '}
            <strong className="text-[var(--rp-text-primary)]">
              {marketData.configuredProviderName ??
                'Yahoo Finance / ECB Public Telemetry (awaiting licensed key)'}
            </strong>{' '}
            · Observed closes &amp; statistical projections never invent prices.
          </span>
        </div>
        <span className="font-mono text-[11px] text-[var(--rp-text-muted)]">
          Checked: {formatTelemetryTimestamp(marketData.checkedAtIso)}
        </span>
      </div>

      {/* Live Rate Prediction Interactive Chart Terminal */}
      <section className="space-y-6">
        <LiveRatePredictionBoard
          initialSeriesList={marketData.liveSeries}
          defaultSymbol="USD/INR"
        />
        <ApiPredictionGraphsPanel initialPayload={marketData.externalPredictions} />
      </section>

      {/* Benchmarks, Bullion (Gold & Silver) & USD/INR — Bold Black & Charcoal Market Board */}
      <section className="space-y-5 rounded-[2px] border-2 border-[#3E3E3B] border-t-4 border-t-[#F5C518] bg-[#111111] p-5 text-white shadow-[4px_4px_0_0_#000000] sm:p-7">
        <div className="max-w-2xl space-y-1.5 border-b-2 border-[#2E2E2B] pb-4">
          <p className="font-mono text-[11px] font-medium tracking-[0.14em] text-[#FFD84D] uppercase">
            BENCHMARKS · BULLION · CURRENCY
          </p>
          <h2 className="font-display text-2xl leading-[1.18] font-bold tracking-[-0.02em] text-white sm:text-3xl">
            NIFTY 50, SENSEX, BANK NIFTY, Gold, Silver &amp; USD/INR
          </h2>
          <p className="text-sm leading-relaxed text-[#CFCBC0] sm:text-base">
            Session telemetry, +7D model targets, sparklines, and source timestamps.
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {marketData.items.map((item) => (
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
              recordedAtLabel={formatTelemetryTimestamp(item.recordedAt)}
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
      </section>

      {/* Daily Market Summaries */}
      <section id="summaries" className="space-y-5">
        <SectionHeading
          eyebrow="SESSION RECAP // public.market_updates"
          title="Daily Market Summaries"
          description="End-of-day breadth, institutional flow notes, commodity moves, and currency settlement summaries."
        />

        {marketData.dailySummaries.length === 0 ? (
          <Card>
            <CardBody className="flex flex-wrap items-center justify-between gap-3 py-6 text-sm text-[var(--rp-text-secondary)]">
              <span>
                No published daily market summary entries in Supabase yet. Admins can publish daily
                session recaps directly from <strong>Admin → Market Management</strong>.
              </span>
              <Badge variant="neutral">AWAITING SUMMARY</Badge>
            </CardBody>
          </Card>
        ) : (
          <div className="grid gap-5 md:grid-cols-2">
            {marketData.dailySummaries.map((recap) => (
              <Card key={recap.id}>
                <CardHeader className="flex items-center justify-between gap-2">
                  <Badge variant="electric">{recap.symbol}</Badge>
                  <span className="font-mono text-[11px] text-[var(--rp-text-muted)]">
                    {formatTelemetryTimestamp(recap.recordedAt)}
                  </span>
                </CardHeader>
                <CardBody className="space-y-2">
                  <h3 className="font-editorial text-lg font-semibold text-[var(--rp-text-primary)]">
                    {recap.name}
                  </h3>
                  <p className="text-sm leading-relaxed text-[var(--rp-text-secondary)]">
                    {recap.summary}
                  </p>
                </CardBody>
                <CardFooter className="flex items-center justify-between font-mono text-[11px] text-[var(--rp-text-muted)]">
                  <span>{recap.sourceName}</span>
                  <span>{recap.dataStatus.toUpperCase()}</span>
                </CardFooter>
              </Card>
            ))}
          </div>
        )}
      </section>

      {/* IPO Announcements */}
      <section id="ipos" className="space-y-5">
        <SectionHeading
          eyebrow="PRIMARY MARKETS // public.ipo_information"
          title="IPO Announcements & Issue Pipeline"
          description="DRHP/RHP pricing bands, lot sizes, issue sizes, and subscription multiples."
        />
        <div className="grid gap-5 md:grid-cols-3">
          {ipoData.items.map((ipo) => (
            <Card key={ipo.id}>
              <CardHeader className="flex items-center justify-between gap-2">
                <span className="font-mono text-[11px] text-[var(--rp-text-muted)]">
                  {ipo.exchange}
                </span>
                <Badge
                  variant={
                    ipo.ipoStatus === 'open'
                      ? 'positive'
                      : ipo.ipoStatus === 'listed'
                        ? 'electric'
                        : 'warning'
                  }
                >
                  {ipo.ipoStatus}
                </Badge>
              </CardHeader>
              <CardBody className="space-y-3">
                <h3 className="font-editorial text-lg font-semibold text-[var(--rp-text-primary)]">
                  {ipo.companyName}
                </h3>
                <p className="text-xs text-[var(--rp-text-muted)]">{ipo.sector}</p>
                <dl className="grid grid-cols-2 gap-3 border-t border-[var(--rp-border-subtle)] pt-3 font-mono text-xs">
                  <div>
                    <dt className="text-[var(--rp-text-muted)]">PRICE BAND</dt>
                    <dd className="text-[var(--rp-text-primary)]">{ipo.priceBandLabel}</dd>
                  </div>
                  <div>
                    <dt className="text-[var(--rp-text-muted)]">ISSUE SIZE</dt>
                    <dd className="text-[var(--rp-text-primary)]">₹{ipo.issueSizeCrores} Cr</dd>
                  </div>
                  <div>
                    <dt className="text-[var(--rp-text-muted)]">SUBSCRIPTION</dt>
                    <dd className="text-[var(--rp-text-primary)]">{ipo.subscriptionLabel}</dd>
                  </div>
                  <div>
                    <dt className="text-[var(--rp-text-muted)]">LOT SIZE</dt>
                    <dd className="text-[var(--rp-text-primary)]">{ipo.lotSize} shares</dd>
                  </div>
                </dl>
              </CardBody>
              <CardFooter className="flex items-center justify-between font-mono text-[11px] text-[var(--rp-text-muted)]">
                <span>
                  Window: {ipo.openDate} → {ipo.closeDate}
                </span>
                <span>{ipo.isSample ? 'SAMPLE' : 'LIVE'}</span>
              </CardFooter>
            </Card>
          ))}
        </div>
      </section>
    </div>
  );

  return (
    <VerticalDeskPage
      vertical={vertical}
      basePath="/markets"
      articles={articles}
      query={query}
      topModule={topModule}
    />
  );
}
