import type { Metadata } from 'next';
import { VerticalDeskPage } from '@/components/sections/VerticalDeskPage';
import { Badge } from '@/components/ui/Badge';
import { Card, CardBody, CardFooter, CardHeader } from '@/components/ui/Card';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { getVerticalBySlug } from '@/config/verticals';
import { getDeveloperProjects, getPaginatedArticles } from '@/lib/data/queries';

export const dynamic = 'force-dynamic';

const vertical = getVerticalBySlug('developer-ecosystem')!;

export const metadata: Metadata = {
  title: 'Developer Hub',
  description: vertical.summary,
};

export default async function DevelopersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string }>;
}) {
  const sp = await searchParams;
  const query = sp.q?.trim() ?? '';
  const page = Math.max(1, Number(sp.page) || 1);

  const [projectsData, articles] = await Promise.all([
    getDeveloperProjects(),
    getPaginatedArticles({
      categorySlug: 'developer-ecosystem',
      query: query || undefined,
      page,
      pageSize: 6,
    }),
  ]);

  const topModule = (
    <section id="projects" className="space-y-5">
      <SectionHeading
        eyebrow="OPEN SOURCE DIRECTORY // public.developer_projects"
        title="Indian Open-Source & DPI Projects"
        description="SDKs, language toolchains, and open commerce / payments reference utilities."
      />
      <div className="grid gap-5 md:grid-cols-3">
        {projectsData.items.map((project) => (
          <Card key={project.id}>
            <CardHeader className="flex items-center justify-between gap-2">
              <span className="font-mono text-xs font-semibold text-[var(--rp-text-primary)]">
                {project.name}
              </span>
              <Badge variant="electric">{project.primaryLanguage}</Badge>
            </CardHeader>
            <CardBody className="space-y-2.5">
              <p className="font-mono text-[11px] text-[var(--rp-text-muted)]">
                {project.maintainer} · {project.ecosystemTag}
              </p>
              <p className="text-sm text-[var(--rp-text-secondary)]">{project.summary}</p>
            </CardBody>
            <CardFooter className="flex items-center justify-between font-mono text-xs">
              <span className="text-[var(--rp-text-muted)]">
                {project.license} · ★ {project.starsSnapshot.toLocaleString('en-IN')}
              </span>
              <a
                href={project.repoUrl}
                target="_blank"
                rel="noreferrer"
                className="text-[var(--rp-accent-ink)] hover:underline"
              >
                Repository ↗
              </a>
            </CardFooter>
          </Card>
        ))}
      </div>
    </section>
  );

  return (
    <VerticalDeskPage
      vertical={vertical}
      basePath="/developers"
      articles={articles}
      query={query}
      topModule={topModule}
    />
  );
}
