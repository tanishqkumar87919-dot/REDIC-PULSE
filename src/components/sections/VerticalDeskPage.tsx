import type { ReactNode } from 'react';
import { ArticleListGrid } from '@/components/cards/ArticleListGrid';
import { SearchFilterBar } from '@/components/search/SearchFilterBar';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardBody } from '@/components/ui/Card';
import { Container } from '@/components/ui/Container';
import { Pagination } from '@/components/ui/Pagination';
import { SampleContentBanner } from '@/components/ui/SampleContentBanner';
import { SectionHeading } from '@/components/ui/SectionHeading';
import type { ArticleItem, PaginatedResult } from '@/types/content';
import type { IntelligenceVertical } from '@/types/domain';

export interface VerticalDeskPageProps {
  vertical: IntelligenceVertical;
  basePath: string;
  articles: PaginatedResult<ArticleItem>;
  query?: string;
  topModule?: ReactNode;
}

export function VerticalDeskPage({
  vertical,
  basePath,
  articles,
  query = '',
  topModule,
}: VerticalDeskPageProps) {
  return (
    <Container className="space-y-12 py-12 sm:py-16">
      <div className="space-y-4 border-b border-[var(--rp-border-subtle)] pb-8">
        <div className="flex flex-wrap items-center gap-2.5">
          <Badge variant="electric">DESK {vertical.code}</Badge>
          <Badge variant="neutral">{vertical.shortLabel}</Badge>
          <Badge variant={articles.dataOrigin === 'supabase' ? 'positive' : 'warning'}>
            {articles.dataOrigin === 'supabase' ? 'LIVE DATABASE' : 'SAMPLE CONTENT'}
          </Badge>
        </div>

        <h1 className="font-editorial text-3xl font-semibold tracking-tight text-[var(--rp-text-primary)] sm:text-5xl">
          {vertical.name}
        </h1>
        <p className="max-w-3xl text-base leading-relaxed text-[var(--rp-text-secondary)]">
          {vertical.summary}
        </p>

        <div className="flex flex-wrap gap-2 pt-1">
          {vertical.coverageFocus.map((focus) => (
            <span
              key={focus}
              className="rounded border border-[var(--rp-border-subtle)] bg-[var(--rp-bg-surface)] px-2.5 py-1 font-mono text-[11px] text-[var(--rp-text-secondary)]"
            >
              {focus}
            </span>
          ))}
        </div>
      </div>

      <SampleContentBanner dataOrigin={articles.dataOrigin} />

      {topModule}

      <section className="space-y-6">
        <SectionHeading
          eyebrow={`DESK FEED // ${vertical.shortLabel.toUpperCase()}`}
          title={`${vertical.name} Briefings`}
        />

        <SearchFilterBar
          actionPath={basePath}
          initialQuery={query}
          showCategoryFilter={false}
          placeholder={`Filter ${vertical.shortLabel} articles by keyword…`}
        />

        {articles.items.length === 0 ? (
          <Card>
            <CardBody className="flex flex-col items-start gap-3 py-8">
              <p className="font-editorial text-lg font-medium text-[var(--rp-text-primary)]">
                No dispatches matched &ldquo;{query}&rdquo; in {vertical.name}.
              </p>
              <Button href={basePath} variant="secondary" size="sm">
                Reset Filter
              </Button>
            </CardBody>
          </Card>
        ) : (
          <ArticleListGrid articles={articles.items} />
        )}

        <Pagination
          basePath={basePath}
          page={articles.page}
          totalPages={articles.totalPages}
          totalCount={articles.totalCount}
          searchParams={{ q: query || undefined }}
        />
      </section>
    </Container>
  );
}
