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
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center justify-between border-b border-[var(--rp-border-subtle)] px-4">
        <Link href="/admin" className="overflow-hidden">
          <BrandLogo
            variant={isCompact ? 'mark' : 'horizontal'}
            size="sm"
            showTagline={false}
          />
        </Link>
        <button
          type="button"
          onClick={toggleCollapse}
          aria-label={isCompact ? 'Expand sidebar' : 'Collapse sidebar'}
          className="hidden h-7 w-7 cursor-pointer items-center justify-center rounded border border-[var(--rp-border-subtle)] text-[var(--rp-text-muted)] hover:border-[var(--rp-accent)] hover:text-[var(--rp-text-primary)] lg:inline-flex"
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
                <p className="px-2.5 pb-1 font-mono text-[10px] font-medium tracking-[0.14em] text-[var(--rp-text-muted)] uppercase">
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
                      'flex items-center gap-2.5 rounded-md px-2.5 py-2 text-xs font-medium transition-colors',
                      active
                        ? 'bg-[var(--rp-accent-soft)] text-[var(--rp-accent-ink)]'
                        : 'text-[var(--rp-text-secondary)] hover:bg-[var(--rp-bg-subtle)] hover:text-[var(--rp-text-primary)]',
                      isCompact && 'justify-center px-0'
                    )}
                  >
                    <span className="font-mono text-[11px] opacity-80">{item.code}</span>
                    {!isCompact ? <span className="truncate">{item.label}</span> : null}
                  </Link>
                );
              })}
            </div>
          );
        })}
      </nav>

      <div className="border-t border-[var(--rp-border-subtle)] p-3">
        {!isCompact ? (
          <div className="space-y-2 rounded-md border border-[var(--rp-border-subtle)] bg-[var(--rp-bg-canvas)] p-2.5 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="truncate font-medium text-[var(--rp-text-primary)]">
                {actor.fullName || actor.email}
              </span>
              <Badge variant="electric">{getRoleDisplayLabel(actor.role)}</Badge>
            </div>
            <p className="truncate font-mono text-[10px] text-[var(--rp-text-muted)]">
              {actor.email}
            </p>
          </div>
        ) : null}
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[var(--rp-bg-canvas)] text-[var(--rp-text-primary)]">
      {/* Desktop Collapsible Sidebar */}
      <aside
        className={cn(
          'hidden shrink-0 border-r border-[var(--rp-border-subtle)] bg-[var(--rp-bg-surface)] transition-all duration-200 lg:block',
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
            className="h-full w-72 border-r border-[var(--rp-border-subtle)] bg-[var(--rp-bg-surface)]"
            onClick={(e) => e.stopPropagation()}
          >
            {sidebarContent(false)}
          </aside>
        </div>
      ) : null}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-[var(--rp-border-subtle)] bg-[var(--rp-header-bg)] px-4 backdrop-blur-sm sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              aria-label="Open admin sidebar"
              className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-md border border-[var(--rp-border-subtle)] bg-[var(--rp-bg-surface)] lg:hidden"
            >
              ☰
            </button>
            <div className="flex items-center gap-2">
              <Badge variant="electric">ADMIN CONSOLE</Badge>
              <span className="hidden font-mono text-xs text-[var(--rp-text-muted)] sm:inline">
                {pathname}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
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
