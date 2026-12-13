import Link from 'next/link';
import type { Metadata } from 'next';
import { VerticalDeskPage } from '@/components/sections/VerticalDeskPage';
import { Badge } from '@/components/ui/Badge';
import { Card, CardBody, CardFooter, CardHeader } from '@/components/ui/Card';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { GOVERNMENT_SCHEME_CATEGORIES } from '@/config/module-beats';
import { getVerticalBySlug } from '@/config/verticals';
import { getGovernmentSchemes, getPaginatedArticles } from '@/lib/data/queries';
import { buildPublicPageMetadata } from '@/lib/seo/structured-data';
import { cn } from '@/lib/utils/cn';
import { formatShortDate } from '@/lib/utils/date';

export const dynamic = 'force-dynamic';

const vertical = getVerticalBySlug('government-policies')!;

export const metadata: Metadata = buildPublicPageMetadata({
  title: 'Government Schemes, Policies & Public Initiatives',
  description: vertical.summary,
  path: '/government',
});

export default async function GovernmentPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string; category?: string }>;
}) {
  const sp = await searchParams;
  const query = sp.q?.trim() ?? '';
  const selectedCategory = sp.category?.trim() ?? '';
  const page = Math.max(1, Number(sp.page) || 1);

  const [schemesData, articles] = await Promise.all([
    getGovernmentSchemes({ schemeCategory: selectedCategory || undefined }),
    getPaginatedArticles({
      categorySlug: 'government-policies',
      query: query || undefined,
      page,
      pageSize: 6,
    }),
  ]);

  const topModule = (
    <section id="schemes" className="space-y-6">
      <SectionHeading
        eyebrow="VERIFIED POLICY REGISTRY // public.government_schemes"
        title="Schemes, Policies, Employment, Infrastructure & Budget Updates"
        description="Structured eligibility, benefits, application procedure, issuing department, official portal, and publication date."
      />

      <nav
        aria-label="Government scheme and policy category filter"
        className="flex flex-wrap items-center gap-2"
      >
        <Link
          href={query ? `/government?q=${encodeURIComponent(query)}` : '/government'}
          className={cn(
            'rounded-[2px] border px-3 py-1.5 font-mono text-xs transition-colors',
            !selectedCategory
              ? 'border-[var(--rp-btn-primary-bg)] bg-[var(--rp-btn-primary-bg)] text-[var(--rp-btn-primary-text)]'
              : 'border-[var(--rp-border-subtle)] bg-[var(--rp-bg-surface)] text-[var(--rp-text-secondary)] hover:border-[var(--rp-text-primary)]'
          )}
        >
          All Categories
        </Link>
        {GOVERNMENT_SCHEME_CATEGORIES.map((cat) => {
          const active = selectedCategory === cat.slug;
          const href = query
            ? `/government?category=${encodeURIComponent(cat.slug)}&q=${encodeURIComponent(query)}`
            : `/government?category=${encodeURIComponent(cat.slug)}`;
          return (
            <Link
              key={cat.slug}
              href={href}
              className={cn(
                'rounded-[2px] border px-3 py-1.5 font-mono text-xs transition-colors',
                active
                  ? 'border-[var(--rp-btn-primary-bg)] bg-[var(--rp-btn-primary-bg)] text-[var(--rp-btn-primary-text)]'
                  : 'border-[var(--rp-border-subtle)] bg-[var(--rp-bg-surface)] text-[var(--rp-text-secondary)] hover:border-[var(--rp-text-primary)]'
              )}
            >
              {cat.label}
            </Link>
          );
        })}
      </nav>

      {schemesData.items.length === 0 ? (
        <Card>
          <CardBody className="py-8 text-sm text-[var(--rp-text-muted)]">
            No verified government entries matched this category yet.
          </CardBody>
        </Card>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {schemesData.items.map((scheme) => {
            const categoryLabel =
              GOVERNMENT_SCHEME_CATEGORIES.find((c) => c.slug === scheme.schemeCategory)
                ?.shortLabel ?? scheme.jurisdiction;

            return (
              <Card key={scheme.id}>
                <CardHeader className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge variant="electric">{categoryLabel}</Badge>
                    <span className="font-mono text-[11px] text-[var(--rp-text-muted)]">
                      {scheme.jurisdiction}
                    </span>
                  </div>
                  <Badge variant={scheme.isSample ? 'warning' : 'positive'}>
                    {scheme.isSample ? 'SAMPLE' : 'VERIFIED'}
                  </Badge>
                </CardHeader>

                <CardBody className="space-y-3 text-sm">
                  <h3 className="font-editorial text-lg font-semibold text-[var(--rp-text-primary)]">
                    {scheme.title}
                  </h3>
                  <p className="font-mono text-xs text-[var(--rp-accent-ink)]">
                    Department: {scheme.ministry}
                  </p>
                  <p className="text-[var(--rp-text-secondary)]">{scheme.description}</p>

                  <dl className="space-y-2 border-t border-[var(--rp-border-subtle)] pt-3 text-xs">
                    <div>
                      <dt className="font-mono text-[10px] text-[var(--rp-text-muted)] uppercase">
                        Eligibility
                      </dt>
                      <dd className="text-[var(--rp-text-secondary)]">
                        {scheme.eligibilitySummary}
                      </dd>
                    </div>
                    <div>
                      <dt className="font-mono text-[10px] text-[var(--rp-text-muted)] uppercase">
                        Benefits
                      </dt>
                      <dd className="text-[var(--rp-text-secondary)]">{scheme.benefitsSummary}</dd>
                    </div>
                    <div>
                      <dt className="font-mono text-[10px] text-[var(--rp-text-muted)] uppercase">
                        Application Procedure
                      </dt>
                      <dd className="text-[var(--rp-text-secondary)]">
                        {scheme.applicationProcedure}
                      </dd>
                    </div>
                  </dl>
                </CardBody>

                <CardFooter className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
                  <div className="flex flex-col gap-0.5 text-[11px] text-[var(--rp-text-muted)]">
                    {scheme.outlayCrores > 0 ? (
                      <span>Outlay: ₹{scheme.outlayCrores.toLocaleString('en-IN')} Cr</span>
                    ) : null}
                    <span>Published: {formatShortDate(scheme.publishedAt)}</span>
                  </div>
                  <a
                    href={scheme.officialUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[var(--rp-accent-ink)] hover:underline"
                  >
                    Official Source ↗
                  </a>
                </CardFooter>
              </Card>
            );
          })}
        </div>
      )}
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
