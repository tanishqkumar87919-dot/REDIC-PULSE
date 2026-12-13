import type { Metadata } from 'next';
import { BriefingPreferencesForm } from '@/components/forms/BriefingPreferencesForm';
import { Badge } from '@/components/ui/Badge';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { Container } from '@/components/ui/Container';
import { checkSupabaseHealth } from '@/lib/supabase/health';
import { buildPublicPageMetadata } from '@/lib/seo/structured-data';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = buildPublicPageMetadata({
  title: 'Newsletter & Briefings',
  description:
    'Subscribe to REDIC PULSE morning dispatches, NSE/BSE market close summaries, and weekly sector research.',
  path: '/newsletter',
});

const EDITIONS = [
  {
    code: '07:30 IST',
    name: 'Daily Morning Dispatch',
    summary:
      'Essential overnight global cues, Indian startup deal flow, Union policy circulars, and tech releases.',
  },
  {
    code: '16:15 IST',
    name: 'Market Close Summary',
    summary:
      'NSE/BSE sector breadth, institutional flows, sovereign yield moves, and primary-market IPO updates.',
  },
  {
    code: 'SUNDAY',
    name: 'Weekly Deep Research',
    summary:
      'Long-horizon sector theses spanning clean energy storage, semiconductor manufacturing, and DPI open source.',
  },
] as const;

export default async function NewsletterPage() {
  const supabaseHealth = await checkSupabaseHealth();

  return (
    <Container className="space-y-10 py-12 sm:py-16">
      <div className="space-y-3 border-b border-[var(--rp-border-subtle)] pb-8">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="electric">NEWSLETTER</Badge>
          <Badge variant={supabaseHealth.status === 'connected' ? 'positive' : 'warning'}>
            Supabase: {supabaseHealth.status.toUpperCase()}
          </Badge>
        </div>
        <h1 className="font-editorial text-3xl font-semibold tracking-tight text-[var(--rp-text-primary)] sm:text-5xl">
          Stay Informed. Stay Ahead.
        </h1>
        <p className="max-w-3xl text-base text-[var(--rp-text-secondary)]">
          Choose your primary intelligence vertical and dispatch cadence. Backed by{' '}
          <code className="font-mono text-[var(--rp-accent-ink)]">
            public.newsletter_subscribers
          </code>
          .
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {EDITIONS.map((edition) => (
          <Card key={edition.name}>
            <CardHeader>
              <span className="font-mono text-xs text-[var(--rp-accent-ink)]">{edition.code}</span>
            </CardHeader>
            <CardBody className="space-y-2">
              <h2 className="font-editorial text-lg font-semibold text-[var(--rp-text-primary)]">
                {edition.name}
              </h2>
              <p className="text-sm text-[var(--rp-text-secondary)]">{edition.summary}</p>
            </CardBody>
          </Card>
        ))}
      </div>

      <BriefingPreferencesForm />
    </Container>
  );
}
