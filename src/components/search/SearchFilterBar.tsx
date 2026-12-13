'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { INTELLIGENCE_VERTICALS } from '@/config/verticals';

export interface SearchFilterBarProps {
  actionPath: string;
  initialQuery?: string;
  initialCategory?: string;
  showCategoryFilter?: boolean;
  placeholder?: string;
}

export function SearchFilterBar({
  actionPath,
  initialQuery = '',
  initialCategory = '',
  showCategoryFilter = true,
  placeholder = 'Search headlines, sectors, IPOs, schemes, OSS projects…',
}: SearchFilterBarProps) {
  const router = useRouter();
  const [query, setQuery] = useState(initialQuery);
  const [category, setCategory] = useState(initialCategory);

  const navigateWithFilters = (nextQuery: string, nextCategory: string) => {
    const params = new URLSearchParams();
    if (nextQuery.trim().length > 0) params.set('q', nextQuery.trim());
    if (showCategoryFilter && nextCategory && nextCategory !== 'all') {
      params.set('category', nextCategory);
    }
    const qs = params.toString();
    router.push(qs ? `${actionPath}?${qs}` : actionPath);
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    navigateWithFilters(query, category);
  };

  const hasFilters = Boolean(initialQuery || (initialCategory && initialCategory !== 'all'));

  return (
    <form
      onSubmit={handleSubmit}
      action={actionPath}
      method="GET"
      className="grid gap-3 rounded-[2px] border-2 border-[var(--rp-border-box)] bg-[var(--rp-bg-surface)] p-4 shadow-[3px_3px_0_0_var(--rp-box-shadow)] sm:grid-cols-[1fr_auto] lg:grid-cols-[1fr_240px_auto]"
    >
      <div className="relative">
        <label htmlFor="platform-search-input" className="sr-only">
          Search REDIC PULSE
        </label>
        <Input
          id="platform-search-input"
          name="q"
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={placeholder}
        />
      </div>

      {showCategoryFilter ? (
        <div>
          <label htmlFor="platform-category-filter" className="sr-only">
            Filter by intelligence category
          </label>
          <Select
            id="platform-category-filter"
            name="category"
            value={category || 'all'}
            onChange={(e) => {
              const nextVal = e.target.value;
              setCategory(nextVal);
              navigateWithFilters(query, nextVal);
            }}
          >
            <option value="all">All 7 Categories</option>
            {INTELLIGENCE_VERTICALS.map((v) => (
              <option key={v.slug} value={v.slug}>
                {v.code} · {v.name}
              </option>
            ))}
          </Select>
        </div>
      ) : null}

      <div className="flex items-center gap-2">
        <Button type="submit" variant="primary" size="md">
          Filter Archive
        </Button>
        {hasFilters ? (
          <Link
            href={actionPath}
            className="inline-flex h-9.5 items-center rounded-[2px] border border-[var(--rp-border-strong)] px-3 font-display text-xs font-medium text-[var(--rp-text-secondary)] hover:border-[var(--rp-text-primary)] hover:text-[var(--rp-text-primary)]"
          >
            Reset
          </Link>
        ) : null}
      </div>
    </form>
  );
}
