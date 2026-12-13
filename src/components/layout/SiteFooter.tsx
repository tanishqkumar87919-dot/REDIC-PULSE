import Link from 'next/link';
import { BrandLogo } from '@/components/brand/BrandLogo';
import { Container } from '@/components/ui/Container';
import { SITE_CONFIG } from '@/config/site';

export function SiteFooter() {
  return (
    <footer className="border-t border-[var(--rp-border-subtle)] bg-[var(--rp-bg-surface)] py-12">
      <Container className="space-y-10">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          {/* Column 1: Brand Identity */}
          <div className="space-y-4">
            <Link href="/" className="inline-block">
              <BrandLogo variant="stacked" size="md" showTagline />
            </Link>
            <p className="text-xs leading-relaxed text-[var(--rp-text-muted)]">
              {SITE_CONFIG.description}
            </p>
            <p className="font-mono text-[11px] tracking-wider text-[var(--rp-text-secondary)] uppercase">
              {SITE_CONFIG.regionFocus}
            </p>
          </div>

          {/* Column 2: News & Core Markets */}
          <div className="space-y-3">
            <h3 className="font-mono text-[11px] font-medium tracking-[0.14em] text-[var(--rp-text-muted)] uppercase">
              News &amp; Markets
            </h3>
            <ul className="space-y-2 text-xs">
              <li>
                <Link href="/news" className="text-[var(--rp-text-secondary)] hover:text-[var(--rp-accent-ink)]">
                  Latest News
                </Link>
              </li>
              <li>
                <Link href="/business" className="text-[var(--rp-text-secondary)] hover:text-[var(--rp-accent-ink)]">
                  Business &amp; Startups
                </Link>
              </li>
              <li>
                <Link href="/markets" className="text-[var(--rp-text-secondary)] hover:text-[var(--rp-accent-ink)]">
                  Stock Market
                </Link>
              </li>
              <li>
                <Link href="/technology" className="text-[var(--rp-text-secondary)] hover:text-[var(--rp-accent-ink)]">
                  Technology
                </Link>
              </li>
              <li>
                <Link href="/government" className="text-[var(--rp-text-secondary)] hover:text-[var(--rp-accent-ink)]">
                  Government &amp; Policies
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 3: Future & Ecosystem Desks */}
          <div className="space-y-3">
            <h3 className="font-mono text-[11px] font-medium tracking-[0.14em] text-[var(--rp-text-muted)] uppercase">
              Ecosystem &amp; Research
            </h3>
            <ul className="space-y-2 text-xs">
              <li>
                <Link href="/upcoming" className="text-[var(--rp-text-secondary)] hover:text-[var(--rp-accent-ink)]">
                  Upcoming Launches
                </Link>
              </li>
              <li>
                <Link href="/developers" className="text-[var(--rp-text-secondary)] hover:text-[var(--rp-accent-ink)]">
                  Developer Hub
                </Link>
              </li>
              <li>
                <Link href="/future" className="text-[var(--rp-text-secondary)] hover:text-[var(--rp-accent-ink)]">
                  Future Markets
                </Link>
              </li>
              <li>
                <Link href="/research" className="text-[var(--rp-text-secondary)] hover:text-[var(--rp-accent-ink)]">
                  Industry Research
                </Link>
              </li>
              <li>
                <Link href="/search" className="text-[var(--rp-text-secondary)] hover:text-[var(--rp-accent-ink)]">
                  Search Intelligence
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 4: Organization & Platform */}
          <div className="space-y-3">
            <h3 className="font-mono text-[11px] font-medium tracking-[0.14em] text-[var(--rp-text-muted)] uppercase">
              Organization &amp; Platform
            </h3>
            <ul className="space-y-2 text-xs">
              <li>
                <Link href="/about" className="text-[var(--rp-text-secondary)] hover:text-[var(--rp-accent-ink)]">
                  About Us
                </Link>
              </li>
              <li>
                <Link href="/contact" className="text-[var(--rp-text-secondary)] hover:text-[var(--rp-accent-ink)]">
                  Contact Us
                </Link>
              </li>
              <li>
                <Link href="/newsletter" className="text-[var(--rp-text-secondary)] hover:text-[var(--rp-accent-ink)]">
                  Newsletter
                </Link>
              </li>
              <li>
                <Link href="/profile" className="text-[var(--rp-text-secondary)] hover:text-[var(--rp-accent-ink)]">
                  Member Profile &amp; Feed
                </Link>
              </li>
              <li>
                <Link href="/bookmarks" className="text-[var(--rp-text-secondary)] hover:text-[var(--rp-accent-ink)]">
                  Bookmarks &amp; History
                </Link>
              </li>
              <li>
                <Link href="/notifications" className="text-[var(--rp-text-secondary)] hover:text-[var(--rp-accent-ink)]">
                  Notifications
                </Link>
              </li>
              <li>
                <Link href="/login" className="text-[var(--rp-text-secondary)] hover:text-[var(--rp-accent-ink)]">
                  Sign In / Register
                </Link>
              </li>
              <li>
                <Link href="/design-system" className="text-[var(--rp-text-secondary)] hover:text-[var(--rp-accent-ink)]">
                  Visual Design System
                </Link>
              </li>
              <li>
                <a href="/api/db-status" className="text-[var(--rp-text-secondary)] hover:text-[var(--rp-accent-ink)]">
                  Database Status
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="flex flex-col items-start justify-between gap-3 border-t border-[var(--rp-border-subtle)] pt-6 sm:flex-row sm:items-center">
          <p className="font-mono text-[11px] text-[var(--rp-text-muted)]">
            © {new Date().getFullYear()} {SITE_CONFIG.name}. {SITE_CONFIG.tagline}
          </p>
          <p className="font-mono text-[11px] text-[var(--rp-text-muted)]">
            {SITE_CONFIG.phase}
          </p>
        </div>
      </Container>
    </footer>
  );
}
