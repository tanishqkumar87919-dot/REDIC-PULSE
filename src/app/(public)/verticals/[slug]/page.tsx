import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { Container } from '@/components/ui/Container';
import { INTELLIGENCE_VERTICALS, getVerticalBySlug } from '@/config/verticals';
import { buildPublicPageMetadata } from '@/lib/seo/structured-data';
import { checkSupabaseHealth } from '@/lib/supabase/health';

export const dynamic = 'force-dynamic';

export function generateStaticParams() {
  return INTELLIGENCE_VERTICALS.map((vertical) => ({ slug: vertical.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const vertical = getVerticalBySlug(slug);

  if (!vertical) {
    return { title: 'Vertical Not Found' };
  }

  return buildPublicPageMetadata({
    title: vertical.name,
    description: vertical.summary,
    path: `/verticals/${vertical.slug}`,
  });
}

const VERTICAL_TABLE_MAP: Record<string, string> = {
  'business-startups': 'public.articles + public.categories',
  'stock-markets': 'public.market_updates + public.ipo_information',
  'technology-ai': 'public.articles + public.industry_research',
  'government-policies': 'public.government_schemes + public.articles',
  'upcoming-launches': 'public.upcoming_launches + public.articles',
  'developer-ecosystem': 'public.developer_projects + public.articles',
  'future-markets': 'public.industry_research + public.research_reports',
};

export default async function VerticalPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const vertical = getVerticalBySlug(slug);

  if (!vertical) {
    notFound();
  }

  const supabaseHealth = await checkSupabaseHealth();
  const backingTables = VERTICAL_TABLE_MAP[vertical.slug] ?? 'public.articles + public.categories';

  return (
    <Container className="space-y-10 py-14 sm:py-18">
      <div className="space-y-4 border-b border-[var(--rp-border-subtle)] pb-8">
        <div className="flex flex-wrap items-center gap-2.5">
          <Badge variant="electric">VERTICAL {vertical.code}</Badge>
          <Badge variant="neutral">{vertical.shortLabel}</Badge>
          <Badge variant={supabaseHealth.status === 'connected' ? 'positive' : 'warning'}>
            Database: {supabaseHealth.status}
          </Badge>
        </div>

        <h1 className="font-editorial text-3xl font-semibold tracking-tight text-[var(--rp-text-primary)] sm:text-5xl">
          {vertical.name}
        </h1>
        <p className="max-w-3xl text-base leading-relaxed text-[var(--rp-text-secondary)]">
          {vertical.summary}
        </p>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <Button href="/#verticals" variant="secondary" size="sm">
            ← All Intelligence Verticals
          </Button>
          <Button href="/design-system" variant="outline" size="sm">
            View Component System
          </Button>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <span className="font-mono text-xs text-[var(--rp-text-muted)]">
              EDITORIAL COVERAGE SCOPE
            </span>
          </CardHeader>
          <CardBody>
            <ul className="space-y-3 text-sm text-[var(--rp-text-secondary)]">
              {vertical.coverageFocus.map((topic) => (
                <li
                  key={topic}
                  className="flex items-center gap-3 rounded-md border border-[var(--rp-border-subtle)] bg-[var(--rp-bg-canvas)] px-3.5 py-2.5"
                >
                  <span
                    className="h-1.5 w-1.5 rounded-full bg-[var(--rp-accent)]"
                    aria-hidden="true"
                  />
                  <span>{topic}</span>
                </li>
              ))}
            </ul>
          </CardBody>
        </Card>

        <Card>
          <CardHeader>
            <span className="font-mono text-xs text-[var(--rp-text-muted)]">
              DATA &amp; EDITORIAL CONTRACT
            </span>
          </CardHeader>
          <CardBody className="space-y-4 text-sm leading-relaxed text-[var(--rp-text-secondary)]">
            <p>
              This vertical binds directly to{' '}
              <code className="font-mono text-[var(--rp-accent-ink)]">{backingTables}</code> in{' '}
              <code className="font-mono text-[var(--rp-accent-ink)]">src/types/database.ts</code>{' '}
              joined via{' '}
              <code className="font-mono text-[var(--rp-accent-ink)]">
                categories.slug = &apos;{vertical.slug}&apos;
              </code>
              .
            </p>
            <p className="text-[var(--rp-text-muted)]">
              NewsCard, ArticleCard, and MarketCard UI contracts are verified under{' '}
              <code className="font-mono text-[var(--rp-accent-ink)]">/design-system</code>.
              Live database population and editorial ingestion run in subsequent phases.
            </p>
          </CardBody>
        </Card>
      </div>
    </Container>
  );
}
