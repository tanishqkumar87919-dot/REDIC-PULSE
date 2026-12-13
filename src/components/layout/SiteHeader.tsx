'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { BrandLogo } from '@/components/brand/BrandLogo';
import { ThemeToggle } from '@/components/theme/ThemeToggle';
import { Container } from '@/components/ui/Container';
import { SITE_CONFIG } from '@/config/site';
import { INTELLIGENCE_VERTICALS } from '@/config/verticals';
import { cn } from '@/lib/utils/cn';

export function SiteHeader() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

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
      <Container className="flex h-16 items-center justify-between gap-4">
        <Link
          href="/"
          aria-label={`${SITE_CONFIG.name} — ${SITE_CONFIG.tagline}`}
          className="focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--rp-accent)]"
        >
          <BrandLogo variant="horizontal" size="md" showTagline />
        </Link>

        <nav className="hidden items-center gap-1 lg:flex" aria-label="Primary Navigation">
          {SITE_CONFIG.navigation.map((item) => {
            const baseHref = item.href.split('#')[0] || '/';
            const isActive =
              item.href === '/design-system'
                ? pathname === '/design-system'
                : item.href.startsWith('/verticals/')
                  ? pathname === item.href
                  : pathname === '/' && item.href === '/#sequence';

            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive ? 'page' : undefined}
                className={cn(
                  'rounded-md px-3 py-1.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--rp-accent)]',
                  isActive
                    ? 'bg-[var(--rp-accent-soft)] text-[var(--rp-accent-ink)]'
                    : 'text-[var(--rp-text-secondary)] hover:bg-[var(--rp-bg-subtle)] hover:text-[var(--rp-text-primary)]'
                )}
                data-base-route={baseHref}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <ThemeToggle />

          <a
            href="/api/health"
            className="hidden rounded-md border border-[var(--rp-border-subtle)] bg-[var(--rp-bg-surface)] px-2.5 py-1.5 font-mono text-[11px] text-[var(--rp-text-secondary)] transition-colors hover:border-[var(--rp-accent)] hover:text-[var(--rp-text-primary)] sm:inline-flex"
          >
            /api/health
          </a>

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

      {/* Responsive Mobile Navigation Drawer */}
      {mobileOpen ? (
        <div
          id="mobile-nav-drawer"
          className="border-t border-[var(--rp-border-subtle)] bg-[var(--rp-bg-surface)] lg:hidden"
        >
          <Container className="space-y-5 py-5">
            <div className="space-y-1">
              <p className="px-2 font-mono text-[10px] tracking-[0.14em] text-[var(--rp-text-muted)] uppercase">
                Navigation
              </p>
              <div className="grid gap-1">
                {SITE_CONFIG.navigation.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className="rounded-md px-2.5 py-2 text-sm font-medium text-[var(--rp-text-primary)] hover:bg-[var(--rp-bg-subtle)]"
                  >
                    {item.label}
                  </Link>
                ))}
              </div>
            </div>

            <div className="space-y-2 border-t border-[var(--rp-border-subtle)] pt-4">
              <p className="px-2 font-mono text-[10px] tracking-[0.14em] text-[var(--rp-text-muted)] uppercase">
                7 Intelligence Verticals
              </p>
              <div className="grid grid-cols-1 gap-1 sm:grid-cols-2">
                {INTELLIGENCE_VERTICALS.map((vertical) => (
                  <Link
                    key={vertical.slug}
                    href={`/verticals/${vertical.slug}`}
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center justify-between rounded-md px-2.5 py-1.5 text-xs text-[var(--rp-text-secondary)] hover:bg-[var(--rp-bg-subtle)] hover:text-[var(--rp-text-primary)]"
                  >
                    <span>{vertical.name}</span>
                    <span className="font-mono text-[10px] text-[var(--rp-text-muted)]">
                      {vertical.code}
                    </span>
                  </Link>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-[var(--rp-border-subtle)] pt-3 text-xs">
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
