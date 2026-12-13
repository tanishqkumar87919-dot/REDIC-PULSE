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
import { FollowCategoryButton } from '@/components/user/FollowCategoryButton';
import { getVerticalBySlug, INTELLIGENCE_VERTICALS } from '@/config/verticals';
import { getViewerEngagementState } from '@/lib/auth/user-data';
import { getPaginatedArticles } from '@/lib/data/queries';
import { buildPublicPageMetadata } from '@/lib/seo/structured-data';
import { cn } from '@/lib/utils/cn';
import type { VerticalSlug } from '@/types/domain';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = buildPublicPageMetadata({
  title: 'Latest News',
  description:
    'Latest Indian business, market, technology, policy, launch, open-source, and research briefings from REDIC PULSE.',
  path: '/news',
});

export default async function LatestNewsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string; page?: string; feed?: string }>;
}) {
  const sp = await searchParams;
  const query = sp.q?.trim() ?? '';
  const validCategory = sp.category ? getVerticalBySlug(sp.category)?.slug : undefined;
  const validVertical = validCategory ? getVerticalBySlug(validCategory) : undefined;
  const isPersonalizedMode = sp.feed === 'following';
  const page = Math.max(1, Number(sp.page) || 1);

  const [engagement, baseResult] = await Promise.all([
    getViewerEngagementState({ categorySlug: validCategory }),
    getPaginatedArticles({
      query: query || undefined,
      categorySlug: isPersonalizedMode ? undefined : validCategory,
      page: isPersonalizedMode ? 1 : page,
      pageSize: isPersonalizedMode ? 30 : 6,
    }),
  ]);

  const followedSet = new Set(engagement.followedCategorySlugs);
  const items =
    isPersonalizedMode && engagement.signedIn && followedSet.size > 0
      ? baseResult.items.filter((item) => followedSet.has(item.categorySlug))
      : baseResult.items;

  return (
    <Container className="space-y-8 py-12 sm:py-16">
      <div className="space-y-3 border-b-2 border-[var(--rp-border-box)] pb-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="electric">NEWSROOM WIRE</Badge>
            <Badge variant={baseResult.dataOrigin === 'supabase' ? 'positive' : 'warning'}>
              {baseResult.dataOrigin === 'supabase' ? 'LIVE DATABASE' : 'SAMPLE CONTENT'}
            </Badge>
            {isPersonalizedMode ? <Badge variant="positive">MY FOLLOWED FEED</Badge> : null}
          </div>

          {validVertical ? (
            <FollowCategoryButton
              categorySlug={validVertical.slug}
              categoryLabel={validVertical.shortLabel}
              signedIn={engagement.signedIn}
              initialFollowing={engagement.followingCategory}
            />
          ) : null}
        </div>
        <h1 className="font-display text-3xl font-bold tracking-[-0.025em] text-[var(--rp-text-primary)] sm:text-[2.75rem]">
          {isPersonalizedMode ? 'Your Personalized News Feed' : 'Latest News & Intelligence'}
        </h1>
        <p className="max-w-3xl text-base text-[var(--rp-text-secondary)]">
          Filter live or development-sample dispatches by intelligence vertical, follow your
          priority categories, search by keyword, and browse paginated archives.
        </p>
      </div>

      <SampleContentBanner dataOrigin={baseResult.dataOrigin} />

      <SearchFilterBar
        actionPath="/news"
        initialQuery={query}
        initialCategory={validCategory ?? 'all'}
      />

      {/* Category Filter Tabs + Personalized Feed Toggle */}
      <nav aria-label="Filter news by category" className="flex flex-wrap gap-2">
        <Link
          href={query ? `/news?q=${encodeURIComponent(query)}` : '/news'}
          className={cn(
            'rounded-[2px] border-2 px-3 py-1.5 font-mono text-xs font-semibold transition-colors',
            !validCategory && !isPersonalizedMode
              ? 'border-[#111111] bg-[var(--rp-btn-primary-bg)] text-[var(--rp-btn-primary-text)] shadow-[2px_2px_0_0_var(--rp-box-shadow)]'
              : 'border-[var(--rp-border-box)] bg-[var(--rp-bg-surface)] text-[var(--rp-text-secondary)] hover:border-[#F5C518]'
          )}
        >
          All Categories
        </Link>
        <Link
          href="/news?feed=following"
          className={cn(
            'rounded-[2px] border-2 px-3 py-1.5 font-mono text-xs font-semibold transition-colors',
            isPersonalizedMode
              ? 'border-[#111111] bg-[var(--rp-btn-primary-bg)] text-[var(--rp-btn-primary-text)] shadow-[2px_2px_0_0_var(--rp-box-shadow)]'
              : 'border-[var(--rp-border-box)] bg-[var(--rp-bg-surface)] text-[var(--rp-text-secondary)] hover:border-[#F5C518]'
          )}
        >
          My Followed Feed
        </Link>
        {INTELLIGENCE_VERTICALS.map((v) => {
          const params = new URLSearchParams();
          if (query) params.set('q', query);
          params.set('category', v.slug);
          const active = !isPersonalizedMode && validCategory === (v.slug as VerticalSlug);
          return (
            <Link
              key={v.slug}
              href={`/news?${params.toString()}`}
              className={cn(
                'rounded-[2px] border-2 px-3 py-1.5 font-mono text-xs font-semibold transition-colors',
                active
                  ? 'border-[#111111] bg-[var(--rp-btn-primary-bg)] text-[var(--rp-btn-primary-text)] shadow-[2px_2px_0_0_var(--rp-box-shadow)]'
                  : 'border-[var(--rp-border-box)] bg-[var(--rp-bg-surface)] text-[var(--rp-text-secondary)] hover:border-[#F5C518]'
              )}
            >
              {v.shortLabel}
            </Link>
          );
        })}
      </nav>

      {isPersonalizedMode && !engagement.signedIn ? (
        <Card>
          <CardBody className="flex flex-wrap items-center justify-between gap-4 py-8">
            <div className="space-y-1">
              <p className="font-editorial text-xl font-semibold text-[var(--rp-text-primary)]">
                Sign in to unlock your followed category stream
              </p>
              <p className="text-sm text-[var(--rp-text-secondary)]">
                Follow priority sectors from your Member Profile and return here for a tailored feed.
              </p>
            </div>
            <Button href="/login?next=%2Fnews%3Ffeed%3Dfollowing" variant="primary" size="sm">
              Sign In to Personalize →
            </Button>
          </CardBody>
        </Card>
      ) : null}

      {isPersonalizedMode && engagement.signedIn && followedSet.size === 0 ? (
        <Card>
          <CardBody className="flex flex-wrap items-center justify-between gap-4 py-8">
            <div className="space-y-1">
              <p className="font-editorial text-xl font-semibold text-[var(--rp-text-primary)]">
                You haven&apos;t followed any verticals yet
              </p>
              <p className="text-sm text-[var(--rp-text-secondary)]">
                Select sectors inside your Profile preferences to tailor this stream. Showing top
                wire stories below in the meantime.
              </p>
            </div>
            <Button href="/profile" variant="primary" size="sm">
              Manage Followed Categories →
            </Button>
          </CardBody>
        </Card>
      ) : null}

      {items.length === 0 ? (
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
        <ArticleListGrid articles={items} />
      )}

      {!isPersonalizedMode ? (
        <Pagination
          basePath="/news"
          page={baseResult.page}
          totalPages={baseResult.totalPages}
          totalCount={baseResult.totalCount}
          searchParams={{ q: query || undefined, category: validCategory }}
        />
      ) : null}
    </Container>
  );
}
