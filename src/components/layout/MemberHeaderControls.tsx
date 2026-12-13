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
            'inline-flex h-8 items-center rounded-[2px] border px-2.5 font-mono text-[10px] font-medium tracking-[0.06em] uppercase transition-colors',
            pathname === '/bookmarks'
              ? 'border-[#F5C518] bg-[#222222] text-[#FFD84D]'
              : 'border-[#3A3A38] bg-[#222222] text-white hover:border-[#F5C518] hover:text-[#FFD84D]'
          )}
        >
          Saved
        </Link>
        <Link
          href="/notifications"
          aria-label="Notifications"
          className={cn(
            'inline-flex h-8 items-center gap-1.5 rounded-[2px] border px-2.5 font-mono text-[10px] font-medium tracking-[0.06em] uppercase transition-colors',
            pathname === '/notifications'
              ? 'border-[#F5C518] bg-[#222222] text-[#FFD84D]'
              : 'border-[#3A3A38] bg-[#222222] text-white hover:border-[#F5C518] hover:text-[#FFD84D]'
          )}
        >
          Alerts
          {session.unreadCount > 0 ? (
            <span className="rounded-[2px] bg-[#F5C518] px-1.5 py-0.5 text-[10px] leading-none font-bold text-[#111111]">
              {session.unreadCount}
            </span>
          ) : null}
        </Link>
        <Link
          href="/profile"
          className={cn(
            'inline-flex h-8 items-center rounded-[2px] border px-3 font-display text-xs font-semibold transition-colors',
            pathname === '/profile'
              ? 'border-[#FFD84D] bg-[#DDA80E] text-[#111111]'
              : 'border-[#F5C518] bg-[#F5C518] text-[#111111] hover:border-[#DDA80E] hover:bg-[#DDA80E]'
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
          'inline-flex h-8 items-center rounded-[2px] border px-2.5 font-display text-xs font-medium whitespace-nowrap transition-colors',
          pathname === '/login'
            ? 'border-[#F5C518] bg-[#222222] text-[#FFD84D]'
            : 'border-[#3A3A38] bg-[#222222] text-white hover:border-[#F5C518] hover:text-[#FFD84D]'
        )}
      >
        Sign In
      </Link>
      <Link
        href="/newsletter"
        className="hidden h-8 items-center rounded-[2px] border border-[#F5C518] bg-[#F5C518] px-3 font-display text-xs font-semibold text-[#111111] whitespace-nowrap transition-colors hover:border-[#DDA80E] hover:bg-[#DDA80E] xl:inline-flex"
      >
        Subscribe
      </Link>
    </div>
  );
}
