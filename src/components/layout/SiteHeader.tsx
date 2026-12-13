'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { BrandLogo } from '@/components/brand/BrandLogo';
import { MemberHeaderControls } from '@/components/layout/MemberHeaderControls';
import { ThemeToggle } from '@/components/theme/ThemeToggle';
import { Container } from '@/components/ui/Container';
import { SITE_CONFIG } from '@/config/site';
import { cn } from '@/lib/utils/cn';

export function SiteHeader({
  hiddenSections = [],
}: {
  hiddenSections?: readonly string[];
}) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const hiddenSet = new Set(hiddenSections);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen]);

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--rp-border-subtle)] bg-[var(--rp-header-bg)] backdrop-blur-sm">
      <Container className="flex h-16 items-center justify-between gap-3">
        <Link
          href="/"
          aria-label={`${SITE_CONFIG.name} — ${SITE_CONFIG.tagline}`}
          className="focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--rp-accent)]"
        >
          <BrandLogo variant="horizontal" size="md" showTagline />
        </Link>

        <nav className="hidden items-center gap-0.5 lg:flex" aria-label="Primary Navigation">
          {SITE_CONFIG.navigation
            .filter((item) => !hiddenSet.has(item.href))
            .map((item) => {
              const isActive =
                item.href === '/'
                  ? pathname === '/'
                  : pathname === item.href || pathname.startsWith(`${item.href}/`);

            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive ? 'page' : undefined}
                className={cn(
                  'rounded-md px-2.5 py-1.5 text-sm font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--rp-accent)]',
                  isActive
                    ? 'bg-[var(--rp-accent-soft)] text-[var(--rp-accent-ink)]'
                    : 'text-[var(--rp-text-secondary)] hover:bg-[var(--rp-bg-subtle)] hover:text-[var(--rp-text-primary)]'
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <Link
            href="/search"
            aria-label="Search REDIC PULSE"
            className={cn(
              'inline-flex h-8.5 items-center gap-1.5 rounded-md border px-2.5 font-mono text-[11px] font-medium transition-colors',
              pathname === '/search'
                ? 'border-[var(--rp-accent)] bg-[var(--rp-accent-soft)] text-[var(--rp-accent-ink)]'
                : 'border-[var(--rp-border-subtle)] bg-[var(--rp-bg-surface)] text-[var(--rp-text-secondary)] hover:border-[var(--rp-accent)] hover:text-[var(--rp-text-primary)]'
            )}
          >
            <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" aria-hidden="true">
              <circle cx="7" cy="7" r="4.5" stroke="currentColor" strokeWidth="1.4" />
              <path d="M10.5 10.5 14 14" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
            </svg>
            <span className="hidden sm:inline">SEARCH</span>
          </Link>

          <ThemeToggle />

          <MemberHeaderControls />

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav-drawer"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-md border border-[var(--rp-border-subtle)] bg-[var(--rp-bg-surface)] text-[var(--rp-text-primary)] transition-colors hover:border-[var(--rp-accent)] lg:hidden"
          >
            {mobileOpen ? (
              <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" aria-hidden="true">
                <path
                  d="M5 5l10 10M15 5L5 15"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                />
              </svg>
            ) : (
              <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" aria-hidden="true">
                <path
                  d="M3 5.5h14M3 10h14M3 14.5h14"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                />
              </svg>
            )}
          </button>
        </div>
      </Container>

      {/* Responsive Mobile Navigation Drawer (All 15 Public Routes) */}
      {mobileOpen ? (
        <div
          id="mobile-nav-drawer"
          className="max-h-[calc(100vh-4rem)] overflow-y-auto border-t border-[var(--rp-border-subtle)] bg-[var(--rp-bg-surface)] lg:hidden"
        >
          <Container className="space-y-4 py-5">
            <p className="px-2 font-mono text-[10px] tracking-[0.14em] text-[var(--rp-text-muted)] uppercase">
              All Sections &amp; Intelligence Desks
            </p>
            <div className="grid grid-cols-1 gap-1 sm:grid-cols-2">
              {SITE_CONFIG.allRoutes
                .filter((route) => !hiddenSet.has(route.href))
                .map((route) => (
                  <Link
                    key={route.href}
                    href={route.href}
                    onClick={() => setMobileOpen(false)}
                    className={cn(
                      'rounded-md px-2.5 py-2 text-sm font-medium transition-colors',
                      pathname === route.href
                        ? 'bg-[var(--rp-accent-soft)] text-[var(--rp-accent-ink)]'
                        : 'text-[var(--rp-text-primary)] hover:bg-[var(--rp-bg-subtle)]'
                    )}
                  >
                    {route.label}
                  </Link>
                ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--rp-border-subtle)] pt-3 text-xs">
              <Link
                href="/design-system"
                onClick={() => setMobileOpen(false)}
                className="font-mono text-[var(--rp-text-secondary)] hover:text-[var(--rp-accent-ink)]"
              >
                Design System
              </Link>
              <a
                href="/api/health"
                className="font-mono text-[var(--rp-text-secondary)] hover:text-[var(--rp-accent-ink)]"
              >
                /api/health
              </a>
              <a
                href="/index.html"
                className="font-mono text-[var(--rp-accent-ink)] hover:underline"
              >
                Standalone Showcase →
              </a>
            </div>
          </Container>
        </div>
      ) : null}
    </header>
  );
}
