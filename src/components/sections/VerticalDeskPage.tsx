import Link from 'next/link';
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
import { FollowCategoryButton } from '@/components/user/FollowCategoryButton';
import type { ModuleBeatDefinition } from '@/config/module-beats';
import { getViewerEngagementState } from '@/lib/auth/user-data';
import { cn } from '@/lib/utils/cn';
import type { ArticleItem, PaginatedResult } from '@/types/content';
import type { IntelligenceVertical } from '@/types/domain';

export interface VerticalDeskPageProps {
  vertical: IntelligenceVertical;
  basePath: string;
  articles: PaginatedResult<ArticleItem>;
  query?: string;
  beat?: string;
  beats?: readonly ModuleBeatDefinition[];
  topModule?: ReactNode;
}

function buildBeatHref(basePath: string, beatSlug?: string, query?: string): string {
  const sp = new URLSearchParams();
  if (beatSlug) sp.set('beat', beatSlug);
  if (query) sp.set('q', query);
  const qs = sp.toString();
  return qs ? `${basePath}?${qs}` : basePath;
}

export async function VerticalDeskPage({
  vertical,
  basePath,
  articles,
  query = '',
  beat = '',
  beats = [],
  topModule,
}: VerticalDeskPageProps) {
  const activeBeat = beats.find((b) => b.slug === beat);
  const engagement = await getViewerEngagementState({ categorySlug: vertical.slug });

  return (
    <Container className="space-y-12 py-12 sm:py-16">
      <div className="space-y-4 border-b border-[var(--rp-border-strong)] pb-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <Badge variant="electric">DESK {vertical.code}</Badge>
            <Badge variant="neutral">{vertical.shortLabel}</Badge>
            <Badge variant={articles.dataOrigin === 'supabase' ? 'positive' : 'warning'}>
              {articles.dataOrigin === 'supabase' ? 'LIVE DATABASE' : 'SAMPLE CONTENT'}
            </Badge>
          </div>
          <FollowCategoryButton
            categorySlug={vertical.slug}
            categoryLabel={vertical.shortLabel}
            signedIn={engagement.signedIn}
            initialFollowing={engagement.followingCategory}
          />
        </div>

        <h1 className="font-display text-3xl font-bold tracking-[-0.025em] text-[var(--rp-text-primary)] sm:text-[2.75rem]">
          {vertical.name}
        </h1>
        <p className="max-w-3xl text-base leading-relaxed text-[var(--rp-text-secondary)]">
          {vertical.summary}
        </p>

        <div className="flex flex-wrap gap-2 pt-1">
          {vertical.coverageFocus.map((focus) => (
            <span
              key={focus}
              className="rounded-[2px] border border-[var(--rp-border-subtle)] bg-[var(--rp-bg-surface)] px-2.5 py-1 font-mono text-[11px] text-[var(--rp-text-secondary)]"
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
          title={activeBeat ? `${activeBeat.label}` : `${vertical.name} Briefings`}
          description={activeBeat?.description}
        />

        {beats.length > 0 ? (
          <nav
            aria-label={`${vertical.name} sub-topic filter`}
            className="flex flex-wrap items-center gap-2"
          >
            <Link
              href={buildBeatHref(basePath, undefined, query)}
              className={cn(
                'rounded-[2px] border px-3 py-1.5 font-mono text-xs transition-colors',
                !beat
                  ? 'border-[var(--rp-btn-primary-bg)] bg-[var(--rp-btn-primary-bg)] text-[var(--rp-btn-primary-text)]'
                  : 'border-[var(--rp-border-subtle)] bg-[var(--rp-bg-surface)] text-[var(--rp-text-secondary)] hover:border-[var(--rp-text-primary)]'
              )}
            >
              All Coverage
            </Link>
            {beats.map((item) => {
              const selected = beat === item.slug;
              return (
                <Link
                  key={item.slug}
                  href={buildBeatHref(basePath, item.slug, query)}
                  className={cn(
                    'rounded-[2px] border px-3 py-1.5 font-mono text-xs transition-colors',
                    selected
                      ? 'border-[var(--rp-btn-primary-bg)] bg-[var(--rp-btn-primary-bg)] text-[var(--rp-btn-primary-text)]'
                      : 'border-[var(--rp-border-subtle)] bg-[var(--rp-bg-surface)] text-[var(--rp-text-secondary)] hover:border-[var(--rp-text-primary)]'
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        ) : null}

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
                No dispatches matched {query ? `"${query}"` : activeBeat?.label ?? vertical.name}.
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
          searchParams={{
            q: query || undefined,
            beat: beat || undefined,
          }}
        />
      </section>
    </Container>
  );
}
