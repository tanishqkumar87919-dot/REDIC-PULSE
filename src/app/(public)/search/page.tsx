import type { Metadata } from 'next';
import Link from 'next/link';
import { SearchFilterBar } from '@/components/search/SearchFilterBar';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardBody, CardFooter, CardHeader } from '@/components/ui/Card';
import { Container } from '@/components/ui/Container';
import { Pagination } from '@/components/ui/Pagination';
import { SampleContentBanner } from '@/components/ui/SampleContentBanner';
import { getVerticalBySlug } from '@/config/verticals';
import { searchPlatform } from '@/lib/data/queries';
import { buildPublicPageMetadata } from '@/lib/seo/structured-data';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = buildPublicPageMetadata({
  title: 'Search Intelligence',
  description:
    'Search across REDIC PULSE news articles, IPO filings, government schemes, upcoming launches, open-source projects, and industry research.',
  path: '/search',
});

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string; page?: string }>;
}) {
  const sp = await searchParams;
  const query = sp.q?.trim() ?? '';
  const validCategory = sp.category ? getVerticalBySlug(sp.category)?.slug : undefined;
  const page = Math.max(1, Number(sp.page) || 1);

  const results = await searchPlatform({
    query,
    categorySlug: validCategory,
    page,
    pageSize: 8,
  });

  return (
    <Container className="space-y-8 py-12 sm:py-16">
      <div className="space-y-3 border-b border-[var(--rp-border-subtle)] pb-8">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="electric">GLOBAL SEARCH</Badge>
          <Badge variant={results.dataOrigin === 'supabase' ? 'positive' : 'warning'}>
            {results.dataOrigin === 'supabase' ? 'LIVE DATABASE' : 'SAMPLE CONTENT'}
          </Badge>
        </div>
        <h1 className="font-display text-3xl font-bold tracking-[-0.025em] text-[var(--rp-text-primary)] sm:text-[2.75rem]">
          Search Intelligence Archive
        </h1>
        <p className="text-sm text-[var(--rp-text-secondary)] sm:text-base">
          {query
            ? `Showing ${results.totalCount} matched intelligence records for “${query}”.`
            : `Browse ${results.totalCount} indexed records across articles, IPOs, schemes, launches, open-source repositories, and research reports.`}
        </p>
      </div>

      <SampleContentBanner dataOrigin={results.dataOrigin} />

      <SearchFilterBar
        actionPath="/search"
        initialQuery={query}
        initialCategory={validCategory ?? 'all'}
      />

      {results.items.length === 0 ? (
        <Card>
          <CardBody className="flex flex-col items-start gap-3 py-10">
            <p className="font-editorial text-xl font-medium text-[var(--rp-text-primary)]">
              No records matched &ldquo;{query}&rdquo;.
            </p>
            <p className="text-sm text-[var(--rp-text-secondary)]">
              Try searching for terms like <code className="font-mono">AI</code>,{' '}
              <code className="font-mono">RBI</code>, <code className="font-mono">PLI</code>,{' '}
              <code className="font-mono">ONDC</code>, or <code className="font-mono">IPO</code>.
            </p>
            <Button href="/search" variant="secondary" size="sm">
              View All Indexed Records
            </Button>
          </CardBody>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {results.items.map((hit) => (
            <Card key={`${hit.kind}-${hit.id}`}>
              <CardHeader className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Badge variant="electric">{hit.kind}</Badge>
                  <Badge variant="neutral">{hit.categoryLabel}</Badge>
                </div>
                <span className="font-mono text-[11px] text-[var(--rp-text-muted)]">
                  {hit.dateLabel}
                </span>
              </CardHeader>
              <CardBody className="space-y-2">
                <h2 className="font-editorial text-xl font-semibold text-[var(--rp-text-primary)]">
                  <Link href={hit.href} className="hover:text-[var(--rp-accent-ink)]">
                    {hit.title}
                  </Link>
                </h2>
                <p className="text-sm leading-relaxed text-[var(--rp-text-secondary)]">
                  {hit.summary}
                </p>
              </CardBody>
              <CardFooter className="flex items-center justify-between font-mono text-xs">
                <span className="text-[var(--rp-text-muted)]">
                  {hit.isSample ? 'SAMPLE RECORD' : 'LIVE RECORD'}
                </span>
                <Link href={hit.href} className="text-[var(--rp-accent-ink)] hover:underline">
                  Open Record →
                </Link>
              </CardFooter>
            </Card>
          ))}
        </div>
      )}

      <Pagination
        basePath="/search"
        page={results.page}
        totalPages={results.totalPages}
        totalCount={results.totalCount}
        searchParams={{ q: query || undefined, category: validCategory }}
      />
    </Container>
  );
}
