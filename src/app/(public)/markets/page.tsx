import type { Metadata } from 'next';
import { MarketCard } from '@/components/cards/MarketCard';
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

export const dynamic = 'force-dynamic';

const vertical = getVerticalBySlug('stock-markets')!;

export const metadata: Metadata = {
  title: 'Stock Market & IPOs',
  description: vertical.summary,
};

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

  const topModule = (
    <div className="space-y-12">
      <section className="space-y-5">
        <SectionHeading
          eyebrow="LIVE / SAMPLE TELEMETRY"
          title="Benchmark Indices, Yields & FX"
          description="Structured figures mapped from public.market_updates."
        />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {marketData.items.map((item) => (
            <MarketCard
              key={item.id}
              symbol={item.symbol}
              name={item.name}
              exchange={item.exchange}
              valueLabel={item.valueLabel}
              deltaLabel={item.deltaLabel}
              direction={item.direction}
              updatedLabel={item.sourceName}
              statusTag={item.isSample ? 'SAMPLE' : 'LIVE'}
            />
          ))}
        </div>
      </section>

      <section id="ipos" className="space-y-5">
        <SectionHeading
          eyebrow="PRIMARY MARKETS // public.ipo_information"
          title="IPO Tracker & Issue Pipeline"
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
                <span>Window: {ipo.openDate} → {ipo.closeDate}</span>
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
