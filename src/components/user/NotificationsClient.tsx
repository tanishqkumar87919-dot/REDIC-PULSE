'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { apiRequest } from '@/lib/api/client';
import type { UserNotificationItem } from '@/lib/auth/user-data';
import { formatShortDate } from '@/lib/utils/date';
import type { NotificationType } from '@/types/database';

const TYPE_VARIANT: Record<NotificationType, 'negative' | 'warning' | 'electric' | 'positive' | 'neutral'> = {
  breaking: 'negative',
  market_alert: 'warning',
  policy_update: 'electric',
  report_release: 'positive',
  system: 'neutral',
};

export function NotificationsClient({
  initialNotifications,
}: {
  initialNotifications: UserNotificationItem[];
}) {
  const [items, setItems] = useState(initialNotifications);
  const [filter, setFilter] = useState<'all' | 'unread' | NotificationType>('all');
  const [busyAll, setBusyAll] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const unreadCount = useMemo(() => items.filter((i) => !i.isRead).length, [items]);

  const visibleItems = useMemo(() => {
    if (filter === 'all') return items;
    if (filter === 'unread') return items.filter((i) => !i.isRead);
    return items.filter((i) => i.notificationType === filter);
  }, [items, filter]);

  const markRead = async (id: string) => {
    setBusyId(id);
    setErrorMsg(null);
    try {
      await apiRequest('/api/user/notifications', {
        method: 'PATCH',
        body: { id },
      });
      setItems((prev) =>
        prev.map((item) =>
          item.id === id
            ? { ...item, isRead: true, readAt: new Date().toISOString() }
            : item
        )
      );
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : 'Unable to mark notification read.');
    } finally {
      setBusyId(null);
    }
  };

  const markAllRead = async () => {
    setBusyAll(true);
    setErrorMsg(null);
    try {
      await apiRequest('/api/user/notifications', {
        method: 'PATCH',
        body: { markAllRead: true },
      });
      const nowIso = new Date().toISOString();
      setItems((prev) => prev.map((item) => ({ ...item, isRead: true, readAt: nowIso })));
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : 'Unable to mark notifications read.');
    } finally {
      setBusyAll(false);
    }
  };

  const deleteNotification = async (id: string) => {
    setBusyId(id);
    setErrorMsg(null);
    try {
      await apiRequest(`/api/user/notifications?id=${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
      setItems((prev) => prev.filter((item) => item.id !== id));
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : 'Unable to remove notification.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {(
            [
              ['all', 'All'],
              ['unread', `Unread (${unreadCount})`],
              ['breaking', 'Breaking'],
              ['market_alert', 'Market Alerts'],
              ['policy_update', 'Policy'],
              ['report_release', 'Research'],
              ['system', 'System'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={`cursor-pointer rounded-[2px] border px-3 py-1.5 font-mono text-xs transition-colors ${
                filter === key
                  ? 'border-[var(--rp-btn-primary-bg)] bg-[var(--rp-btn-primary-bg)] font-semibold text-[var(--rp-btn-primary-text)]'
                  : 'border-[var(--rp-border-subtle)] bg-[var(--rp-bg-surface)] text-[var(--rp-text-secondary)] hover:border-[var(--rp-text-primary)]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex gap-2">
          {unreadCount > 0 ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              loading={busyAll}
              onClick={() => void markAllRead()}
            >
              Mark All Read
            </Button>
          ) : null}
          <Button href="/profile" variant="outline" size="sm">
            ← Profile
          </Button>
        </div>
      </div>

      {errorMsg ? (
        <div
          role="alert"
          className="rounded-[2px] border border-[var(--rp-negative)]/40 bg-[var(--rp-negative-soft)] px-4 py-2.5 text-sm text-[var(--rp-negative)]"
        >
          {errorMsg}
        </div>
      ) : null}

      {visibleItems.length === 0 ? (
        <Card>
          <CardBody className="py-10 text-center text-sm text-[var(--rp-text-muted)]">
            No notifications match this filter.
          </CardBody>
        </Card>
      ) : (
        <div className="space-y-3">
          {visibleItems.map((n) => (
            <Card
              key={n.id}
              className={
                !n.isRead ? 'border-[var(--rp-accent)]/50 bg-[var(--rp-bg-surface)]' : undefined
              }
            >
              <CardHeader className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Badge variant={TYPE_VARIANT[n.notificationType]}>
                    {n.notificationType.replace('_', ' ').toUpperCase()}
                  </Badge>
                  {!n.isRead ? <Badge variant="electric">UNREAD</Badge> : null}
                </div>
                <span className="font-mono text-[11px] text-[var(--rp-text-muted)]">
                  {formatShortDate(n.createdAt)}
                </span>
              </CardHeader>
              <CardBody className="flex flex-wrap items-center justify-between gap-4">
                <div className="space-y-1">
                  <h2 className="font-editorial text-lg font-semibold text-[var(--rp-text-primary)]">
                    {n.title}
                  </h2>
                  <p className="text-sm text-[var(--rp-text-secondary)]">{n.body}</p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {n.actionUrl ? (
                    <Link
                      href={n.actionUrl}
                      className="rounded-md border border-[var(--rp-border-strong)] px-3 py-1.5 font-mono text-xs text-[var(--rp-accent-ink)] hover:border-[var(--rp-accent)]"
                    >
                      View →
                    </Link>
                  ) : null}
                  {!n.isRead ? (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      loading={busyId === n.id}
                      onClick={() => void markRead(n.id)}
                    >
                      Mark Read
                    </Button>
                  ) : null}
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    loading={busyId === n.id}
                    onClick={() => void deleteNotification(n.id)}
                  >
                    Dismiss
                  </Button>
                </div>
              </CardBody>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
