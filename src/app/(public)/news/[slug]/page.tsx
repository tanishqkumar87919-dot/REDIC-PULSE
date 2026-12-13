import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArticleListGrid } from '@/components/cards/ArticleListGrid';
import { ArticleRichContent } from '@/components/cms/ArticleRichContent';
import { ShareArticleBar } from '@/components/cms/ShareArticleBar';
import { JsonLdScript } from '@/components/seo/JsonLdScript';
import { FollowCategoryButton } from '@/components/user/FollowCategoryButton';
import { ReadingHistoryBeacon } from '@/components/user/ReadingHistoryBeacon';
import { SaveBookmarkButton } from '@/components/user/SaveBookmarkButton';
import { formatShortDate } from '@/lib/utils/date';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { Container } from '@/components/ui/Container';
import { SampleContentBanner } from '@/components/ui/SampleContentBanner';
import { getViewerEngagementState } from '@/lib/auth/user-data';
import { getArticleBySlug } from '@/lib/data/queries';
import {
  buildBreadcrumbJsonLd,
  buildNewsArticleJsonLd,
  buildPublicPageMetadata,
} from '@/lib/seo/structured-data';

export const dynamic = 'force-dynamic';

const CATEGORY_TO_ROUTE: Record<string, string> = {
  'business-startups': '/business',
  'stock-markets': '/markets',
  'technology-ai': '/technology',
  'government-policies': '/government',
  'upcoming-launches': '/upcoming',
  'developer-ecosystem': '/developers',
  'future-markets': '/future',
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const { article } = await getArticleBySlug(slug);

  if (!article) {
    return { title: 'Article Not Found' };
  }

  return buildPublicPageMetadata({
    title: article.seoTitle || article.title,
    description: article.seoDescription || article.summary,
    path: `/news/${article.slug}`,
    type: 'article',
    publishedTime: article.publishedAt,
    authors: [article.authorName],
    imageUrl: article.coverImageUrl,
  });
}

export default async function NewsDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const { article, related, dataOrigin } = await getArticleBySlug(slug);

  if (!article) {
    notFound();
  }

  const categoryRoute = CATEGORY_TO_ROUTE[article.categorySlug] ?? '/news';
  const engagement = await getViewerEngagementState({
    articleId: article.id,
    categorySlug: article.categorySlug,
  });

  return (
    <Container className="space-y-12 py-12 sm:py-16">
      <JsonLdScript
        data={[
          buildNewsArticleJsonLd(article),
          buildBreadcrumbJsonLd([
            { name: 'Home', path: '/' },
            { name: 'Latest News', path: '/news' },
            { name: article.categoryName, path: categoryRoute },
            { name: article.title, path: `/news/${article.slug}` },
          ]),
        ]}
      />
      <ReadingHistoryBeacon
        targetType="article"
        targetId={article.id}
        enabled={engagement.signedIn && !article.isSample}
      />

      {/* Editorial Reading Column */}
      <div className="mx-auto max-w-[70ch] space-y-7">
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 font-mono text-[11px] tracking-[0.06em] uppercase">
          <Link href="/news" className="text-[var(--rp-accent-ink)] hover:underline">
            ← Latest News
          </Link>
          <span className="text-[var(--rp-text-muted)]">/</span>
          <Link
            href={categoryRoute}
            className="text-[var(--rp-text-muted)] hover:text-[var(--rp-text-primary)] hover:underline"
          >
            {article.categoryName}
          </Link>
        </nav>

        <SampleContentBanner dataOrigin={dataOrigin} />

        <header className="space-y-5 border-b border-[var(--rp-border-strong)] pb-7">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="electric">{article.categoryShortLabel}</Badge>
            {article.isBreaking ? <Badge variant="negative">BREAKING</Badge> : null}
            {article.isSample ? <Badge variant="warning">SAMPLE ARTICLE</Badge> : null}
          </div>

          <h1 className="font-editorial text-3xl leading-[1.08] font-medium tracking-[-0.02em] text-[var(--rp-text-primary)] sm:text-[2.85rem]">
            {article.title}
          </h1>

          {article.subtitle ? (
            <p className="font-editorial text-lg leading-[1.5] text-[var(--rp-text-secondary)] sm:text-xl">
              {article.subtitle}
            </p>
          ) : null}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--rp-border-subtle)] pt-4 font-mono text-xs text-[var(--rp-text-muted)]">
            <span>
              By <strong className="font-semibold text-[var(--rp-text-primary)]">{article.authorName}</strong> ·{' '}
              {article.authorTitle}
            </span>
            <span className="tabular-nums">
              {formatShortDate(article.publishedAt)} · {article.readTimeMinutes} min read
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <SaveBookmarkButton
                targetType="article"
                targetId={article.id}
                isSample={article.isSample}
                signedIn={engagement.signedIn}
                initialSaved={engagement.saved}
              />
              <FollowCategoryButton
                categorySlug={article.categorySlug}
                categoryLabel={article.categoryShortLabel}
                signedIn={engagement.signedIn}
                initialFollowing={engagement.followingCategory}
              />
            </div>
            <ShareArticleBar title={article.title} path={`/news/${article.slug}`} />
          </div>
        </header>

        {article.coverImageUrl ? (
          <figure className="overflow-hidden border border-[var(--rp-border-subtle)] bg-[var(--rp-bg-surface)]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={article.coverImageUrl}
              alt={article.coverImageAlt || article.title}
              decoding="async"
              fetchPriority="high"
              className="max-h-[520px] w-full object-cover"
            />
            {article.coverImageCaption ? (
              <figcaption className="border-t border-[var(--rp-border-subtle)] bg-[var(--rp-bg-canvas)] px-4 py-2.5 font-mono text-xs text-[var(--rp-text-muted)]">
                {article.coverImageCaption}
              </figcaption>
            ) : null}
          </figure>
        ) : null}

        {/* Article Body */}
        <article className="pt-1">
          <ArticleRichContent markdown={article.contentMarkdown} />
        </article>

        {/* Tags */}
        {article.tags.length > 0 ? (
          <div className="flex flex-wrap items-center gap-2 border-t border-[var(--rp-border-subtle)] pt-6">
            <span className="font-mono text-[11px] tracking-[0.08em] text-[var(--rp-text-muted)] uppercase">
              Filed Under:
            </span>
            {article.tags.map((tag) => (
              <Link
                key={tag}
                href={`/search?q=${encodeURIComponent(tag)}`}
                className="rounded-[2px] border border-[var(--rp-border-subtle)] bg-[var(--rp-bg-surface)] px-2.5 py-1 font-mono text-[11px] text-[var(--rp-text-secondary)] transition-colors hover:border-[var(--rp-text-primary)] hover:text-[var(--rp-text-primary)]"
              >
                {tag}
              </Link>
            ))}
          </div>
        ) : null}

        {/* Primary Sources */}
        {article.sources.length > 0 ? (
          <Card className="border-t-2 border-t-[var(--rp-accent)]">
            <CardHeader className="py-3">
              <span className="font-display text-xs font-semibold tracking-[0.06em] text-[var(--rp-text-primary)] uppercase">
                Primary Sources &amp; Official Citations
              </span>
            </CardHeader>
            <CardBody className="divide-y divide-[var(--rp-border-subtle)] p-0">
              {article.sources.map((src) => (
                <div
                  key={src.url}
                  className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 text-xs"
                >
                  <div>
                    <span className="font-medium text-[var(--rp-text-primary)]">{src.name}</span>
                    {src.publishedLabel ? (
                      <span className="ml-2 font-mono text-[var(--rp-text-muted)]">
                        ({src.publishedLabel})
                      </span>
                    ) : null}
                  </div>
                  <a
                    href={src.url}
                    target="_blank"
                    rel="noreferrer"
                    className="font-mono text-[var(--rp-accent-ink)] hover:underline"
                  >
                    Official Source ↗
                  </a>
                </div>
              ))}
            </CardBody>
          </Card>
        ) : null}
      </div>

      {/* Related Intelligence */}
      {related.length > 0 ? (
        <section className="space-y-6 border-t border-[var(--rp-border-strong)] pt-10">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-2xl font-semibold tracking-[-0.02em] text-[var(--rp-text-primary)]">
              Further Reading in {article.categoryShortLabel}
            </h2>
            <Button href={categoryRoute} variant="outline" size="sm">
              View Desk →
            </Button>
          </div>
          <ArticleListGrid articles={related} />
        </section>
      ) : null}
    </Container>
  );
}
