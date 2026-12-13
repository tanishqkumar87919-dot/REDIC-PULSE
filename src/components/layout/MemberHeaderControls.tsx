'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { isSupabasePublicConfigured } from '@/config/env';
import { cn } from '@/lib/utils/cn';

interface SessionSummary {
  authenticated: boolean;
  unreadCount: number;
  user: {
    email: string;
    fullName: string | null;
    roleLabel: string;
  } | null;
}

export function MemberHeaderControls() {
  const pathname = usePathname();
  const [session, setSession] = useState<SessionSummary>({
    authenticated: false,
    unreadCount: 0,
    user: null,
  });

  useEffect(() => {
    if (!isSupabasePublicConfigured()) return;
    let cancelled = false;
    fetch('/api/auth/session', { cache: 'no-store' })
      .then((res) => res.json())
      .then((json: { ok?: boolean; data?: SessionSummary }) => {
        if (!cancelled && json?.ok && json.data) {
          setSession(json.data);
        }
      })
      .catch(() => {
        // Silent fallback to guest header controls
      });
    return () => {
      cancelled = true;
    };
  }, [pathname]);

  if (session.authenticated && session.user) {
    return (
      <div className="hidden items-center gap-1.5 sm:flex">
        <Link
          href="/bookmarks"
          aria-label="Saved bookmarks"
          className={cn(
            'inline-flex h-8.5 items-center rounded-md border px-2.5 font-mono text-[11px] font-medium transition-colors',
            pathname === '/bookmarks'
              ? 'border-[var(--rp-accent)] bg-[var(--rp-accent-soft)] text-[var(--rp-accent-ink)]'
              : 'border-[var(--rp-border-subtle)] bg-[var(--rp-bg-surface)] text-[var(--rp-text-secondary)] hover:border-[var(--rp-accent)] hover:text-[var(--rp-text-primary)]'
          )}
        >
          Saved
        </Link>
        <Link
          href="/notifications"
          aria-label="Notifications"
          className={cn(
            'inline-flex h-8.5 items-center gap-1 rounded-md border px-2.5 font-mono text-[11px] font-medium transition-colors',
            pathname === '/notifications'
              ? 'border-[var(--rp-accent)] bg-[var(--rp-accent-soft)] text-[var(--rp-accent-ink)]'
              : 'border-[var(--rp-border-subtle)] bg-[var(--rp-bg-surface)] text-[var(--rp-text-secondary)] hover:border-[var(--rp-accent)] hover:text-[var(--rp-text-primary)]'
          )}
        >
          Alerts
          {session.unreadCount > 0 ? (
            <span className="rounded-full bg-[var(--rp-accent)] px-1.5 py-0.5 text-[10px] leading-none text-white">
              {session.unreadCount}
            </span>
          ) : null}
        </Link>
        <Link
          href="/profile"
          className={cn(
            'inline-flex h-8.5 items-center rounded-md border px-2.5 text-xs font-medium transition-colors',
            pathname === '/profile'
              ? 'border-[var(--rp-accent)] bg-[var(--rp-accent-soft)] text-[var(--rp-accent-ink)]'
              : 'border-[var(--rp-accent)] bg-[var(--rp-accent)] text-white hover:bg-[var(--rp-accent-hover)]'
          )}
        >
          {session.user.fullName?.split(' ')[0] || 'Profile'}
        </Link>
      </div>
    );
  }

  return (
    <div className="hidden items-center gap-1.5 sm:flex">
      <Link
        href="/login"
        className={cn(
          'inline-flex h-8.5 items-center rounded-md border px-2.5 text-xs font-medium whitespace-nowrap transition-colors',
          pathname === '/login'
            ? 'border-[var(--rp-accent)] bg-[var(--rp-accent-soft)] text-[var(--rp-accent-ink)]'
            : 'border-[var(--rp-border-subtle)] bg-[var(--rp-bg-surface)] text-[var(--rp-text-secondary)] hover:border-[var(--rp-accent)] hover:text-[var(--rp-text-primary)]'
        )}
      >
        Sign In
      </Link>
      <Link
        href="/register"
        className="hidden h-8.5 items-center rounded-md border border-[var(--rp-accent)] bg-[var(--rp-accent)] px-3 text-xs font-medium text-white whitespace-nowrap transition-colors hover:bg-[var(--rp-accent-hover)] xl:inline-flex"
      >
        Join
      </Link>
    </div>
  );
}
