import type { Metadata } from 'next';
import Link from 'next/link';
import { ArticleListGrid } from '@/components/cards/ArticleListGrid';
import { SearchFilterBar } from '@/components/search/SearchFilterBar';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardBody } from '@/components/ui/Card';
import { Container } from '@/components/ui/Container';
import { Pagination } from '@/components/ui/Pagination';
import { SampleContentBanner } from '@/components/ui/SampleContentBanner';
import { getVerticalBySlug, INTELLIGENCE_VERTICALS } from '@/config/verticals';
import { getPaginatedArticles } from '@/lib/data/queries';
import { cn } from '@/lib/utils/cn';
import type { VerticalSlug } from '@/types/domain';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Latest News',
  description:
    'Latest Indian business, market, technology, policy, launch, open-source, and research briefings from REDIC PULSE.',
};

export default async function LatestNewsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string; page?: string }>;
}) {
  const sp = await searchParams;
  const query = sp.q?.trim() ?? '';
  const validCategory = sp.category ? getVerticalBySlug(sp.category)?.slug : undefined;
  const page = Math.max(1, Number(sp.page) || 1);

  const result = await getPaginatedArticles({
    query: query || undefined,
    categorySlug: validCategory,
    page,
    pageSize: 6,
  });

  return (
    <Container className="space-y-8 py-12 sm:py-16">
      <div className="space-y-3 border-b border-[var(--rp-border-subtle)] pb-8">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="electric">NEWSROOM WIRE</Badge>
          <Badge variant={result.dataOrigin === 'supabase' ? 'positive' : 'warning'}>
            {result.dataOrigin === 'supabase' ? 'LIVE DATABASE' : 'SAMPLE CONTENT'}
          </Badge>
        </div>
        <h1 className="font-editorial text-3xl font-semibold tracking-tight text-[var(--rp-text-primary)] sm:text-5xl">
          Latest News &amp; Intelligence
        </h1>
        <p className="max-w-3xl text-base text-[var(--rp-text-secondary)]">
          Filter real-time or development-sample dispatches by intelligence vertical, search by
          keyword, and navigate paginated archives.
        </p>
      </div>

      <SampleContentBanner dataOrigin={result.dataOrigin} />

      <SearchFilterBar
        actionPath="/news"
        initialQuery={query}
        initialCategory={validCategory ?? 'all'}
      />

      {/* Category Filter Pills */}
      <nav aria-label="Filter news by category" className="flex flex-wrap gap-2">
        <Link
          href={query ? `/news?q=${encodeURIComponent(query)}` : '/news'}
          className={cn(
            'rounded-md border px-3 py-1.5 font-mono text-xs transition-colors',
            !validCategory
              ? 'border-[var(--rp-accent)] bg-[var(--rp-accent)] text-white'
              : 'border-[var(--rp-border-subtle)] bg-[var(--rp-bg-surface)] text-[var(--rp-text-secondary)] hover:border-[var(--rp-accent)]'
          )}
        >
          All Categories
        </Link>
        {INTELLIGENCE_VERTICALS.map((v) => {
          const params = new URLSearchParams();
          if (query) params.set('q', query);
          params.set('category', v.slug);
          const active = validCategory === (v.slug as VerticalSlug);
          return (
            <Link
              key={v.slug}
              href={`/news?${params.toString()}`}
              className={cn(
                'rounded-md border px-3 py-1.5 font-mono text-xs transition-colors',
                active
                  ? 'border-[var(--rp-accent)] bg-[var(--rp-accent)] text-white'
                  : 'border-[var(--rp-border-subtle)] bg-[var(--rp-bg-surface)] text-[var(--rp-text-secondary)] hover:border-[var(--rp-accent)]'
              )}
            >
              {v.shortLabel}
            </Link>
          );
        })}
      </nav>

      {result.items.length === 0 ? (
        <Card>
          <CardBody className="flex flex-col items-start gap-3 py-10">
            <p className="font-editorial text-xl font-medium text-[var(--rp-text-primary)]">
              No articles matched your active filter criteria.
            </p>
            <Button href="/news" variant="secondary" size="sm">
              Clear All Filters
            </Button>
          </CardBody>
        </Card>
      ) : (
        <ArticleListGrid articles={result.items} />
      )}

      <Pagination
        basePath="/news"
        page={result.page}
        totalPages={result.totalPages}
        totalCount={result.totalCount}
        searchParams={{ q: query || undefined, category: validCategory }}
      />
    </Container>
  );
}
