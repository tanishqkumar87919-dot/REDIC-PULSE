import Link from 'next/link';
import { cn } from '@/lib/utils/cn';

export interface PaginationProps {
  basePath: string;
  page: number;
  totalPages: number;
  totalCount: number;
  searchParams?: Record<string, string | undefined>;
  className?: string;
}

function buildHref(
  basePath: string,
  targetPage: number,
  searchParams: Record<string, string | undefined>
): string {
  const params = new URLSearchParams();
  Object.entries(searchParams).forEach(([key, value]) => {
    if (value && value.trim().length > 0 && key !== 'page') {
      params.set(key, value);
    }
  });
  if (targetPage > 1) {
    params.set('page', String(targetPage));
  }
  const qs = params.toString();
  return qs ? `${basePath}?${qs}` : basePath;
}

export function Pagination({
  basePath,
  page,
  totalPages,
  totalCount,
  searchParams = {},
  className,
}: PaginationProps) {
  if (totalPages <= 1 && totalCount === 0) {
    return null;
  }

  const pages = Array.from({ length: totalPages }, (_, idx) => idx + 1);

  return (
    <nav
      aria-label="Pagination"
      className={cn(
        'flex flex-wrap items-center justify-between gap-4 border-t border-[var(--rp-border-subtle)] pt-6',
        className
      )}
    >
      <p className="font-mono text-xs text-[var(--rp-text-muted)] tabular-nums">
        Page {page} of {totalPages} · {totalCount} {totalCount === 1 ? 'record' : 'records'}
      </p>

      {totalPages > 1 ? (
        <div className="flex items-center gap-1.5">
          {page > 1 ? (
            <Link
              href={buildHref(basePath, page - 1, searchParams)}
              className="rounded-[2px] border border-[var(--rp-border-strong)] bg-[var(--rp-bg-surface)] px-3 py-1.5 font-mono text-xs text-[var(--rp-text-primary)] transition-colors hover:border-[var(--rp-text-primary)]"
            >
              ← Prev
            </Link>
          ) : (
            <span className="rounded-[2px] border border-[var(--rp-border-subtle)] px-3 py-1.5 font-mono text-xs text-[var(--rp-text-muted)] opacity-50">
              ← Prev
            </span>
          )}

          {pages.map((p) => (
            <Link
              key={p}
              href={buildHref(basePath, p, searchParams)}
              aria-current={p === page ? 'page' : undefined}
              className={cn(
                'inline-flex h-8 min-w-8 items-center justify-center rounded-[2px] border px-2 font-mono text-xs tabular-nums transition-colors',
                p === page
                  ? 'border-[var(--rp-btn-primary-bg)] bg-[var(--rp-btn-primary-bg)] font-semibold text-[var(--rp-btn-primary-text)]'
                  : 'border-[var(--rp-border-subtle)] bg-[var(--rp-bg-surface)] text-[var(--rp-text-secondary)] hover:border-[var(--rp-text-primary)]'
              )}
            >
              {p}
            </Link>
          ))}

          {page < totalPages ? (
            <Link
              href={buildHref(basePath, page + 1, searchParams)}
              className="rounded-[2px] border border-[var(--rp-border-strong)] bg-[var(--rp-bg-surface)] px-3 py-1.5 font-mono text-xs text-[var(--rp-text-primary)] transition-colors hover:border-[var(--rp-text-primary)]"
            >
              Next →
            </Link>
          ) : (
            <span className="rounded-[2px] border border-[var(--rp-border-subtle)] px-3 py-1.5 font-mono text-xs text-[var(--rp-text-muted)] opacity-50">
              Next →
            </span>
          )}
        </div>
      ) : null}
    </nav>
  );
}
