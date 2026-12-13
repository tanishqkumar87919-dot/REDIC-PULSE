'use client';

import { useEffect, useState } from 'react';
import { apiRequest } from '@/lib/api/client';

interface NotificationRow {
  id: string;
  notification_type: string;
  title: string;
  body: string;
  is_read: boolean;
  created_at: string;
}

export function AdminNotificationsMenu() {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<NotificationRow[]>([]);
  const [loading, setLoading] = useState(false);

  const loadNotifications = async () => {
    setLoading(true);
    try {
      const res = await apiRequest<{ notifications: NotificationRow[] }>(
        '/api/admin/notifications'
      );
      setItems(res.notifications);
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadNotifications();
  }, []);

  const unreadCount = items.filter((item) => !item.is_read).length;

  const markRead = async (id?: string) => {
    try {
      await apiRequest('/api/admin/notifications', {
        method: 'PATCH',
        body: id ? { id } : { markAllRead: true },
      });
      await loadNotifications();
    } catch {
      // Keep UI state intact on failure
    }
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-label={`Notifications (${unreadCount} unread)`}
        className="relative inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[2px] border border-[var(--rp-border-strong)] bg-[var(--rp-bg-surface)] text-[var(--rp-text-secondary)] transition-colors hover:border-[var(--rp-text-primary)] hover:text-[var(--rp-text-primary)]"
      >
        <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" aria-hidden="true">
          <path
            d="M10 3a4.5 4.5 0 0 0-4.5 4.5v2.7L4 12.8h12l-1.5-2.6V7.5A4.5 4.5 0 0 0 10 3Zm-1.8 11.5a2 2 0 0 0 3.6 0"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        {unreadCount > 0 ? (
          <span className="absolute -top-1 -right-1 inline-flex h-4 min-w-4 items-center justify-center rounded-[2px] bg-[var(--rp-accent)] px-1 font-mono text-[10px] text-white">
            {unreadCount}
          </span>
        ) : null}
      </button>

      {open ? (
        <div className="absolute right-0 mt-2 w-80 rounded-[2px] border border-[var(--rp-border-strong)] bg-[var(--rp-bg-surface)] shadow-xl">
          <div className="flex items-center justify-between border-b border-[var(--rp-border-subtle)] px-4 py-2.5">
            <span className="font-mono text-xs font-medium text-[var(--rp-text-primary)] uppercase">
              Notifications
            </span>
            {unreadCount > 0 ? (
              <button
                type="button"
                onClick={() => void markRead()}
                className="cursor-pointer font-mono text-[11px] text-[var(--rp-accent-ink)] hover:underline"
              >
                Mark all read
              </button>
            ) : null}
          </div>

          <div className="max-h-72 divide-y divide-[var(--rp-border-subtle)] overflow-y-auto">
            {loading ? (
              <p className="p-4 font-mono text-xs text-[var(--rp-text-muted)]">
                Loading notifications…
              </p>
            ) : items.length === 0 ? (
              <p className="p-4 text-xs text-[var(--rp-text-muted)]">
                No notifications recorded for your account yet.
              </p>
            ) : (
              items.map((item) => (
                <div
                  key={item.id}
                  className="space-y-1 px-4 py-3 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[var(--rp-text-primary)]">
                      {item.title}
                    </span>
                    {!item.is_read ? (
                      <button
                        type="button"
                        onClick={() => void markRead(item.id)}
                        className="cursor-pointer font-mono text-[10px] text-[var(--rp-accent-ink)] hover:underline"
                      >
                        Mark read
                      </button>
                    ) : null}
                  </div>
                  <p className="text-[var(--rp-text-secondary)]">{item.body}</p>
                </div>
              ))
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
