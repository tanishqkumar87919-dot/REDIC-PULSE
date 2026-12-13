import Link from 'next/link';
import type { Metadata } from 'next';
import { VerticalDeskPage } from '@/components/sections/VerticalDeskPage';
import { Badge } from '@/components/ui/Badge';
import { Card, CardBody, CardFooter, CardHeader } from '@/components/ui/Card';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { DEVELOPER_ENTRY_TYPES } from '@/config/module-beats';
import { getVerticalBySlug } from '@/config/verticals';
import { getDeveloperProjects, getPaginatedArticles } from '@/lib/data/queries';
import { buildPublicPageMetadata } from '@/lib/seo/structured-data';
import { cn } from '@/lib/utils/cn';

export const dynamic = 'force-dynamic';

const vertical = getVerticalBySlug('developer-ecosystem')!;

export const metadata: Metadata = buildPublicPageMetadata({
  title: 'Developer Hub — Repos, Tools, APIs, Events & Releases',
  description: vertical.summary,
  path: '/developers',
});

export default async function DevelopersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string; type?: string }>;
}) {
  const sp = await searchParams;
  const query = sp.q?.trim() ?? '';
  const selectedType = sp.type?.trim() ?? '';
  const page = Math.max(1, Number(sp.page) || 1);

  const [projectsData, articles] = await Promise.all([
    getDeveloperProjects({ entryType: selectedType || undefined }),
    getPaginatedArticles({
      categorySlug: 'developer-ecosystem',
      query: query || undefined,
      page,
      pageSize: 6,
    }),
  ]);

  const topModule = (
    <section id="projects" className="space-y-6">
      <SectionHeading
        eyebrow="ECOSYSTEM DIRECTORY // public.developer_projects"
        title="GitHub Projects, Open-Source Tools, APIs, Events & Software Releases"
        description="Verified repositories, frameworks, programming languages, developer events, hackathons, and software releases."
      />

      <nav
        aria-label="Developer Hub category filter"
        className="flex flex-wrap items-center gap-2"
      >
        <Link
          href={query ? `/developers?q=${encodeURIComponent(query)}` : '/developers'}
          className={cn(
            'rounded-[2px] border px-3 py-1.5 font-mono text-xs transition-colors',
            !selectedType
              ? 'border-[var(--rp-btn-primary-bg)] bg-[var(--rp-btn-primary-bg)] text-[var(--rp-btn-primary-text)]'
              : 'border-[var(--rp-border-subtle)] bg-[var(--rp-bg-surface)] text-[var(--rp-text-secondary)] hover:border-[var(--rp-text-primary)]'
          )}
        >
          All Entries
        </Link>
        {DEVELOPER_ENTRY_TYPES.map((item) => {
          const active = selectedType === item.slug;
          const href = query
            ? `/developers?type=${encodeURIComponent(item.slug)}&q=${encodeURIComponent(query)}`
            : `/developers?type=${encodeURIComponent(item.slug)}`;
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

      {projectsData.items.length === 0 ? (
        <Card>
          <CardBody className="py-8 text-sm text-[var(--rp-text-muted)]">
            No verified Developer Hub entries matched this filter yet.
          </CardBody>
        </Card>
      ) : (
        <div className="grid gap-5 md:grid-cols-3">
          {projectsData.items.map((project) => {
            const typeLabel =
              DEVELOPER_ENTRY_TYPES.find((t) => t.slug === project.entryType)?.shortLabel ??
              project.entryType;
            const targetUrl = project.repoUrl || project.homepageUrl || '#';

            return (
              <Card key={project.id}>
                <CardHeader className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <Badge variant="neutral">{typeLabel}</Badge>
                    <Badge variant="electric">{project.primaryLanguage}</Badge>
                  </div>
                  {project.releaseOrEventLabel ? (
                    <span className="font-mono text-[11px] text-[var(--rp-accent-ink)]">
                      {project.releaseOrEventLabel}
                    </span>
                  ) : null}
                </CardHeader>

                <CardBody className="space-y-2.5">
                  <h3 className="font-mono text-sm font-semibold text-[var(--rp-text-primary)]">
                    {project.name}
                  </h3>
                  <p className="font-mono text-[11px] text-[var(--rp-text-muted)]">
                    {project.maintainer} · {project.ecosystemTag}
                  </p>
                  <p className="text-sm text-[var(--rp-text-secondary)]">{project.summary}</p>
                </CardBody>

                <CardFooter className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
                  <span className="text-[var(--rp-text-muted)]">
                    {project.license}
                    {project.starsSnapshot > 0
                      ? ` · ★ ${project.starsSnapshot.toLocaleString('en-IN')}`
                      : ''}
                  </span>
                  <div className="flex items-center gap-3">
                    {project.homepageUrl && project.homepageUrl !== project.repoUrl ? (
                      <a
                        href={project.homepageUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[var(--rp-text-secondary)] hover:underline"
                      >
                        Docs ↗
                      </a>
                    ) : null}
                    <a
                      href={targetUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[var(--rp-accent-ink)] hover:underline"
                    >
                      Source ↗
                    </a>
                  </div>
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
      basePath="/developers"
      articles={articles}
      query={query}
      topModule={topModule}
    />
  );
}
