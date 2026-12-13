import Link from 'next/link';
import { BrandLogo } from '@/components/brand/BrandLogo';
import { Container } from '@/components/ui/Container';
import { SITE_CONFIG } from '@/config/site';

export function SiteFooter() {
  return (
    <footer className="border-t-2 border-[#F5C518] bg-[#171717] py-12 text-white sm:py-14">
      <Container className="space-y-10">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-12">
          {/* Column 1: Publication Identity */}
          <div className="space-y-4 lg:col-span-4">
            <Link href="/" className="inline-block">
              <BrandLogo variant="stacked" tone="dark-surface" size="md" showTagline />
            </Link>
            <p className="max-w-sm text-xs leading-relaxed text-[#E5E2D8]">
              {SITE_CONFIG.description}
            </p>
            <p className="inline-block border-t border-[#2E2E2B] pt-2 font-mono text-[10px] tracking-[0.14em] text-[#A3A198] uppercase">
              {SITE_CONFIG.regionFocus}
            </p>
          </div>

          {/* Column 2: News & Markets */}
          <div className="space-y-3 lg:col-span-3">
            <h3 className="border-b border-[#2E2E2B] pb-2 font-display text-xs font-semibold tracking-[0.06em] text-[#F5C518] uppercase">
              News &amp; Markets
            </h3>
            <ul className="space-y-2 text-xs">
              <li>
                <Link href="/news" className="text-[#FFD84D] transition-colors hover:text-[#F5C518] hover:underline">
                  Latest News Wire
                </Link>
              </li>
              <li>
                <Link href="/business" className="text-[#FFD84D] transition-colors hover:text-[#F5C518] hover:underline">
                  Business &amp; Startups
                </Link>
              </li>
              <li>
                <Link href="/markets" className="text-[#FFD84D] transition-colors hover:text-[#F5C518] hover:underline">
                  Stock Market &amp; IPOs
                </Link>
              </li>
              <li>
                <Link href="/technology" className="text-[#FFD84D] transition-colors hover:text-[#F5C518] hover:underline">
                  Technology &amp; AI
                </Link>
              </li>
              <li>
                <Link href="/government" className="text-[#FFD84D] transition-colors hover:text-[#F5C518] hover:underline">
                  Government &amp; Policies
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 3: Research & Ecosystem */}
          <div className="space-y-3 lg:col-span-3">
            <h3 className="border-b border-[#2E2E2B] pb-2 font-display text-xs font-semibold tracking-[0.06em] text-[#F5C518] uppercase">
              Research &amp; Ecosystem
            </h3>
            <ul className="space-y-2 text-xs">
              <li>
                <Link href="/upcoming" className="text-[#FFD84D] transition-colors hover:text-[#F5C518] hover:underline">
                  Upcoming Launches
                </Link>
              </li>
              <li>
                <Link href="/developers" className="text-[#FFD84D] transition-colors hover:text-[#F5C518] hover:underline">
                  Developer Hub
                </Link>
              </li>
              <li>
                <Link href="/future" className="text-[#FFD84D] transition-colors hover:text-[#F5C518] hover:underline">
                  Future Markets
                </Link>
              </li>
              <li>
                <Link href="/research" className="text-[#FFD84D] transition-colors hover:text-[#F5C518] hover:underline">
                  Industry Research Reports
                </Link>
              </li>
              <li>
                <Link href="/search" className="text-[#FFD84D] transition-colors hover:text-[#F5C518] hover:underline">
                  Search Intelligence Archive
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 4: Organization & Reader Account */}
          <div className="space-y-3 lg:col-span-2">
            <h3 className="border-b border-[#2E2E2B] pb-2 font-display text-xs font-semibold tracking-[0.06em] text-[#F5C518] uppercase">
              Publication
            </h3>
            <ul className="space-y-2 text-xs">
              <li>
                <Link href="/about" className="text-[#FFD84D] transition-colors hover:text-[#F5C518] hover:underline">
                  About Us
                </Link>
              </li>
              <li>
                <Link href="/contact" className="text-[#FFD84D] transition-colors hover:text-[#F5C518] hover:underline">
                  Contact Newsroom
                </Link>
              </li>
              <li>
                <Link href="/newsletter" className="text-[#FFD84D] transition-colors hover:text-[#F5C518] hover:underline">
                  Newsletter Briefings
                </Link>
              </li>
              <li>
                <Link href="/profile" className="text-[#FFD84D] transition-colors hover:text-[#F5C518] hover:underline">
                  Member Profile
                </Link>
              </li>
              <li>
                <Link href="/bookmarks" className="text-[#FFD84D] transition-colors hover:text-[#F5C518] hover:underline">
                  Bookmarks &amp; History
                </Link>
              </li>
              <li>
                <Link href="/notifications" className="text-[#FFD84D] transition-colors hover:text-[#F5C518] hover:underline">
                  Alerts Inbox
                </Link>
              </li>
              <li>
                <Link href="/login" className="text-[#FFD84D] transition-colors hover:text-[#F5C518] hover:underline">
                  Sign In / Register
                </Link>
              </li>
              <li>
                <Link href="/design-system" className="text-[#FFD84D] transition-colors hover:text-[#F5C518] hover:underline">
                  Editorial Design System
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="flex flex-col items-start justify-between gap-3 border-t border-[#2E2E2B] pt-6 sm:flex-row sm:items-center">
          <p className="font-mono text-[11px] text-white">
            © {new Date().getFullYear()} {SITE_CONFIG.name}. {SITE_CONFIG.tagline}
          </p>
          <div className="flex flex-wrap items-center gap-4 font-mono text-[11px]">
            <a href="/api/health" className="text-[#FFD84D] hover:text-[#F5C518] hover:underline">
              System Health
            </a>
            <a href="/api/db-status" className="text-[#FFD84D] hover:text-[#F5C518] hover:underline">
              Database Status
            </a>
            <Link href="/sitemap.xml" className="text-[#FFD84D] hover:text-[#F5C518] hover:underline">
              XML Sitemap
            </Link>
          </div>
        </div>
      </Container>
    </footer>
  );
}
