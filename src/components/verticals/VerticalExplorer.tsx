'use client';

import { useMemo, useState } from 'react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardBody, CardFooter, CardHeader } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { INTELLIGENCE_VERTICALS } from '@/config/verticals';

const TONE_TO_BADGE: Record<
  (typeof INTELLIGENCE_VERTICALS)[number]['accentTone'],
  'electric' | 'positive' | 'warning' | 'negative' | 'neutral'
> = {
  cyan: 'electric',
  emerald: 'positive',
  indigo: 'electric',
  amber: 'warning',
  rose: 'negative',
  sky: 'electric',
  violet: 'neutral',
};

export function VerticalExplorer() {
  const [query, setQuery] = useState('');
  const [selectedSlug, setSelectedSlug] = useState<string>('all');

  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return INTELLIGENCE_VERTICALS.filter((vertical) => {
      if (selectedSlug !== 'all' && vertical.slug !== selectedSlug) {
        return false;
      }
      if (!normalized) return true;
      const haystack = [
        vertical.name,
        vertical.shortLabel,
        vertical.summary,
        ...vertical.coverageFocus,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(normalized);
    });
  }, [query, selectedSlug]);

  return (
    <div className="space-y-6">
      <div className="grid gap-3 rounded-[2px] border border-[var(--rp-border-strong)] bg-[var(--rp-bg-surface)] p-4 sm:grid-cols-[1fr_240px_auto] sm:items-center">
        <div>
          <label htmlFor="vertical-search" className="sr-only">
            Filter intelligence verticals
          </label>
          <Input
            id="vertical-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter verticals by topic (e.g. SEBI, AI, PLI, OSS, EV)…"
          />
        </div>

        <div>
          <label htmlFor="vertical-select" className="sr-only">
            Select vertical category
          </label>
          <Select
            id="vertical-select"
            value={selectedSlug}
            onChange={(e) => setSelectedSlug(e.target.value)}
          >
            <option value="all">All 7 Verticals</option>
            {INTELLIGENCE_VERTICALS.map((vertical) => (
              <option key={vertical.slug} value={vertical.slug}>
                {vertical.code} · {vertical.shortLabel}
              </option>
            ))}
          </Select>
        </div>

        <div className="flex items-center justify-between gap-3 sm:justify-end">
          <span className="font-mono text-xs text-[var(--rp-text-muted)] tabular-nums">
            {filtered.length} / {INTELLIGENCE_VERTICALS.length} SHOWN
          </span>
          {query || selectedSlug !== 'all' ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                setQuery('');
                setSelectedSlug('all');
              }}
            >
              Clear
            </Button>
          ) : null}
        </div>
      </div>

      {filtered.length === 0 ? (
        <Card>
          <CardBody className="flex flex-col items-start gap-3 py-8">
            <p className="font-editorial text-lg font-medium text-[var(--rp-text-primary)]">
              No intelligence verticals matched &ldquo;{query}&rdquo;.
            </p>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => {
                setQuery('');
                setSelectedSlug('all');
              }}
            >
              Reset Filter
            </Button>
          </CardBody>
        </Card>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((vertical) => (
            <Card key={vertical.slug}>
              <CardHeader className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs text-[var(--rp-text-muted)]">
                  VERTICAL {vertical.code}
                </span>
                <Badge variant={TONE_TO_BADGE[vertical.accentTone]}>{vertical.shortLabel}</Badge>
              </CardHeader>

              <CardBody className="space-y-3">
                <h3 className="font-editorial text-xl font-semibold text-[var(--rp-text-primary)]">
                  {vertical.name}
                </h3>
                <p className="text-sm leading-relaxed text-[var(--rp-text-secondary)]">
                  {vertical.summary}
                </p>
                <ul className="space-y-1.5 pt-2 font-mono text-[11px] text-[var(--rp-text-secondary)]">
                  {vertical.coverageFocus.map((item) => (
                    <li key={item} className="flex items-center gap-2">
                      <span
                        className="h-1.5 w-1.5 rounded-full bg-[var(--rp-accent)]"
                        aria-hidden="true"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </CardBody>

              <CardFooter className="flex items-center justify-between">
                <span className="font-mono text-[11px] text-[var(--rp-text-muted)]">
                  /verticals/{vertical.slug}
                </span>
                <Button href={`/verticals/${vertical.slug}`} variant="ghost" size="sm">
                  Open Module →
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
