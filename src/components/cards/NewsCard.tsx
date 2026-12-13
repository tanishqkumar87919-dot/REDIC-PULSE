'use client';

import Link from 'next/link';
import { Badge } from '@/components/ui/Badge';
import { Card, CardBody, CardFooter, CardHeader } from '@/components/ui/Card';
import { Skeleton, SkeletonText } from '@/components/ui/Skeleton';
import { cn } from '@/lib/utils/cn';

export interface NewsCardProps {
  id: string;
  verticalLabel: string;
  title: string;
  summary: string;
  sourceLabel: string;
  publishedLabel: string;
  coverImageUrl?: string;
  coverImageAlt?: string;
  href?: string;
  statusLabel?: string;
  bookmarked?: boolean;
  onToggleBookmark?: (id: string) => void;
  loading?: boolean;
  className?: string;
}

export function NewsCardSkeleton({ className }: { className?: string }) {
  return (
    <Card className={className}>
      <CardHeader className="flex items-center justify-between gap-2">
        <Skeleton className="h-3.5 w-24" />
        <Skeleton className="h-3 w-16" />
      </CardHeader>
      <CardBody className="space-y-3">
        <Skeleton className="h-5 w-full" />
        <Skeleton className="h-5 w-4/5" />
        <SkeletonText lines={2} />
      </CardBody>
      <CardFooter className="flex items-center justify-between">
        <Skeleton className="h-3 w-28" />
        <Skeleton className="h-6 w-16" />
      </CardFooter>
    </Card>
  );
}

export function NewsCard({
  id,
  verticalLabel,
  title,
  summary,
  sourceLabel,
  publishedLabel,
  coverImageUrl,
  coverImageAlt,
  href,
  statusLabel,
  bookmarked = false,
  onToggleBookmark,
  loading = false,
  className,
}: NewsCardProps) {
  if (loading) {
    return <NewsCardSkeleton className={className} />;
  }

  return (
    <Card className={cn('group min-w-0 border-t-2 border-t-[var(--rp-border-strong)] transition-colors hover:border-t-[var(--rp-accent)]', className)}>
      <CardHeader className="flex items-center justify-between gap-2 border-b-[var(--rp-border-subtle)] py-2.5">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <Badge variant="electric">{verticalLabel}</Badge>
          {statusLabel ? (
            <Badge variant="neutral">{statusLabel}</Badge>
          ) : null}
        </div>
        <time className="shrink-0 font-mono text-[11px] text-[var(--rp-text-muted)]">
          {publishedLabel}
        </time>
      </CardHeader>

      <CardBody className="min-w-0 space-y-3 py-4">
        {coverImageUrl ? (
          <div className="overflow-hidden border border-[var(--rp-border-subtle)] bg-[var(--rp-bg-subtle)]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={coverImageUrl}
              alt={coverImageAlt || title}
              loading="lazy"
              decoding="async"
              className="aspect-[16/9] w-full object-cover transition-transform duration-300 group-hover:scale-[1.015]"
            />
          </div>
        ) : null}
        <h3 className="font-editorial text-[1.18rem] leading-[1.24] font-medium tracking-[-0.01em] text-[var(--rp-text-primary)] group-hover:underline group-hover:decoration-[#F5C518] group-hover:decoration-2 group-hover:underline-offset-4">
          {href ? (
            <Link href={href} className="focus-visible:outline-none focus-visible:underline">
              {title}
            </Link>
          ) : (
            title
          )}
        </h3>
        <p className="text-[13.5px] leading-[1.55] text-[var(--rp-text-secondary)]">{summary}</p>
      </CardBody>

      <CardFooter className="flex items-center justify-between gap-2 py-2.5">
        <span className="min-w-0 truncate font-mono text-[11px] text-[var(--rp-text-muted)]">
          {sourceLabel}
        </span>
        <div className="flex shrink-0 items-center gap-2.5">
          {onToggleBookmark ? (
            <button
              type="button"
              onClick={() => onToggleBookmark(id)}
              aria-pressed={bookmarked}
              aria-label={bookmarked ? `Remove bookmark for ${title}` : `Bookmark ${title}`}
              className={cn(
                'inline-flex cursor-pointer items-center gap-1 rounded-[2px] border px-2 py-0.5 font-mono text-[10px] tracking-[0.06em] uppercase transition-colors',
                bookmarked
                  ? 'border-[var(--rp-accent-border)] bg-[var(--rp-accent-soft)] text-[var(--rp-badge-yellow-text)]'
                  : 'border-[var(--rp-border-subtle)] bg-transparent text-[var(--rp-text-muted)] hover:border-[var(--rp-text-primary)] hover:text-[var(--rp-text-primary)]'
              )}
            >
              <svg
                viewBox="0 0 16 16"
                className="h-3 w-3"
                fill={bookmarked ? 'currentColor' : 'none'}
                aria-hidden="true"
              >
                <path
                  d="M3.5 2.5h9v11L8 10.7 3.5 13.5v-11Z"
                  stroke="currentColor"
                  strokeWidth="1.4"
                  strokeLinejoin="round"
                />
              </svg>
              <span>{bookmarked ? 'Saved' : 'Save'}</span>
            </button>
          ) : null}

          {href ? (
            <Link
              href={href}
              className="font-mono text-[11px] font-semibold text-[var(--rp-text-primary)] underline decoration-[#F5C518] decoration-2 underline-offset-4 hover:text-[var(--rp-accent-ink)]"
            >
              Read →
            </Link>
          ) : null}
        </div>
      </CardFooter>
    </Card>
  );
}
