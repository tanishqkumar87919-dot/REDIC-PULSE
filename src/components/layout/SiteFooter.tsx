import Link from 'next/link';
import { BrandLogo } from '@/components/brand/BrandLogo';
import { Container } from '@/components/ui/Container';
import { SITE_CONFIG } from '@/config/site';

export function SiteFooter() {
  return (
    <footer className="border-t-2 border-[var(--rp-text-primary)] bg-[var(--rp-bg-surface)] py-12 sm:py-14">
      <Container className="space-y-10">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-12">
          {/* Column 1: Publication Identity */}
          <div className="space-y-4 lg:col-span-4">
            <Link href="/" className="inline-block">
              <BrandLogo variant="stacked" size="md" showTagline />
            </Link>
            <p className="max-w-sm text-xs leading-relaxed text-[var(--rp-text-secondary)]">
              {SITE_CONFIG.description}
            </p>
            <p className="inline-block border-t border-[var(--rp-border-subtle)] pt-2 font-mono text-[10px] tracking-[0.14em] text-[var(--rp-text-muted)] uppercase">
              {SITE_CONFIG.regionFocus}
            </p>
          </div>

          {/* Column 2: News & Markets */}
          <div className="space-y-3 lg:col-span-3">
            <h3 className="border-b border-[var(--rp-border-subtle)] pb-2 font-display text-xs font-semibold tracking-[0.06em] text-[var(--rp-text-primary)] uppercase">
              News &amp; Markets
            </h3>
            <ul className="space-y-2 text-xs">
              <li>
                <Link href="/news" className="text-[var(--rp-text-secondary)] hover:text-[var(--rp-accent-ink)] hover:underline">
                  Latest News Wire
                </Link>
              </li>
              <li>
                <Link href="/business" className="text-[var(--rp-text-secondary)] hover:text-[var(--rp-accent-ink)] hover:underline">
                  Business &amp; Startups
                </Link>
              </li>
              <li>
                <Link href="/markets" className="text-[var(--rp-text-secondary)] hover:text-[var(--rp-accent-ink)] hover:underline">
                  Stock Market &amp; IPOs
                </Link>
              </li>
              <li>
                <Link href="/technology" className="text-[var(--rp-text-secondary)] hover:text-[var(--rp-accent-ink)] hover:underline">
                  Technology &amp; AI
                </Link>
              </li>
              <li>
                <Link href="/government" className="text-[var(--rp-text-secondary)] hover:text-[var(--rp-accent-ink)] hover:underline">
                  Government &amp; Policies
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 3: Research & Ecosystem */}
          <div className="space-y-3 lg:col-span-3">
            <h3 className="border-b border-[var(--rp-border-subtle)] pb-2 font-display text-xs font-semibold tracking-[0.06em] text-[var(--rp-text-primary)] uppercase">
              Research &amp; Ecosystem
            </h3>
            <ul className="space-y-2 text-xs">
              <li>
                <Link href="/upcoming" className="text-[var(--rp-text-secondary)] hover:text-[var(--rp-accent-ink)] hover:underline">
                  Upcoming Launches
                </Link>
              </li>
              <li>
                <Link href="/developers" className="text-[var(--rp-text-secondary)] hover:text-[var(--rp-accent-ink)] hover:underline">
                  Developer Hub
                </Link>
              </li>
              <li>
                <Link href="/future" className="text-[var(--rp-text-secondary)] hover:text-[var(--rp-accent-ink)] hover:underline">
                  Future Markets
                </Link>
              </li>
              <li>
                <Link href="/research" className="text-[var(--rp-text-secondary)] hover:text-[var(--rp-accent-ink)] hover:underline">
                  Industry Research Reports
                </Link>
              </li>
              <li>
                <Link href="/search" className="text-[var(--rp-text-secondary)] hover:text-[var(--rp-accent-ink)] hover:underline">
                  Search Intelligence Archive
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 4: Organization & Reader Account */}
          <div className="space-y-3 lg:col-span-2">
            <h3 className="border-b border-[var(--rp-border-subtle)] pb-2 font-display text-xs font-semibold tracking-[0.06em] text-[var(--rp-text-primary)] uppercase">
              Publication
            </h3>
            <ul className="space-y-2 text-xs">
              <li>
                <Link href="/about" className="text-[var(--rp-text-secondary)] hover:text-[var(--rp-accent-ink)] hover:underline">
                  About Us
                </Link>
              </li>
              <li>
                <Link href="/contact" className="text-[var(--rp-text-secondary)] hover:text-[var(--rp-accent-ink)] hover:underline">
                  Contact Newsroom
                </Link>
              </li>
              <li>
                <Link href="/newsletter" className="text-[var(--rp-text-secondary)] hover:text-[var(--rp-accent-ink)] hover:underline">
                  Newsletter Briefings
                </Link>
              </li>
              <li>
                <Link href="/profile" className="text-[var(--rp-text-secondary)] hover:text-[var(--rp-accent-ink)] hover:underline">
                  Member Profile
                </Link>
              </li>
              <li>
                <Link href="/bookmarks" className="text-[var(--rp-text-secondary)] hover:text-[var(--rp-accent-ink)] hover:underline">
                  Bookmarks &amp; History
                </Link>
              </li>
              <li>
                <Link href="/notifications" className="text-[var(--rp-text-secondary)] hover:text-[var(--rp-accent-ink)] hover:underline">
                  Alerts Inbox
                </Link>
              </li>
              <li>
                <Link href="/login" className="text-[var(--rp-text-secondary)] hover:text-[var(--rp-accent-ink)] hover:underline">
                  Sign In / Register
                </Link>
              </li>
              <li>
                <Link href="/design-system" className="text-[var(--rp-text-secondary)] hover:text-[var(--rp-accent-ink)] hover:underline">
                  Editorial Design System
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="flex flex-col items-start justify-between gap-3 border-t border-[var(--rp-border-subtle)] pt-6 sm:flex-row sm:items-center">
          <p className="font-mono text-[11px] text-[var(--rp-text-muted)]">
            © {new Date().getFullYear()} {SITE_CONFIG.name}. {SITE_CONFIG.tagline}
          </p>
          <div className="flex flex-wrap items-center gap-4 font-mono text-[11px] text-[var(--rp-text-muted)]">
            <a href="/api/health" className="hover:text-[var(--rp-text-primary)] hover:underline">
              System Health
            </a>
            <a href="/api/db-status" className="hover:text-[var(--rp-text-primary)] hover:underline">
              Database Status
            </a>
            <Link href="/sitemap.xml" className="hover:text-[var(--rp-text-primary)] hover:underline">
              XML Sitemap
            </Link>
          </div>
        </div>
      </Container>
    </footer>
  );
}
