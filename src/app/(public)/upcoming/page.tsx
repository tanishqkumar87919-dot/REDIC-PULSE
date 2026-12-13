import type { Metadata } from 'next';
import { VerticalDeskPage } from '@/components/sections/VerticalDeskPage';
import { Badge } from '@/components/ui/Badge';
import { Card, CardBody, CardFooter, CardHeader } from '@/components/ui/Card';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { getVerticalBySlug } from '@/config/verticals';
import { getPaginatedArticles, getUpcomingLaunches } from '@/lib/data/queries';

export const dynamic = 'force-dynamic';

const vertical = getVerticalBySlug('upcoming-launches')!;

export const metadata: Metadata = {
  title: 'Upcoming Launches',
  description: vertical.summary,
};

export default async function UpcomingPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string }>;
}) {
  const sp = await searchParams;
  const query = sp.q?.trim() ?? '';
  const page = Math.max(1, Number(sp.page) || 1);

  const [launchesData, articles] = await Promise.all([
    getUpcomingLaunches(),
    getPaginatedArticles({
      categorySlug: 'upcoming-launches',
      query: query || undefined,
      page,
      pageSize: 6,
    }),
  ]);

  const topModule = (
    <section id="launches" className="space-y-5">
      <SectionHeading
        eyebrow="LAUNCH TRACKER // public.upcoming_launches"
        title="Upcoming Flagship Projects & Rollouts"
        description="Scheduled infrastructure corridors, subsea networks, EV charging grids, and commercial milestones."
      />
      <div className="grid gap-5 md:grid-cols-3">
        {launchesData.items.map((launch) => (
          <Card key={launch.id}>
            <CardHeader className="flex items-center justify-between gap-2">
              <span className="font-mono text-[11px] text-[var(--rp-text-muted)]">
                {launch.launchType}
              </span>
              <Badge variant="electric">{launch.expectedWindow}</Badge>
            </CardHeader>
            <CardBody className="space-y-2.5">
              <h3 className="font-editorial text-lg font-semibold text-[var(--rp-text-primary)]">
                {launch.title}
              </h3>
              <p className="font-mono text-xs text-[var(--rp-text-muted)]">
                {launch.organization} · {launch.region}
              </p>
              <p className="text-sm text-[var(--rp-text-secondary)]">{launch.summary}</p>
            </CardBody>
            <CardFooter className="flex items-center justify-between font-mono text-xs">
              <span className="uppercase text-[var(--rp-text-muted)]">{launch.launchStatus}</span>
              <span>{launch.isSample ? 'SAMPLE' : 'LIVE'}</span>
            </CardFooter>
          </Card>
        ))}
      </div>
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
