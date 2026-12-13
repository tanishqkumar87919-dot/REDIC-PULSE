import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArticleRichContent } from '@/components/cms/ArticleRichContent';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { requireAdminSession } from '@/lib/auth/admin-guard';
import { getAdminArticleById } from '@/lib/cms/service';
import { ARTICLE_STATUS_LABELS } from '@/lib/cms/validation';
import { formatShortDate } from '@/lib/utils/date';

export const dynamic = 'force-dynamic';

export default async function AdminArticlePreviewPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdminSession('news');
  const { id } = await params;
  const article = await getAdminArticleById(id);

  if (!article) {
    notFound();
  }

  const isPublicLive = article.status === 'published';

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      {/* Staff-only Preview Banner */}
      <div className="rounded-lg border border-[var(--rp-accent)]/40 bg-[var(--rp-accent-soft)] p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="electric">STAFF PREVIEW MODE</Badge>
              <Badge variant={isPublicLive ? 'positive' : 'warning'}>
                {ARTICLE_STATUS_LABELS[article.status]}
              </Badge>
              {article.status === 'scheduled' && article.scheduledAt ? (
                <span className="font-mono text-xs text-[var(--rp-text-primary)]">
                  Scheduled for {new Date(article.scheduledAt).toLocaleString('en-IN')}
                </span>
              ) : null}
            </div>
            <p className="text-xs text-[var(--rp-text-secondary)]">
              {isPublicLive
                ? `This article is currently live to public readers at /news/${article.slug}.`
                : 'Unpublished preview: Draft, Pending Review, Scheduled, and Archived articles remain strictly hidden from public visitors.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button href={`/admin/articles/${article.id}`} variant="primary" size="sm">
              ← Back to CMS Editor
            </Button>
            {isPublicLive ? (
              <Button href={`/news/${article.slug}`} variant="outline" size="sm">
                Open Live URL ↗
              </Button>
            ) : null}
          </div>
        </div>
      </div>

      {/* Rendered Editorial Article Preview */}
      <div className="rounded-lg border border-[var(--rp-border-subtle)] bg-[var(--rp-bg-surface)] p-6 sm:p-10">
        <header className="space-y-4 border-b border-[var(--rp-border-subtle)] pb-8">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="electric">{article.categoryShortLabel}</Badge>
            {article.isBreaking ? <Badge variant="negative">BREAKING</Badge> : null}
            {article.isFeatured ? <Badge variant="neutral">FEATURED</Badge> : null}
          </div>

          <h1 className="font-editorial text-3xl leading-tight font-semibold tracking-tight text-[var(--rp-text-primary)] sm:text-5xl">
            {article.title}
          </h1>

          {article.subtitle ? (
            <p className="text-lg leading-relaxed text-[var(--rp-text-secondary)]">
              {article.subtitle}
            </p>
          ) : null}

          <p className="rounded-md border border-[var(--rp-border-subtle)] bg-[var(--rp-bg-canvas)] px-4 py-3 text-sm text-[var(--rp-text-secondary)]">
            <strong className="font-mono text-[11px] text-[var(--rp-text-muted)] uppercase">
              Summary Deck:{' '}
            </strong>
            {article.summary}
          </p>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 font-mono text-xs text-[var(--rp-text-muted)]">
            <span>
              By <strong className="text-[var(--rp-text-primary)]">{article.authorName}</strong> ·{' '}
              {article.authorTitle}
            </span>
            <span>
              {formatShortDate(article.publishedAt ?? article.scheduledAt ?? article.updatedAt)} ·{' '}
              {article.readTimeMinutes} min read
            </span>
          </div>
        </header>

        {article.coverImageUrl ? (
          <figure className="my-8 overflow-hidden rounded-lg border border-[var(--rp-border-subtle)] bg-[var(--rp-bg-canvas)]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={article.coverImageUrl}
              alt={article.coverImageAlt || article.title}
              className="max-h-[460px] w-full object-cover"
            />
            {article.coverImageCaption ? (
              <figcaption className="border-t border-[var(--rp-border-subtle)] px-4 py-2.5 font-mono text-xs text-[var(--rp-text-muted)]">
                {article.coverImageCaption}
              </figcaption>
            ) : null}
          </figure>
        ) : null}

        <article className="py-6">
          <ArticleRichContent markdown={article.contentMarkdown} />
        </article>

        {article.tags.length > 0 ? (
          <div className="flex flex-wrap items-center gap-2 border-t border-[var(--rp-border-subtle)] pt-6">
            <span className="font-mono text-xs text-[var(--rp-text-muted)] uppercase">Tags:</span>
            {article.tags.map((tag) => (
              <Link
                key={tag}
                href={`/search?q=${encodeURIComponent(tag)}`}
                className="rounded border border-[var(--rp-border-subtle)] bg-[var(--rp-bg-canvas)] px-2.5 py-1 font-mono text-xs text-[var(--rp-text-secondary)]"
              >
                {tag}
              </Link>
            ))}
          </div>
        ) : null}

        {article.sources.length > 0 ? (
          <Card className="mt-8">
            <CardHeader>
              <span className="font-mono text-xs text-[var(--rp-text-muted)] uppercase">
                Primary Sources &amp; References
              </span>
            </CardHeader>
            <CardBody className="space-y-2">
              {article.sources.map((src) => (
                <div
                  key={src.sourceUrl}
                  className="flex flex-wrap items-center justify-between gap-2 rounded border border-[var(--rp-border-subtle)] bg-[var(--rp-bg-canvas)] px-3 py-2 text-xs"
                >
                  <div>
                    <span className="font-medium text-[var(--rp-text-primary)]">
                      {src.sourceName}
                    </span>
                    {src.publishedLabel ? (
                      <span className="ml-2 font-mono text-[var(--rp-text-muted)]">
                        ({src.publishedLabel})
                      </span>
                    ) : null}
                  </div>
                  <a
                    href={src.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-mono text-[var(--rp-accent-ink)] hover:underline"
                  >
                    Visit Source ↗
                  </a>
                </div>
              ))}
            </CardBody>
          </Card>
        ) : null}
      </div>
    </div>
  );
}
