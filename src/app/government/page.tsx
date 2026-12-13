import type { Metadata } from 'next';
import { VerticalDeskPage } from '@/components/sections/VerticalDeskPage';
import { Badge } from '@/components/ui/Badge';
import { Card, CardBody, CardFooter, CardHeader } from '@/components/ui/Card';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { getVerticalBySlug } from '@/config/verticals';
import { getGovernmentSchemes, getPaginatedArticles } from '@/lib/data/queries';

export const dynamic = 'force-dynamic';

const vertical = getVerticalBySlug('government-policies')!;

export const metadata: Metadata = {
  title: 'Government & Policies',
  description: vertical.summary,
};

export default async function GovernmentPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string }>;
}) {
  const sp = await searchParams;
  const query = sp.q?.trim() ?? '';
  const page = Math.max(1, Number(sp.page) || 1);

  const [schemesData, articles] = await Promise.all([
    getGovernmentSchemes(),
    getPaginatedArticles({
      categorySlug: 'government-policies',
      query: query || undefined,
      page,
      pageSize: 6,
    }),
  ]);

  const topModule = (
    <section id="schemes" className="space-y-5">
      <SectionHeading
        eyebrow="POLICY DIRECTORY // public.government_schemes"
        title="Union & State Schemes Registry"
        description="Structured eligibility, capital outlay, and ministry references."
      />
      <div className="grid gap-5 md:grid-cols-3">
        {schemesData.items.map((scheme) => (
          <Card key={scheme.id}>
            <CardHeader className="flex items-center justify-between gap-2">
              <span className="font-mono text-[11px] text-[var(--rp-text-muted)]">
                {scheme.jurisdiction}
              </span>
              <Badge variant="warning">{scheme.isSample ? 'SAMPLE' : 'ACTIVE'}</Badge>
            </CardHeader>
            <CardBody className="space-y-3">
              <h3 className="font-editorial text-lg font-semibold text-[var(--rp-text-primary)]">
                {scheme.title}
              </h3>
              <p className="font-mono text-xs text-[var(--rp-accent-ink)]">{scheme.ministry}</p>
              <p className="text-sm text-[var(--rp-text-secondary)]">{scheme.benefitsSummary}</p>
              <p className="text-xs text-[var(--rp-text-muted)]">
                <strong>Eligibility:</strong> {scheme.eligibilitySummary}
              </p>
            </CardBody>
            <CardFooter className="flex items-center justify-between font-mono text-xs">
              <span className="text-[var(--rp-text-muted)]">
                Outlay: ₹{scheme.outlayCrores.toLocaleString('en-IN')} Cr
              </span>
              <a
                href={scheme.officialUrl}
                target="_blank"
                rel="noreferrer"
                className="text-[var(--rp-accent-ink)] hover:underline"
              >
                Portal ↗
              </a>
            </CardFooter>
          </Card>
        ))}
      </div>
    </section>
  );

  return (
    <VerticalDeskPage
      vertical={vertical}
      basePath="/government"
      articles={articles}
      query={query}
      topModule={topModule}
    />
  );
}
