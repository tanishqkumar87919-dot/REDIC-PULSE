'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { BrandLogo } from '@/components/brand/BrandLogo';
import { MemberHeaderControls } from '@/components/layout/MemberHeaderControls';
import { ThemeToggle } from '@/components/theme/ThemeToggle';
import { Container } from '@/components/ui/Container';
import { SITE_CONFIG } from '@/config/site';
import { cn } from '@/lib/utils/cn';

const SECONDARY_DESKS = [
  { label: 'Upcoming Launches', href: '/upcoming', desc: 'Verified tech & infrastructure rollouts' },
  { label: 'Developer Hub', href: '/developers', desc: 'Open-source repos, DPI APIs & releases' },
  { label: 'Future Markets', href: '/future', desc: '10 structural 9-section sector dossiers' },
  { label: 'About REDIC PULSE', href: '/about', desc: 'Editorial charter & governance desks' },
  { label: 'Contact Editorial Desk', href: '/contact', desc: 'Tips, licensing & corrections' },
  { label: 'Briefing Newsletter', href: '/newsletter', desc: 'Daily morning & close dispatches' },
] as const;

export function SiteHeader({
  hiddenSections = [],
}: {
  hiddenSections?: readonly string[];
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [desksOpen, setDesksOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [headerQuery, setHeaderQuery] = useState('');
  const desksRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const hiddenSet = new Set(hiddenSections);

  useEffect(() => {
    setMobileOpen(false);
    setDesksOpen(false);
    setSearchOpen(false);
  }, [pathname]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileOpen(false);
        setDesksOpen(false);
        setSearchOpen(false);
      }
    };
    const onPointerDown = (e: PointerEvent) => {
      if (desksRef.current && !desksRef.current.contains(e.target as Node)) {
        setDesksOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('pointerdown', onPointerDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('pointerdown', onPointerDown);
    };
  }, []);

  useEffect(() => {
    if (searchOpen) {
      searchInputRef.current?.focus();
    }
  }, [searchOpen]);

  const handleHeaderSearch = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmed = headerQuery.trim();
    setSearchOpen(false);
    router.push(trimmed ? `/search?q=${encodeURIComponent(trimmed)}` : '/search');
  };

  const visibleSecondaryDesks = SECONDARY_DESKS.filter((item) => !hiddenSet.has(item.href));

  return (
    <header className="sticky top-0 z-40 border-b border-[#2B2B29] bg-[#111111] text-white">
      <Container className="flex h-16 items-center justify-between gap-3">
        <Link
          href="/"
          aria-label={`${SITE_CONFIG.name} — ${SITE_CONFIG.tagline}`}
          className="shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#F5C518]"
        >
          <BrandLogo variant="horizontal" tone="dark-surface" size="md" showTagline />
        </Link>

        <nav className="hidden items-center gap-1 lg:flex" aria-label="Primary Navigation">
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
                    'relative inline-flex h-16 items-center border-b-2 px-2.5 font-display text-[13px] font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F5C518]',
                    isActive
                      ? 'border-[#F5C518] font-semibold text-[#FFD84D]'
                      : 'border-transparent text-white hover:border-[#FFD84D] hover:text-[#FFD84D]'
                  )}
                >
                  {item.label}
                </Link>
              );
            })}

          {visibleSecondaryDesks.length > 0 ? (
            <div ref={desksRef} className="relative">
              <button
                type="button"
                aria-expanded={desksOpen}
                aria-haspopup="true"
                onClick={() => setDesksOpen((prev) => !prev)}
                className={cn(
                  'inline-flex h-16 cursor-pointer items-center gap-1 border-b-2 px-2.5 font-display text-[13px] font-medium whitespace-nowrap transition-colors',
                  visibleSecondaryDesks.some((d) => pathname.startsWith(d.href))
                    ? 'border-[#F5C518] font-semibold text-[#FFD84D]'
                    : 'border-transparent text-white hover:border-[#FFD84D] hover:text-[#FFD84D]'
                )}
              >
                <span>Desks</span>
                <span className="text-[10px] text-[#FFD84D] opacity-85" aria-hidden="true">
                  {desksOpen ? '▲' : '▼'}
                </span>
              </button>

              {desksOpen ? (
                <div
                  role="menu"
                  aria-label="Additional Editorial Desks"
                  className="absolute top-[calc(100%-1px)] right-0 z-50 w-72 border border-[#3A3A38] bg-[#171717] p-2 shadow-lg"
                >
                  {visibleSecondaryDesks.map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      role="menuitem"
                      onClick={() => setDesksOpen(false)}
                      className={cn(
                        'block border-b border-[#2B2B29] px-3 py-2.5 last:border-b-0 transition-colors',
                        pathname.startsWith(item.href)
                          ? 'bg-[#222222] text-[#FFD84D]'
                          : 'hover:bg-[#222222]'
                      )}
                    >
                      <span className="block font-display text-xs font-semibold text-white">
                        {item.label}
                      </span>
                      <span className="block text-[11px] text-[#A3A198]">
                        {item.desc}
                      </span>
                    </Link>
                  ))}
                </div>
              ) : null}
            </div>
          ) : null}
        </nav>

        <div className="flex items-center gap-1.5 sm:gap-2">
          {searchOpen ? (
            <form onSubmit={handleHeaderSearch} className="hidden items-center gap-1 sm:flex">
              <label htmlFor="header-quick-search" className="sr-only">
                Search intelligence archive
              </label>
              <input
                ref={searchInputRef}
                id="header-quick-search"
                type="search"
                value={headerQuery}
                onChange={(e) => setHeaderQuery(e.target.value)}
                placeholder="Search ticker, policy, topic…"
                className="h-8 w-44 rounded-[2px] border border-[#4A4A46] bg-[#171717] px-2.5 text-xs text-white placeholder:text-[#9E9C94] focus:border-[#F5C518] focus:outline-none xl:w-56"
              />
              <button
                type="submit"
                className="inline-flex h-8 cursor-pointer items-center rounded-[2px] bg-[#F5C518] px-2.5 font-mono text-[10px] font-semibold tracking-[0.06em] text-[#111111] uppercase transition-colors hover:bg-[#DDA80E]"
              >
                Go
              </button>
              <button
                type="button"
                aria-label="Close quick search"
                onClick={() => setSearchOpen(false)}
                className="inline-flex h-8 w-7 cursor-pointer items-center justify-center rounded-[2px] border border-[#3A3A38] bg-[#222222] text-xs text-[#A3A198] hover:border-[#F5C518] hover:text-white"
              >
                ×
              </button>
            </form>
          ) : (
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search REDIC PULSE"
              className={cn(
                'inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-[2px] border px-2.5 font-mono text-[10px] font-medium tracking-[0.06em] uppercase transition-colors',
                pathname === '/search'
                  ? 'border-[#F5C518] bg-[#222222] text-[#FFD84D]'
                  : 'border-[#3A3A38] bg-[#222222] text-white hover:border-[#F5C518] hover:text-[#FFD84D]'
              )}
            >
              <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" aria-hidden="true">
                <circle cx="7" cy="7" r="4.5" stroke="currentColor" strokeWidth="1.4" />
                <path d="M10.5 10.5 14 14" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
              </svg>
              <span className="hidden sm:inline">Search</span>
            </button>
          )}

          <ThemeToggle surface="dark" />

          <MemberHeaderControls />

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav-drawer"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[2px] border border-[#3A3A38] bg-[#222222] text-white transition-colors hover:border-[#F5C518] hover:text-[#FFD84D] lg:hidden"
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
          className="max-h-[calc(100vh-4rem)] overflow-y-auto border-t border-[#2B2B29] bg-[#171717] text-white lg:hidden"
        >
          <Container className="space-y-4 py-5">
            <form onSubmit={handleHeaderSearch} className="flex gap-2">
              <label htmlFor="mobile-drawer-search" className="sr-only">
                Search intelligence archive
              </label>
              <input
                id="mobile-drawer-search"
                type="search"
                value={headerQuery}
                onChange={(e) => setHeaderQuery(e.target.value)}
                placeholder="Search REDIC PULSE…"
                className="h-9 flex-1 rounded-[2px] border border-[#3A3A38] bg-[#111111] px-3 text-sm text-white placeholder:text-[#9E9C94] focus:border-[#F5C518] focus:outline-none"
              />
              <button
                type="submit"
                className="h-9 cursor-pointer rounded-[2px] bg-[#F5C518] px-3.5 font-display text-xs font-semibold text-[#111111] transition-colors hover:bg-[#DDA80E]"
              >
                Search
              </button>
            </form>

            <p className="px-1 font-mono text-[10px] tracking-[0.14em] text-[#FFD84D] uppercase">
              Publication Desks &amp; Reader Services
            </p>
            <div className="grid grid-cols-1 gap-px border border-[#2B2B29] bg-[#2B2B29] sm:grid-cols-2">
              {SITE_CONFIG.allRoutes
                .filter((route) => !hiddenSet.has(route.href))
                .map((route) => (
                  <Link
                    key={route.href}
                    href={route.href}
                    onClick={() => setMobileOpen(false)}
                    className={cn(
                      'px-3 py-2.5 font-display text-sm font-medium transition-colors',
                      pathname === route.href
                        ? 'bg-[#222222] font-semibold text-[#FFD84D]'
                        : 'bg-[#171717] text-white hover:bg-[#222222] hover:text-[#FFD84D]'
                    )}
                  >
                    {route.label}
                  </Link>
                ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#2B2B29] pt-3 text-xs">
              <Link
                href="/design-system"
                onClick={() => setMobileOpen(false)}
                className="font-mono text-[#E5E2D8] hover:text-[#FFD84D] hover:underline"
              >
                Editorial Style Guide
              </Link>
              <a
                href="/api/health"
                className="font-mono text-[#E5E2D8] hover:text-[#FFD84D] hover:underline"
              >
                /api/health
              </a>
              <a
                href="/index.html"
                className="font-mono text-[#FFD84D] hover:underline"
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
