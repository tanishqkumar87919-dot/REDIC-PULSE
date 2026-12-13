import type { Metadata } from 'next';
import Link from 'next/link';
import { BrandLogo } from '@/components/brand/BrandLogo';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { Container } from '@/components/ui/Container';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { SITE_CONFIG } from '@/config/site';
import { buildPublicPageMetadata } from '@/lib/seo/structured-data';

export const metadata: Metadata = buildPublicPageMetadata({
  title: 'About Us',
  description:
    'About REDIC PULSE — Stay Informed. Stay Ahead. India-focused news, capital markets, technology, policy, and research intelligence.',
  path: '/about',
});

const DESK_LINKS = [
  { code: '01', name: 'Business & Startups', href: '/business', desc: 'Venture funding, corporate strategy, M&A, and founder execution.' },
  { code: '02', name: 'Stock Markets & Financial Updates', href: '/markets', desc: 'NSE/BSE telemetry, RBI policy, fixed income, and IPO tracking.' },
  { code: '03', name: 'Technology & AI Developments', href: '/technology', desc: 'Foundational models, sovereign GPU clusters, and enterprise silicon.' },
  { code: '04', name: 'Government Schemes & Policies', href: '/government', desc: 'Union budgets, PLI manufacturing incentives, and regulatory circulars.' },
  { code: '05', name: 'Upcoming Launches & Projects', href: '/upcoming', desc: 'Logistics corridors, flagship real estate, EV networks, and infrastructure.' },
  { code: '06', name: 'Developer Ecosystem & Open Source', href: '/developers', desc: 'Open-source toolchains, ONDC/UPI protocols, and engineering benchmarks.' },
  { code: '07', name: 'Future Markets & Industry Research', href: '/future', desc: 'Clean energy storage, space-tech, defense, and sector reports.' },
] as const;

export default function AboutPage() {
  return (
    <Container className="space-y-14 py-12 sm:py-16">
      <div className="flex flex-col items-start gap-5 border-b border-[var(--rp-border-strong)] pb-10">
        <Badge variant="electric">ABOUT REDIC PULSE</Badge>
        <BrandLogo variant="horizontal" size="lg" showTagline />
        <h1 className="max-w-4xl font-display text-3xl leading-[1.12] font-bold tracking-[-0.025em] text-[var(--rp-text-primary)] sm:text-[2.85rem]">
          Built for Clarity Across India&apos;s Markets, Technology &amp; Policy
        </h1>
        <p className="max-w-3xl text-base leading-relaxed text-[var(--rp-text-secondary)]">
          {SITE_CONFIG.description} Every brief is structured around verifiable primary filings,
          transparent source attribution, and crisp visual hierarchy.
        </p>
        <div className="flex flex-wrap gap-3 pt-1">
          <Button href="/news" variant="primary">
            Read Latest News
          </Button>
          <Button href="/contact" variant="outline">
            Contact Editorial Desk
          </Button>
        </div>
      </div>

      <section className="space-y-6">
        <SectionHeading
          eyebrow="EDITORIAL PILLARS"
          title="Seven Specialized Intelligence Desks"
          description="Dedicated sections connecting breaking coverage with structured databases."
        />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {DESK_LINKS.map((desk) => (
            <Card key={desk.href}>
              <CardHeader className="flex items-center justify-between">
                <span className="font-mono text-xs text-[var(--rp-text-muted)]">
                  DESK {desk.code}
                </span>
                <Link
                  href={desk.href}
                  className="font-mono text-xs text-[var(--rp-accent-ink)] hover:underline"
                >
                  Open →
                </Link>
              </CardHeader>
              <CardBody className="space-y-2">
                <h2 className="font-editorial text-lg font-semibold text-[var(--rp-text-primary)]">
                  {desk.name}
                </h2>
                <p className="text-sm text-[var(--rp-text-secondary)]">{desk.desc}</p>
              </CardBody>
            </Card>
          ))}
        </div>
      </section>
    </Container>
  );
}
