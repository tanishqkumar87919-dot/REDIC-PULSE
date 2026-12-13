import type { Metadata } from 'next';
import { VerticalDeskPage } from '@/components/sections/VerticalDeskPage';
import { Badge } from '@/components/ui/Badge';
import { Card, CardBody, CardFooter, CardHeader } from '@/components/ui/Card';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { getVerticalBySlug } from '@/config/verticals';
import { getIndustryResearch, getPaginatedArticles } from '@/lib/data/queries';

export const dynamic = 'force-dynamic';

const vertical = getVerticalBySlug('future-markets')!;

export const metadata: Metadata = {
  title: 'Future Markets',
  description: vertical.summary,
};

export default async function FutureMarketsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string }>;
}) {
  const sp = await searchParams;
  const query = sp.q?.trim() ?? '';
  const page = Math.max(1, Number(sp.page) || 1);

  const [researchData, articles] = await Promise.all([
    getIndustryResearch(),
    getPaginatedArticles({
      categorySlug: 'future-markets',
      query: query || undefined,
      page,
      pageSize: 6,
    }),
  ]);

  const topModule = (
    <section id="theses" className="space-y-5">
      <SectionHeading
        eyebrow="SECTOR THESES // public.industry_research"
        title="Long-Horizon Industry Studies"
        description="Multi-year market sizing, unit-cost trajectories, and supply-chain shifts."
      />
      <div className="grid gap-5 md:grid-cols-2">
        {researchData.items.map((study) => (
          <Card key={study.id}>
            <CardHeader className="flex items-center justify-between gap-2">
              <span className="font-mono text-[11px] text-[var(--rp-text-muted)]">
                {study.sector}
              </span>
              <Badge variant="positive">
                {study.projectedCagr}% CAGR · {study.horizonYears}Y Horizon
              </Badge>
            </CardHeader>
            <CardBody className="space-y-3">
              <h3 className="font-editorial text-xl font-semibold text-[var(--rp-text-primary)]">
                {study.title}
              </h3>
              <p className="text-sm text-[var(--rp-text-secondary)]">{study.summary}</p>
              <ul className="space-y-1.5 border-t border-[var(--rp-border-subtle)] pt-3 text-xs text-[var(--rp-text-secondary)]">
                {study.keyFindings.map((finding) => (
                  <li key={finding} className="flex items-start gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--rp-accent)]" />
                    <span>{finding}</span>
                  </li>
                ))}
              </ul>
            </CardBody>
            <CardFooter className="font-mono text-[11px] text-[var(--rp-text-muted)]">
              Methodology: {study.methodology}
            </CardFooter>
          </Card>
        ))}
      </div>
    </section>
  );

  return (
    <VerticalDeskPage
      vertical={vertical}
      basePath="/future"
      articles={articles}
      query={query}
      topModule={topModule}
    />
  );
}
