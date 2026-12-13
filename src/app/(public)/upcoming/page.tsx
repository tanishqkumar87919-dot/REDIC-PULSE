import Link from 'next/link';
import type { Metadata } from 'next';
import { VerticalDeskPage } from '@/components/sections/VerticalDeskPage';
import { Badge } from '@/components/ui/Badge';
import { Card, CardBody, CardFooter, CardHeader } from '@/components/ui/Card';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { UPCOMING_LAUNCH_TYPES } from '@/config/module-beats';
import { getVerticalBySlug } from '@/config/verticals';
import { getPaginatedArticles, getUpcomingLaunches } from '@/lib/data/queries';
import { buildPublicPageMetadata } from '@/lib/seo/structured-data';
import { cn } from '@/lib/utils/cn';

export const dynamic = 'force-dynamic';

const vertical = getVerticalBySlug('upcoming-launches')!;

export const metadata: Metadata = buildPublicPageMetadata({
  title: 'Upcoming Launches & Verified Announcements',
  description: vertical.summary,
  path: '/upcoming',
});

const LAUNCH_STATUS_BADGE: Record<string, 'electric' | 'warning' | 'positive' | 'negative'> = {
  announced: 'electric',
  in_progress: 'warning',
  launched: 'positive',
  delayed: 'negative',
};

export default async function UpcomingPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string; type?: string }>;
}) {
  const sp = await searchParams;
  const query = sp.q?.trim() ?? '';
  const selectedType = sp.type?.trim() ?? '';
  const page = Math.max(1, Number(sp.page) || 1);

  const [launchesData, articles] = await Promise.all([
    getUpcomingLaunches({ launchType: selectedType || undefined }),
    getPaginatedArticles({
      categorySlug: 'upcoming-launches',
      query: query || undefined,
      page,
      pageSize: 6,
    }),
  ]);

  const topModule = (
    <section id="launches" className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[2px] border border-[var(--rp-border-strong)] border-l-4 border-l-[var(--rp-positive)] bg-[var(--rp-bg-surface)] px-4 py-3 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="positive">VERIFIED ANNOUNCEMENTS ONLY</Badge>
          <span className="text-[var(--rp-text-secondary)]">
            Every published launch carries primary source attribution and current rollout status. Unverified rumors remain excluded.
          </span>
        </div>
      </div>

      <SectionHeading
        eyebrow="LAUNCH TRACKER // UPCOMING ROLLOUTS"
        title="Smartphones, AI Tools, Software, Startups, Business & Infrastructure"
        description="Confirmed product debuts, infrastructure corridors, commercial rollouts, and technology milestones."
      />

      <nav
        aria-label="Upcoming launches category filter"
        className="flex flex-wrap items-center gap-2"
      >
        <Link
          href={query ? `/upcoming?q=${encodeURIComponent(query)}` : '/upcoming'}
          className={cn(
            'rounded-[2px] border px-3 py-1.5 font-mono text-xs transition-colors',
            !selectedType
              ? 'border-[var(--rp-btn-primary-bg)] bg-[var(--rp-btn-primary-bg)] text-[var(--rp-btn-primary-text)]'
              : 'border-[var(--rp-border-subtle)] bg-[var(--rp-bg-surface)] text-[var(--rp-text-secondary)] hover:border-[var(--rp-text-primary)]'
          )}
        >
          All Launches
        </Link>
        {UPCOMING_LAUNCH_TYPES.map((item) => {
          const active = selectedType === item.slug;
          const href = query
            ? `/upcoming?type=${encodeURIComponent(item.slug)}&q=${encodeURIComponent(query)}`
            : `/upcoming?type=${encodeURIComponent(item.slug)}`;
          return (
            <Link
              key={item.slug}
              href={href}
              className={cn(
                'rounded-[2px] border px-3 py-1.5 font-mono text-xs transition-colors',
                active
                  ? 'border-[var(--rp-btn-primary-bg)] bg-[var(--rp-btn-primary-bg)] text-[var(--rp-btn-primary-text)]'
                  : 'border-[var(--rp-border-subtle)] bg-[var(--rp-bg-surface)] text-[var(--rp-text-secondary)] hover:border-[var(--rp-text-primary)]'
              )}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>

      {launchesData.items.length === 0 ? (
        <Card>
          <CardBody className="py-8 text-sm text-[var(--rp-text-muted)]">
            No verified launches matched this category yet.
          </CardBody>
        </Card>
      ) : (
        <div className="grid gap-5 md:grid-cols-3">
          {launchesData.items.map((launch) => {
            const typeLabel =
              UPCOMING_LAUNCH_TYPES.find((t) => t.slug === launch.launchType)?.shortLabel ??
              launch.launchType;

            return (
              <Card key={launch.id}>
                <CardHeader className="flex flex-wrap items-center justify-between gap-2">
                  <Badge variant="neutral">{typeLabel}</Badge>
                  <Badge variant={LAUNCH_STATUS_BADGE[launch.launchStatus] ?? 'electric'}>
                    {launch.launchStatus.replace('_', ' ')}
                  </Badge>
                </CardHeader>

                <CardBody className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2 font-mono text-[11px] text-[var(--rp-accent-ink)]">
                    <span>{launch.organization}</span>
                    <span>{launch.expectedWindow}</span>
                  </div>
                  <h3 className="font-editorial text-lg font-semibold text-[var(--rp-text-primary)]">
                    {launch.title}
                  </h3>
                  <p className="font-mono text-[11px] text-[var(--rp-text-muted)]">
                    Region: {launch.region}
                  </p>
                  <p className="text-sm text-[var(--rp-text-secondary)]">{launch.summary}</p>
                </CardBody>

                <CardFooter className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
                  <span className="truncate text-[11px] text-[var(--rp-text-muted)]">
                    Source: {launch.sourceName}
                  </span>
                  <a
                    href={launch.referenceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="shrink-0 text-[var(--rp-accent-ink)] hover:underline"
                  >
                    Official Ref ↗
                  </a>
                </CardFooter>
              </Card>
            );
          })}
        </div>
      )}
    </section>
  );

  return (
    <VerticalDeskPage
      vertical={vertical}
      basePath="/upcoming"
      articles={articles}
      query={query}
      topModule={topModule}
    />
  );
}
