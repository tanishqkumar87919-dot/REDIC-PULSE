import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { Container } from '@/components/ui/Container';
import { INTELLIGENCE_VERTICALS, getVerticalBySlug } from '@/config/verticals';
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

  return {
    title: vertical.name,
    description: vertical.summary,
  };
}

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

  return (
    <Container className="space-y-10 py-14 sm:py-18">
      <div className="space-y-4 border-b border-slate-800/80 pb-8">
        <div className="flex flex-wrap items-center gap-2.5">
          <Badge variant="cyan">VERTICAL {vertical.code}</Badge>
          <Badge variant="neutral">{vertical.shortLabel}</Badge>
          <Badge variant={supabaseHealth.status === 'connected' ? 'emerald' : 'amber'}>
            Database: {supabaseHealth.status}
          </Badge>
        </div>

        <h1 className="font-display text-3xl font-semibold tracking-tight text-white sm:text-5xl">
          {vertical.name}
        </h1>
        <p className="max-w-3xl text-base leading-relaxed text-slate-300">{vertical.summary}</p>

        <div className="pt-2">
          <Button href="/" variant="secondary" size="sm">
            ← All Intelligence Verticals
          </Button>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <span className="font-mono text-xs text-slate-400">EDITORIAL COVERAGE SCOPE</span>
          </CardHeader>
          <CardBody>
            <ul className="space-y-3 text-sm text-slate-300">
              {vertical.coverageFocus.map((topic) => (
                <li
                  key={topic}
                  className="flex items-center gap-3 rounded-lg border border-slate-800/70 bg-slate-900/40 px-3.5 py-2.5"
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-sky-400" aria-hidden="true" />
                  <span>{topic}</span>
                </li>
              ))}
            </ul>
          </CardBody>
        </Card>

        <Card>
          <CardHeader>
            <span className="font-mono text-xs text-slate-400">
              PHASE 01 // DATA &amp; STORAGE CONTRACT
            </span>
          </CardHeader>
          <CardBody className="space-y-4 text-sm leading-relaxed text-slate-300">
            <p>
              This route is backed by the typed PostgreSQL schema contract in{' '}
              <code className="font-mono text-sky-300">src/types/database.ts</code> (table{' '}
              <code className="font-mono text-sky-300">public.briefings</code> filtered by{' '}
              <code className="font-mono text-sky-300">
                vertical_slug = &apos;{vertical.slug}&apos;
              </code>
              ).
            </p>
            <p className="text-slate-400">
              No synthetic or placeholder news articles are fabricated in Phase 01. Live Supabase
              queries, editorial publishing workflows, and authenticated reader features will be
              implemented in subsequent phases.
            </p>
          </CardBody>
        </Card>
      </div>
    </Container>
  );
}
