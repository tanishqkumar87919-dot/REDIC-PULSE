import Link from 'next/link';
import { BrandLogo } from '@/components/brand/BrandLogo';
import { Container } from '@/components/ui/Container';
import { SITE_CONFIG } from '@/config/site';
import { INTELLIGENCE_VERTICALS } from '@/config/verticals';

export function SiteFooter() {
  return (
    <footer className="border-t border-[var(--rp-border-subtle)] bg-[var(--rp-bg-surface)] py-12">
      <Container className="space-y-10">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          {/* Column 1: Brand Identity */}
          <div className="space-y-4 lg:col-span-1">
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

          {/* Column 2: Markets, Business & Policy */}
          <div className="space-y-3">
            <h3 className="font-mono text-[11px] font-medium tracking-[0.14em] text-[var(--rp-text-muted)] uppercase">
              Intelligence Verticals (01–04)
            </h3>
            <ul className="space-y-2 text-xs">
              {INTELLIGENCE_VERTICALS.slice(0, 4).map((vertical) => (
                <li key={vertical.slug}>
                  <Link
                    href={`/verticals/${vertical.slug}`}
                    className="text-[var(--rp-text-secondary)] transition-colors hover:text-[var(--rp-accent-ink)]"
                  >
                    {vertical.code} · {vertical.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 3: Launches, Developers & Research */}
          <div className="space-y-3">
            <h3 className="font-mono text-[11px] font-medium tracking-[0.14em] text-[var(--rp-text-muted)] uppercase">
              Intelligence Verticals (05–07)
            </h3>
            <ul className="space-y-2 text-xs">
              {INTELLIGENCE_VERTICALS.slice(4).map((vertical) => (
                <li key={vertical.slug}>
                  <Link
                    href={`/verticals/${vertical.slug}`}
                    className="text-[var(--rp-text-secondary)] transition-colors hover:text-[var(--rp-accent-ink)]"
                  >
                    {vertical.code} · {vertical.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 4: Platform & Design System */}
          <div className="space-y-3">
            <h3 className="font-mono text-[11px] font-medium tracking-[0.14em] text-[var(--rp-text-muted)] uppercase">
              Platform Architecture
            </h3>
            <ul className="space-y-2 text-xs">
              <li>
                <Link
                  href="/#sequence"
                  className="text-[var(--rp-text-secondary)] transition-colors hover:text-[var(--rp-accent-ink)]"
                >
                  Spatial Scroll Sequence
                </Link>
              </li>
              <li>
                <Link
                  href="/design-system"
                  className="text-[var(--rp-text-secondary)] transition-colors hover:text-[var(--rp-accent-ink)]"
                >
                  Brand &amp; UI Design System
                </Link>
              </li>
              <li>
                <a
                  href="/api/health"
                  className="text-[var(--rp-text-secondary)] transition-colors hover:text-[var(--rp-accent-ink)]"
                >
                  System Health Endpoint
                </a>
              </li>
              <li>
                <a
                  href="/index.html"
                  className="text-[var(--rp-text-secondary)] transition-colors hover:text-[var(--rp-accent-ink)]"
                >
                  Standalone Static Showcase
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
