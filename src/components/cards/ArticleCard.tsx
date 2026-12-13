'use client';

import Link from 'next/link';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardBody, CardFooter, CardHeader } from '@/components/ui/Card';
import { Skeleton, SkeletonText } from '@/components/ui/Skeleton';
import { cn } from '@/lib/utils/cn';

export interface ArticleCardProps {
  id: string;
  verticalLabel: string;
  deskLabel: string;
  title: string;
  excerpt: string;
  byline: string;
  readTimeLabel: string;
  coverImageUrl?: string;
  coverImageAlt?: string;
  takeaways?: readonly string[];
  href?: string;
  featured?: boolean;
  bookmarked?: boolean;
  onToggleBookmark?: (id: string) => void;
  loading?: boolean;
  className?: string;
}

export function ArticleCardSkeleton({
  featured = false,
  className,
}: {
  featured?: boolean;
  className?: string;
}) {
  return (
    <Card className={cn(featured && 'lg:col-span-2', className)}>
      <CardHeader className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-4 w-20" />
        </div>
        <Skeleton className="h-3.5 w-16" />
      </CardHeader>
      <CardBody className="space-y-4">
        <Skeleton className="h-7 w-11/12" />
        <SkeletonText lines={3} />
        <div className="grid gap-2 pt-2 sm:grid-cols-2">
          <Skeleton className="h-9 w-full" />
          <Skeleton className="h-9 w-full" />
        </div>
      </CardBody>
      <CardFooter className="flex items-center justify-between">
        <Skeleton className="h-3.5 w-36" />
        <Skeleton className="h-8 w-24" />
      </CardFooter>
    </Card>
  );
}

export function ArticleCard({
  id,
  verticalLabel,
  deskLabel,
  title,
  excerpt,
  byline,
  readTimeLabel,
  coverImageUrl,
  coverImageAlt,
  takeaways = [],
  href,
  featured = false,
  bookmarked = false,
  onToggleBookmark,
  loading = false,
  className,
}: ArticleCardProps) {
  if (loading) {
    return <ArticleCardSkeleton featured={featured} className={className} />;
  }

  return (
    <Card
      className={cn(
        featured
          ? 'border-t-[5px] border-t-[#F5C518] lg:col-span-2'
          : 'border-t-[5px] border-t-[#111111] dark:border-t-[#F5C518]',
        className
      )}
    >
      <CardHeader className="flex flex-wrap items-center justify-between gap-2 py-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <Badge variant="electric">{verticalLabel}</Badge>
          <span className="font-mono text-[10px] tracking-[0.12em] text-[var(--rp-text-muted)] uppercase">
            {deskLabel}
          </span>
        </div>
        <span className="font-mono text-[11px] text-[var(--rp-text-muted)]">{readTimeLabel}</span>
      </CardHeader>

      <CardBody className="space-y-4">
        {coverImageUrl ? (
          <div className="overflow-hidden border border-[var(--rp-border-subtle)] bg-[var(--rp-bg-subtle)]">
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
        <h3
          className={cn(
            'font-editorial leading-[1.15] font-medium tracking-[-0.015em] text-[var(--rp-text-primary)]',
            featured ? 'text-2xl sm:text-[1.85rem]' : 'text-xl'
          )}
        >
          {href ? (
            <Link
              href={href}
              className="hover:underline hover:decoration-[#F5C518] hover:decoration-2 hover:underline-offset-4"
            >
              {title}
            </Link>
          ) : (
            title
          )}
        </h3>
        <p className="text-sm leading-relaxed text-[var(--rp-text-secondary)] sm:text-[15px]">
          {excerpt}
        </p>

        {takeaways.length > 0 ? (
          <ul className="grid gap-2.5 border-t border-[var(--rp-border-subtle)] pt-4 sm:grid-cols-2">
            {takeaways.map((point) => (
              <li
                key={point}
                className="border-l-2 border-[var(--rp-accent)] bg-[var(--rp-bg-canvas)] px-3 py-2 text-xs text-[var(--rp-text-secondary)]"
              >
                {point}
              </li>
            ))}
          </ul>
        ) : null}
      </CardBody>

      <CardFooter className="flex flex-wrap items-center justify-between gap-3 py-3">
        <span className="font-mono text-[11px] text-[var(--rp-text-muted)]">{byline}</span>
        <div className="flex items-center gap-2">
          {onToggleBookmark ? (
            <Button
              type="button"
              variant={bookmarked ? 'secondary' : 'outline'}
              size="sm"
              aria-pressed={bookmarked}
              onClick={() => onToggleBookmark(id)}
            >
              {bookmarked ? 'Saved' : 'Save Brief'}
            </Button>
          ) : null}
          {href ? (
            <Link
              href={href}
              className="inline-flex h-8 items-center rounded-[2px] border border-[var(--rp-btn-primary-bg)] bg-[var(--rp-btn-primary-bg)] px-3 font-display text-xs font-semibold text-[var(--rp-btn-primary-text)] transition-colors hover:bg-[var(--rp-btn-primary-hover)]"
            >
              Read Analysis →
            </Link>
          ) : null}
        </div>
      </CardFooter>
    </Card>
  );
}
