'use client';

import { useEffect, useState } from 'react';
import { ArticleCard } from '@/components/cards/ArticleCard';
import { NewsCard } from '@/components/cards/NewsCard';
import { findBeatBySlug } from '@/config/module-beats';
import { formatShortDate } from '@/lib/utils/date';
import type { ArticleItem } from '@/types/content';

const STORAGE_KEY = 'redic-pulse-bookmarks';

export function ArticleListGrid({
  articles,
  layout = 'news',
  columnsClass = 'grid gap-5 sm:grid-cols-2 lg:grid-cols-3',
}: {
  articles: readonly ArticleItem[];
  layout?: 'news' | 'featured';
  columnsClass?: string;
}) {
  const [savedSlugs, setSavedSlugs] = useState<string[]>([]);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          setSavedSlugs(parsed.filter((item): item is string => typeof item === 'string'));
        }
      }
    } catch {
      // Ignore malformed storage
    }
  }, []);

  const toggleBookmark = (slug: string) => {
    setSavedSlugs((prev) => {
      const next = prev.includes(slug) ? prev.filter((item) => item !== slug) : [...prev, slug];
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage quota issues
      }
      return next;
    });
  };

  return (
    <div className={columnsClass}>
      {articles.map((article, idx) => {
        if (layout === 'featured') {
          return (
            <ArticleCard
              key={article.id}
              id={article.slug}
              verticalLabel={article.categoryShortLabel}
              deskLabel={article.isSample ? 'SAMPLE FEATURED BRIEF' : 'FEATURED ANALYSIS'}
              title={article.title}
              excerpt={article.summary}
              byline={`${article.authorName} · ${article.authorTitle}`}
              readTimeLabel={`${article.readTimeMinutes} MIN READ`}
              coverImageUrl={article.coverImageUrl}
              coverImageAlt={article.coverImageAlt}
              takeaways={article.tags.slice(0, 2).map((tag) => `Topic Focus: ${tag}`)}
              href={`/news/${article.slug}`}
              featured={idx === 0 && articles.length >= 2}
              bookmarked={savedSlugs.includes(article.slug)}
              onToggleBookmark={toggleBookmark}
            />
          );
        }

        const beatLabel =
          article.moduleMeta?.highlightLabel ||
          findBeatBySlug(article.categorySlug, article.moduleBeat)?.shortLabel;

        return (
          <NewsCard
            key={article.id}
            id={article.slug}
            verticalLabel={article.categoryShortLabel}
            statusLabel={
              article.isBreaking
                ? 'BREAKING'
                : beatLabel
                  ? beatLabel.toUpperCase()
                  : article.isSample
                    ? 'SAMPLE'
                    : undefined
            }
            title={article.title}
            summary={article.summary}
            sourceLabel={article.authorName}
            publishedLabel={formatShortDate(article.publishedAt)}
            coverImageUrl={article.coverImageUrl}
            coverImageAlt={article.coverImageAlt}
            href={`/news/${article.slug}`}
            bookmarked={savedSlugs.includes(article.slug)}
            onToggleBookmark={toggleBookmark}
          />
        );
      })}
    </div>
  );
}
