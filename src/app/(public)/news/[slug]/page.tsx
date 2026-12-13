import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';
import { ArticleListGrid } from '@/components/cards/ArticleListGrid';
import { formatShortDate } from '@/lib/utils/date';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { Container } from '@/components/ui/Container';
import { SampleContentBanner } from '@/components/ui/SampleContentBanner';
import { getArticleBySlug } from '@/lib/data/queries';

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

  return {
    title: article.title,
    description: article.summary,
  };
}

function renderInlineBold(text: string) {
  const parts = text.split(/(\*\*.*?\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={idx} className="font-semibold text-[var(--rp-text-primary)]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return part;
  });
}

function renderMarkdownBlocks(markdown: string) {
  const lines = markdown.split('\n');
  const nodes: ReactNode[] = [];
  let listBuffer: string[] = [];
  let paragraphBuffer: string[] = [];

  const flushParagraph = () => {
    if (paragraphBuffer.length === 0) return;
    const text = paragraphBuffer.join(' ').trim();
    if (text) {
      nodes.push(
        <p key={`p-${nodes.length}`} className="text-base leading-relaxed text-[var(--rp-text-secondary)]">
          {renderInlineBold(text)}
        </p>
      );
    }
    paragraphBuffer = [];
  };

  const flushList = () => {
    if (listBuffer.length === 0) return;
    nodes.push(
      <ul
        key={`ul-${nodes.length}`}
        className="space-y-2.5 border-l-2 border-[var(--rp-accent)] pl-4"
      >
        {listBuffer.map((item, i) => (
          <li key={i} className="text-base leading-relaxed text-[var(--rp-text-secondary)]">
            {renderInlineBold(item)}
          </li>
        ))}
      </ul>
    );
    listBuffer = [];
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      flushParagraph();
      flushList();
      continue;
    }
    if (line.startsWith('### ')) {
      flushParagraph();
      flushList();
      nodes.push(
        <h2
          key={`h2-${nodes.length}`}
          className="pt-4 font-editorial text-2xl font-semibold text-[var(--rp-text-primary)]"
        >
          {line.replace(/^###\s+/, '')}
        </h2>
      );
      continue;
    }
    if (line.startsWith('- ')) {
      flushParagraph();
      listBuffer.push(line.slice(2));
      continue;
    }
    flushList();
    paragraphBuffer.push(line);
  }

  flushParagraph();
  flushList();
  return nodes;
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

  return (
    <Container className="space-y-12 py-12 sm:py-16">
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <Link href="/news" className="font-mono text-[var(--rp-accent-ink)] hover:underline">
            ← Latest News
          </Link>
          <span className="text-[var(--rp-text-muted)]">/</span>
          <Link
            href={categoryRoute}
            className="font-mono text-[var(--rp-text-secondary)] hover:underline"
          >
            {article.categoryName}
          </Link>
        </div>

        <SampleContentBanner dataOrigin={dataOrigin} />

        <header className="space-y-4 border-b border-[var(--rp-border-subtle)] pb-8">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="electric">{article.categoryShortLabel}</Badge>
            {article.isBreaking ? <Badge variant="negative">BREAKING</Badge> : null}
            {article.isSample ? <Badge variant="warning">SAMPLE ARTICLE</Badge> : null}
          </div>

          <h1 className="font-editorial text-3xl leading-tight font-semibold tracking-tight text-[var(--rp-text-primary)] sm:text-5xl">
            {article.title}
          </h1>

          {article.subtitle ? (
            <p className="text-lg leading-relaxed text-[var(--rp-text-secondary)]">
              {article.subtitle}
            </p>
          ) : null}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 font-mono text-xs text-[var(--rp-text-muted)]">
            <span>
              By <strong className="text-[var(--rp-text-primary)]">{article.authorName}</strong> ·{' '}
              {article.authorTitle}
            </span>
            <span>
              {formatShortDate(article.publishedAt)} · {article.readTimeMinutes} min read
            </span>
          </div>
        </header>

        {/* Article Body */}
        <article className="space-y-5">{renderMarkdownBlocks(article.contentMarkdown)}</article>

        {/* Tags */}
        {article.tags.length > 0 ? (
          <div className="flex flex-wrap items-center gap-2 border-t border-[var(--rp-border-subtle)] pt-6">
            <span className="font-mono text-xs text-[var(--rp-text-muted)] uppercase">Tags:</span>
            {article.tags.map((tag) => (
              <Link
                key={tag}
                href={`/search?q=${encodeURIComponent(tag)}`}
                className="rounded border border-[var(--rp-border-subtle)] bg-[var(--rp-bg-surface)] px-2.5 py-1 font-mono text-xs text-[var(--rp-text-secondary)] hover:border-[var(--rp-accent)]"
              >
                {tag}
              </Link>
            ))}
          </div>
        ) : null}

        {/* Primary Sources */}
        {article.sources.length > 0 ? (
          <Card>
            <CardHeader>
              <span className="font-mono text-xs text-[var(--rp-text-muted)] uppercase">
                Primary Sources &amp; References (`public.article_sources`)
              </span>
            </CardHeader>
            <CardBody className="space-y-2">
              {article.sources.map((src) => (
                <div
                  key={src.url}
                  className="flex flex-wrap items-center justify-between gap-2 rounded border border-[var(--rp-border-subtle)] bg-[var(--rp-bg-canvas)] px-3 py-2 text-xs"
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
                    Visit Source ↗
                  </a>
                </div>
              ))}
            </CardBody>
          </Card>
        ) : null}
      </div>

      {/* Related Intelligence */}
      {related.length > 0 ? (
        <section className="space-y-6 border-t border-[var(--rp-border-subtle)] pt-10">
          <div className="flex items-center justify-between">
            <h2 className="font-editorial text-2xl font-semibold text-[var(--rp-text-primary)]">
              Related Intelligence
            </h2>
            <Button href={categoryRoute} variant="outline" size="sm">
              More in {article.categoryShortLabel} →
            </Button>
          </div>
          <ArticleListGrid articles={related} />
        </section>
      ) : null}
    </Container>
  );
}
