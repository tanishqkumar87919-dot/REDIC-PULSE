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
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-3.5 w-16" />
      </CardHeader>
      <CardBody className="space-y-3">
        <Skeleton className="h-5 w-full" />
        <Skeleton className="h-5 w-4/5" />
        <SkeletonText lines={2} />
      </CardBody>
      <CardFooter className="flex items-center justify-between">
        <Skeleton className="h-3.5 w-28" />
        <Skeleton className="h-7 w-16" />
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
    <Card className={cn('group', className)}>
      <CardHeader className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Badge variant="electric">{verticalLabel}</Badge>
          {statusLabel ? <Badge variant="neutral">{statusLabel}</Badge> : null}
        </div>
        <time className="font-mono text-[11px] text-[var(--rp-text-muted)]">{publishedLabel}</time>
      </CardHeader>

      <CardBody className="space-y-2.5">
        {coverImageUrl ? (
          <div className="overflow-hidden rounded-md border border-[var(--rp-border-subtle)] bg-[var(--rp-bg-canvas)]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={coverImageUrl}
              alt={coverImageAlt || title}
              loading="lazy"
              decoding="async"
              className="aspect-[16/9] w-full object-cover"
            />
          </div>
        ) : null}
        <h3 className="font-editorial text-lg leading-snug font-semibold text-[var(--rp-text-primary)] group-hover:text-[var(--rp-accent-ink)]">
          {href ? (
            <Link href={href} className="focus-visible:outline-none focus-visible:underline">
              {title}
            </Link>
          ) : (
            title
          )}
        </h3>
        <p className="text-sm leading-relaxed text-[var(--rp-text-secondary)]">{summary}</p>
      </CardBody>

      <CardFooter className="flex items-center justify-between gap-2">
        <span className="font-mono text-[11px] text-[var(--rp-text-muted)]">{sourceLabel}</span>
        <div className="flex items-center gap-2">
          {onToggleBookmark ? (
            <button
              type="button"
              onClick={() => onToggleBookmark(id)}
              aria-pressed={bookmarked}
              aria-label={bookmarked ? `Remove bookmark for ${title}` : `Bookmark ${title}`}
              className={cn(
                'inline-flex cursor-pointer items-center gap-1 rounded border px-2 py-1 font-mono text-[11px] transition-colors',
                bookmarked
                  ? 'border-[var(--rp-accent)] bg-[var(--rp-accent-soft)] text-[var(--rp-accent-ink)]'
                  : 'border-[var(--rp-border-subtle)] bg-transparent text-[var(--rp-text-muted)] hover:border-[var(--rp-border-strong)] hover:text-[var(--rp-text-primary)]'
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
              className="font-mono text-[11px] font-medium text-[var(--rp-accent-ink)] hover:underline"
            >
              Open →
            </Link>
          ) : null}
        </div>
      </CardFooter>
    </Card>
  );
}
