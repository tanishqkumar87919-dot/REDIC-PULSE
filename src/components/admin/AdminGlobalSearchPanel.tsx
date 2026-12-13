'use client';

import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { apiRequest } from '@/lib/api/client';
import type { AdminSearchResultItem } from '@/app/api/admin/search/route';

export function AdminGlobalSearchPanel() {
  const [query, setQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [results, setResults] = useState<AdminSearchResultItem[] | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSearch = async (e: FormEvent) => {
    e.preventDefault();
    setSearching(true);
    setErrorMsg(null);
    try {
      const res = await apiRequest<{ results: AdminSearchResultItem[] }>(
        `/api/admin/search?q=${encodeURIComponent(query.trim())}`
      );
      setResults(res.results);
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : 'Admin search failed.');
    } finally {
      setSearching(false);
    }
  };

  return (
    <Card>
      <CardHeader className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-mono text-xs font-medium text-[var(--rp-text-primary)] uppercase">
          Cross-Module Admin Content Search
        </span>
        <span className="font-mono text-[11px] text-[var(--rp-text-muted)]">
          Searches articles, markets, IPOs, policies, launches, developers &amp; research
        </span>
      </CardHeader>
      <CardBody className="space-y-4">
        <form onSubmit={handleSearch} className="flex flex-wrap gap-2">
          <Input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search any title, slug, symbol, ministry, repo, or sector…"
            className="min-w-[240px] flex-1"
          />
          <Button type="submit" variant="primary" size="sm" loading={searching}>
            Search Content
          </Button>
          {results !== null ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                setQuery('');
                setResults(null);
              }}
            >
              Reset
            </Button>
          ) : null}
        </form>

        {errorMsg ? (
          <p className="font-mono text-xs text-[var(--rp-negative)]">{errorMsg}</p>
        ) : null}

        {results !== null ? (
          results.length === 0 ? (
            <p className="text-xs text-[var(--rp-text-muted)]">
              No records across authorized modules matched &ldquo;{query}&rdquo;.
            </p>
          ) : (
            <div className="grid gap-2 sm:grid-cols-2">
              {results.map((item) => (
                <Link
                  key={`${item.section}-${item.id}`}
                  href={item.href}
                  className="flex items-center justify-between gap-3 rounded-[2px] border border-[var(--rp-border-subtle)] bg-[var(--rp-bg-canvas)] px-3 py-2.5 text-xs transition-colors hover:border-[var(--rp-text-primary)]"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium text-[var(--rp-text-primary)]">
                      {item.title}
                    </p>
                    <p className="truncate font-mono text-[11px] text-[var(--rp-text-muted)]">
                      {item.moduleLabel} · {item.subtitle}
                    </p>
                  </div>
                  <Badge variant={item.status === 'published' ? 'positive' : 'warning'}>
                    {item.status}
                  </Badge>
                </Link>
              ))}
            </div>
          )
        ) : null}
      </CardBody>
    </Card>
  );
}
