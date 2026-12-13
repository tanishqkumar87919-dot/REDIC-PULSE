import type { Metadata } from 'next';
import { ContactForm } from '@/components/forms/ContactForm';
import { Badge } from '@/components/ui/Badge';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { Container } from '@/components/ui/Container';
import { buildPublicPageMetadata } from '@/lib/seo/structured-data';

export const metadata: Metadata = buildPublicPageMetadata({
  title: 'Contact Us',
  description:
    'Contact the REDIC PULSE editorial newsroom, markets research team, or enterprise partnerships desk.',
  path: '/contact',
});

export default function ContactPage() {
  return (
    <Container className="space-y-10 py-12 sm:py-16">
      <div className="space-y-3 border-b border-[var(--rp-border-strong)] pb-8">
        <Badge variant="electric">CONTACT DESK</Badge>
        <h1 className="font-display text-3xl font-bold tracking-[-0.025em] text-[var(--rp-text-primary)] sm:text-[2.75rem]">
          Contact REDIC PULSE
        </h1>
        <p className="max-w-3xl text-base text-[var(--rp-text-secondary)]">
          Submit newsroom tips, regulatory filing leads, research licensing questions, or
          correction notices directly to the appropriate editorial desk.
        </p>
      </div>

      <div className="grid gap-8 lg:grid-cols-[0.85fr_1.15fr]">
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <span className="font-mono text-xs text-[var(--rp-text-muted)] uppercase">
                Editorial &amp; Bureau Routing
              </span>
            </CardHeader>
            <CardBody className="space-y-4 text-sm text-[var(--rp-text-secondary)]">
              <div>
                <p className="font-semibold text-[var(--rp-text-primary)]">Newsroom &amp; Tips</p>
                <p className="text-xs text-[var(--rp-text-muted)]">
                  Venture announcements, SEBI/RBI filings, product launches, and OSS releases.
                </p>
              </div>
              <div className="border-t border-[var(--rp-border-subtle)] pt-3">
                <p className="font-semibold text-[var(--rp-text-primary)]">
                  Research &amp; Licensing
                </p>
                <p className="text-xs text-[var(--rp-text-muted)]">
                  Custom industry studies, institutional report access, and dataset inquiries.
                </p>
              </div>
              <div className="border-t border-[var(--rp-border-subtle)] pt-3">
                <p className="font-semibold text-[var(--rp-text-primary)]">Coverage Region</p>
                <p className="font-mono text-xs text-[var(--rp-accent-ink)]">
                  India · Global Financial Corridors
                </p>
              </div>
            </CardBody>
          </Card>
        </div>

        <ContactForm />
      </div>
    </Container>
  );
}
