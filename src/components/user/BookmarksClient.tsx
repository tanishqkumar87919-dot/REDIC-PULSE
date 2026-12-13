'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardBody, CardFooter, CardHeader } from '@/components/ui/Card';
import { apiRequest } from '@/lib/api/client';
import type {
  ReadingHistoryEntry,
  SavedArticleBookmark,
  SavedReportBookmark,
} from '@/lib/auth/user-data';
import { formatShortDate } from '@/lib/utils/date';

type TabKey = 'all' | 'articles' | 'reports' | 'history';

export function BookmarksClient({
  initialArticles,
  initialReports,
  initialHistory,
}: {
  initialArticles: SavedArticleBookmark[];
  initialReports: SavedReportBookmark[];
  initialHistory: ReadingHistoryEntry[];
}) {
  const [articles, setArticles] = useState(initialArticles);
  const [reports, setReports] = useState(initialReports);
  const [history, setHistory] = useState(initialHistory);
  const [tab, setTab] = useState<TabKey>('all');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const totalSaved = articles.length + reports.length;

  const removeBookmark = async (bookmarkId: string, kind: 'article' | 'report') => {
    setBusyId(bookmarkId);
    setErrorMsg(null);
    try {
      await apiRequest(`/api/user/bookmarks?id=${encodeURIComponent(bookmarkId)}`, {
        method: 'DELETE',
      });
      if (kind === 'article') {
        setArticles((prev) => prev.filter((item) => item.bookmarkId !== bookmarkId));
      } else {
        setReports((prev) => prev.filter((item) => item.bookmarkId !== bookmarkId));
      }
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : 'Unable to remove bookmark.');
    } finally {
      setBusyId(null);
    }
  };

  const removeHistoryEntry = async (id: string) => {
    setBusyId(id);
    setErrorMsg(null);
    try {
      await apiRequest(`/api/user/history?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
      setHistory((prev) => prev.filter((h) => h.id !== id));
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : 'Unable to remove history item.');
    } finally {
      setBusyId(null);
    }
  };

  const tabButton = (key: TabKey, label: string, count: number) => (
    <button
      key={key}
      type="button"
      onClick={() => setTab(key)}
      className={`cursor-pointer rounded-[2px] border px-3 py-1.5 font-mono text-xs transition-colors ${
        tab === key
          ? 'border-[var(--rp-btn-primary-bg)] bg-[var(--rp-btn-primary-bg)] font-semibold text-[var(--rp-btn-primary-text)]'
          : 'border-[var(--rp-border-subtle)] bg-[var(--rp-bg-surface)] text-[var(--rp-text-secondary)] hover:border-[var(--rp-text-primary)]'
      }`}
    >
      {label} ({count})
    </button>
  );

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {tabButton('all', 'All Saved', totalSaved)}
          {tabButton('articles', 'Saved Articles', articles.length)}
          {tabButton('reports', 'Saved Reports', reports.length)}
          {tabButton('history', 'Reading History', history.length)}
        </div>

        <Button href="/profile" variant="outline" size="sm">
          ← Profile &amp; Preferences
        </Button>
      </div>

      {errorMsg ? (
        <div
          role="alert"
          className="rounded-[2px] border border-[var(--rp-negative)]/40 bg-[var(--rp-negative-soft)] px-4 py-2.5 text-sm text-[var(--rp-negative)]"
        >
          {errorMsg}
        </div>
      ) : null}

      {tab === 'all' || tab === 'articles' ? (
        <section className="space-y-4">
          <h2 className="font-display text-xl font-bold text-[var(--rp-text-primary)]">
            Saved Articles
          </h2>
          {articles.length === 0 ? (
            <Card>
              <CardBody className="flex flex-wrap items-center justify-between gap-3 py-8 text-sm text-[var(--rp-text-muted)]">
                <span>No bookmarked articles yet.</span>
                <Button href="/news" variant="outline" size="sm">
                  Browse Latest News →
                </Button>
              </CardBody>
            </Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {articles.map((item) => (
                <Card key={item.bookmarkId}>
                  <CardHeader className="flex items-center justify-between gap-2">
                    <Badge variant="electric">{item.categoryLabel}</Badge>
                    <span className="font-mono text-[11px] text-[var(--rp-text-muted)]">
                      Saved {formatShortDate(item.savedAt)}
                    </span>
                  </CardHeader>
                  <CardBody className="space-y-2">
                    <h3 className="font-editorial text-xl font-semibold text-[var(--rp-text-primary)]">
                      <Link
                        href={`/news/${item.slug}`}
                        className="hover:text-[var(--rp-accent-ink)]"
                      >
                        {item.title}
                      </Link>
                    </h3>
                    <p className="text-sm text-[var(--rp-text-secondary)]">{item.summary}</p>
                  </CardBody>
                  <CardFooter className="flex items-center justify-between">
                    <Button href={`/news/${item.slug}`} variant="ghost" size="sm">
                      Read Article →
                    </Button>
                    <Button
                      type="button"
                      variant="danger"
                      size="sm"
                      loading={busyId === item.bookmarkId}
                      onClick={() => void removeBookmark(item.bookmarkId, 'article')}
                    >
                      Remove
                    </Button>
                  </CardFooter>
                </Card>
              ))}
            </div>
          )}
        </section>
      ) : null}

      {tab === 'all' || tab === 'reports' ? (
        <section className="space-y-4">
          <h2 className="font-editorial text-2xl font-semibold text-[var(--rp-text-primary)]">
            Saved Research Reports
          </h2>
          {reports.length === 0 ? (
            <Card>
              <CardBody className="flex flex-wrap items-center justify-between gap-3 py-8 text-sm text-[var(--rp-text-muted)]">
                <span>No saved research reports yet.</span>
                <Button href="/research" variant="outline" size="sm">
                  Explore Research Library →
                </Button>
              </CardBody>
            </Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {reports.map((rep) => (
                <Card key={rep.bookmarkId}>
                  <CardHeader className="flex items-center justify-between gap-2">
                    <Badge variant="positive">{rep.sectorLabel}</Badge>
                    <span className="font-mono text-[11px] text-[var(--rp-text-muted)]">
                      Saved {formatShortDate(rep.savedAt)}
                    </span>
                  </CardHeader>
                  <CardBody className="space-y-2">
                    <h3 className="font-editorial text-xl font-semibold text-[var(--rp-text-primary)]">
                      <Link
                        href={`/research/${rep.slug}`}
                        className="hover:text-[var(--rp-accent-ink)]"
                      >
                        {rep.title}
                      </Link>
                    </h3>
                    <p className="text-sm text-[var(--rp-text-secondary)]">{rep.summary}</p>
                  </CardBody>
                  <CardFooter className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex gap-2">
                      <Button href={`/research/${rep.slug}`} variant="ghost" size="sm">
                        Open Report →
                      </Button>
                      {rep.hasPdfAsset ? (
                        <Button href={`/api/research/${rep.slug}/pdf`} variant="outline" size="sm">
                          PDF ↓
                        </Button>
                      ) : null}
                    </div>
                    <Button
                      type="button"
                      variant="danger"
                      size="sm"
                      loading={busyId === rep.bookmarkId}
                      onClick={() => void removeBookmark(rep.bookmarkId, 'report')}
                    >
                      Remove
                    </Button>
                  </CardFooter>
                </Card>
              ))}
            </div>
          )}
        </section>
      ) : null}

      {tab === 'history' ? (
        <section className="space-y-4">
          <h2 className="font-editorial text-2xl font-semibold text-[var(--rp-text-primary)]">
            Reading History
          </h2>
          {history.length === 0 ? (
            <Card>
              <CardBody className="py-8 text-sm text-[var(--rp-text-muted)]">
                No reading history entries yet.
              </CardBody>
            </Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {history.map((item) => (
                <Card key={item.id}>
                  <CardHeader className="flex items-center justify-between gap-2">
                    <Badge variant={item.kind === 'report' ? 'electric' : 'neutral'}>
                      {item.kind === 'report' ? 'Research Report' : item.badgeLabel}
                    </Badge>
                    <span className="font-mono text-[11px] text-[var(--rp-text-muted)]">
                      {formatShortDate(item.lastReadAt)} · {item.readCount}x read
                    </span>
                  </CardHeader>
                  <CardBody className="space-y-1.5">
                    <h3 className="font-editorial text-lg font-semibold text-[var(--rp-text-primary)]">
                      <Link href={item.href} className="hover:text-[var(--rp-accent-ink)]">
                        {item.title}
                      </Link>
                    </h3>
                    <p className="text-xs text-[var(--rp-text-secondary)]">{item.summary}</p>
                  </CardBody>
                  <CardFooter className="flex items-center justify-between">
                    <Button href={item.href} variant="ghost" size="sm">
                      Re-open →
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      loading={busyId === item.id}
                      onClick={() => void removeHistoryEntry(item.id)}
                    >
                      Remove
                    </Button>
                  </CardFooter>
                </Card>
              ))}
            </div>
          )}
        </section>
      ) : null}
    </div>
  );
}
