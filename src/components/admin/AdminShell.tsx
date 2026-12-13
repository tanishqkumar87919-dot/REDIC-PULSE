'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState, type ReactNode } from 'react';
import { AdminNotificationsMenu } from '@/components/admin/AdminNotificationsMenu';
import { BrandLogo } from '@/components/brand/BrandLogo';
import { ThemeToggle } from '@/components/theme/ThemeToggle';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { apiRequest } from '@/lib/api/client';
import type { AdminActor } from '@/lib/auth/admin-guard';
import {
  ADMIN_NAV_ITEMS,
  canAccessAdminSection,
  getRoleDisplayLabel,
} from '@/lib/auth/rbac';
import { cn } from '@/lib/utils/cn';

const GROUPS = ['Overview', 'Editorial Desks', 'Assets & Audience', 'Governance'] as const;

export function AdminShell({
  actor,
  children,
}: {
  actor: AdminActor;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem('redic-pulse-admin-sidebar');
      if (saved === 'collapsed') setCollapsed(true);
    } catch {
      // Ignore storage access errors
    }
  }, []);

  useEffect(() => {
    setMobileDrawerOpen(false);
  }, [pathname]);

  const toggleCollapse = () => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(
          'redic-pulse-admin-sidebar',
          next ? 'collapsed' : 'expanded'
        );
      } catch {
        // Ignore
      }
      return next;
    });
  };

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await apiRequest('/api/admin/auth/logout', { method: 'POST' });
    } finally {
      router.push('/admin/login');
      router.refresh();
    }
  };

  const allowedNavItems = ADMIN_NAV_ITEMS.filter((item) =>
    canAccessAdminSection(actor.role, item.key)
  );

  const sidebarContent = (isCompact: boolean) => (
    <div className="flex h-full flex-col text-[var(--rp-admin-rail-text)]">
      <div className="flex h-16 items-center justify-between border-b border-[var(--rp-admin-rail-border)] px-4">
        <Link href="/admin" className="overflow-hidden">
          <BrandLogo
            variant={isCompact ? 'mark' : 'horizontal'}
            tone="dark-surface"
            size="sm"
            showTagline={false}
          />
        </Link>
        <button
          type="button"
          onClick={toggleCollapse}
          aria-label={isCompact ? 'Expand sidebar' : 'Collapse sidebar'}
          className="hidden h-7 w-7 cursor-pointer items-center justify-center rounded-[2px] border border-[var(--rp-admin-rail-border)] text-[var(--rp-admin-rail-muted)] hover:border-[#F5C518] hover:text-[#FFD84D] lg:inline-flex"
        >
          {isCompact ? '→' : '←'}
        </button>
      </div>

      <nav
        aria-label="Admin Sidebar Navigation"
        className="flex-1 space-y-5 overflow-y-auto px-3 py-4"
      >
        {GROUPS.map((group) => {
          const groupItems = allowedNavItems.filter((item) => item.group === group);
          if (groupItems.length === 0) return null;

          return (
            <div key={group} className="space-y-1">
              {!isCompact ? (
                <p className="px-2.5 pb-1 font-mono text-[10px] font-medium tracking-[0.14em] text-[var(--rp-admin-rail-muted)] uppercase">
                  {group}
                </p>
              ) : null}

              {groupItems.map((item) => {
                const active =
                  pathname === item.href ||
                  (item.key === 'news' && pathname.startsWith('/admin/articles'));
                return (
                  <Link
                    key={item.key}
                    href={item.href}
                    title={isCompact ? item.label : undefined}
                    aria-current={active ? 'page' : undefined}
                    className={cn(
                      'flex items-center gap-2.5 rounded-[2px] border-l-2 px-2.5 py-2 font-display text-xs font-medium transition-colors',
                      active
                        ? 'border-[#F5C518] bg-[#222222] font-semibold text-[#FFD84D]'
                        : 'border-transparent text-[var(--rp-admin-rail-muted)] hover:bg-[#222222]/70 hover:text-white',
                      isCompact && 'justify-center border-l-0 px-0'
                    )}
                  >
                    <span className="font-mono text-[10px] opacity-80">{item.code}</span>
                    {!isCompact ? <span className="truncate">{item.label}</span> : null}
                  </Link>
                );
              })}
            </div>
          );
        })}
      </nav>

      <div className="border-t border-[var(--rp-admin-rail-border)] p-3">
        {!isCompact ? (
          <div className="space-y-1.5 rounded-[2px] border border-[var(--rp-admin-rail-border)] bg-[#171717] p-2.5 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="truncate font-display font-semibold text-white">
                {actor.fullName || actor.email}
              </span>
              <span className="rounded-[2px] border border-[#F5C518]/45 bg-[#F5C518]/15 px-1.5 py-0.5 font-mono text-[9px] tracking-[0.08em] text-[#FFD84D] uppercase">
                {getRoleDisplayLabel(actor.role)}
              </span>
            </div>
            <p className="truncate font-mono text-[10px] text-[var(--rp-admin-rail-muted)]">
              {actor.email}
            </p>
          </div>
        ) : null}
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[var(--rp-bg-canvas)] text-[var(--rp-text-primary)]">
      {/* Desktop Deep-Navy Editorial Sidebar */}
      <aside
        className={cn(
          'hidden shrink-0 border-r-2 border-[var(--rp-admin-rail-border)] bg-[var(--rp-admin-rail-bg)] transition-all duration-200 lg:block',
          collapsed ? 'w-[72px]' : 'w-64'
        )}
      >
        {sidebarContent(collapsed)}
      </aside>

      {/* Mobile Drawer */}
      {mobileDrawerOpen ? (
        <div
          className="fixed inset-0 z-50 flex bg-black/60 lg:hidden"
          onClick={() => setMobileDrawerOpen(false)}
        >
          <aside
            className="h-full w-72 border-r-2 border-[var(--rp-admin-rail-border)] bg-[var(--rp-admin-rail-bg)]"
            onClick={(e) => e.stopPropagation()}
          >
            {sidebarContent(false)}
          </aside>
        </div>
      ) : null}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b-2 border-[var(--rp-border-box)] bg-[var(--rp-bg-surface)] px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              aria-label="Open admin sidebar"
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[2px] border border-[var(--rp-border-strong)] bg-[var(--rp-bg-canvas)] text-[var(--rp-text-primary)] lg:hidden"
            >
              ☰
            </button>
            <div className="flex items-center gap-2.5">
              <Badge variant="electric">EDITORIAL COMMAND</Badge>
              <span className="hidden font-mono text-xs text-[var(--rp-text-muted)] sm:inline">
                {pathname}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            <AdminNotificationsMenu />
            <Button
              type="button"
              variant="outline"
              size="sm"
              loading={signingOut}
              onClick={() => void handleSignOut()}
            >
              Sign Out
            </Button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
