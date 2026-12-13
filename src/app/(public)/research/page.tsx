import type { Metadata } from 'next';
import Link from 'next/link';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardBody, CardFooter, CardHeader } from '@/components/ui/Card';
import { Container } from '@/components/ui/Container';
import { Pagination } from '@/components/ui/Pagination';
import { SampleContentBanner } from '@/components/ui/SampleContentBanner';
import { SectionHeading } from '@/components/ui/SectionHeading';
import {
  FUTURE_RESEARCH_CATEGORIES,
  getFutureIndustryBySlug,
} from '@/config/future-industries';
import { getIndustryResearch, getResearchReports } from '@/lib/data/queries';
import { buildPublicPageMetadata } from '@/lib/seo/structured-data';
import { formatShortDate } from '@/lib/utils/date';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = buildPublicPageMetadata({
  title: 'Industry Research & Verified Reports',
  description:
    'Cited sector reports, verified PDF publications, primary data series, and structured forecasts across 10 core Indian industries.',
  path: '/research',
});

export default async function ResearchPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; category?: string }>;
}) {
  const { page = '1', category } = await searchParams;
  const activeCategory = category?.trim() || undefined;
  const activeMeta = activeCategory ? getFutureIndustryBySlug(activeCategory) : undefined;
  const currentPage = Math.max(1, Number.parseInt(page, 10) || 1);

  const [reports, studies] = await Promise.all([
    getResearchReports({ researchCategory: activeMeta?.slug, page: currentPage, pageSize: 6 }),
    getIndustryResearch({ researchCategory: activeMeta?.slug }),
  ]);

  return (
    <Container className="space-y-12 py-12 sm:py-16">
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="electric">INDUSTRY RESEARCH &amp; REPORTS</Badge>
          <Badge variant="positive">CITED SOURCES REQUIRED</Badge>
        </div>

        <SectionHeading
          eyebrow="INTELLIGENCE REPORTS"
          title="Cited Research Reports & Sector Briefings"
          description="Deep-dive empirical reports with source-attributed statistics, visual data charts, factual vs forecast distinction, and verified PDF releases."
        />

        <SampleContentBanner
          dataOrigin={
            reports.dataOrigin === 'supabase' ? 'supabase' : studies.dataOrigin
          }
        />
      </div>

      {/* Interactive 10-Sector Filter */}
      <nav aria-label="Filter research reports by industry" className="flex flex-wrap gap-2">
        <Link
          href="/research"
          className={`rounded-[2px] border px-3 py-1.5 font-mono text-xs transition-colors ${
            !activeMeta
              ? 'border-[var(--rp-btn-primary-bg)] bg-[var(--rp-btn-primary-bg)] font-semibold text-[var(--rp-btn-primary-text)]'
              : 'border-[var(--rp-border-subtle)] bg-[var(--rp-bg-surface)] text-[var(--rp-text-secondary)] hover:border-[var(--rp-text-primary)]'
          }`}
        >
          All 10 Sectors
        </Link>
        {FUTURE_RESEARCH_CATEGORIES.map((cat) => {
          const isCurrent = activeMeta?.slug === cat.slug;
          return (
            <Link
              key={cat.slug}
              href={`/research?category=${cat.slug}`}
              className={`rounded-[2px] border px-3 py-1.5 font-mono text-xs transition-colors ${
                isCurrent
                  ? 'border-[var(--rp-btn-primary-bg)] bg-[var(--rp-btn-primary-bg)] font-semibold text-[var(--rp-btn-primary-text)]'
                  : 'border-[var(--rp-border-subtle)] bg-[var(--rp-bg-surface)] text-[var(--rp-text-secondary)] hover:border-[var(--rp-text-primary)]'
              }`}
            >
              {cat.shortLabel}
            </Link>
          );
        })}
      </nav>

      {/* Research Reports Grid */}
      <section id="reports" className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <SectionHeading
            eyebrow="PUBLICATIONS"
            title={
              activeMeta ? `${activeMeta.name} Reports` : 'Latest Research Reports'
            }
          />
          <Button href="/future" variant="outline" size="sm">
            10 Industry Dossiers →
          </Button>
        </div>

        {reports.items.length === 0 ? (
          <Card>
            <CardBody className="py-10 text-center text-sm text-[var(--rp-text-muted)]">
              No verified reports published for this sector yet.
            </CardBody>
          </Card>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {reports.items.map((report) => (
              <Card key={report.id} className="flex flex-col justify-between">
                <div>
                  <CardHeader className="flex flex-wrap items-center justify-between gap-2">
                    <Badge variant={report.isSubscriberOnly ? 'warning' : 'positive'}>
                      {report.isSubscriberOnly ? 'Subscriber Access' : 'Open Access'}
                    </Badge>
                    <span className="font-mono text-[11px] text-[var(--rp-text-muted)]">
                      {report.sectorLabel} · {formatShortDate(report.publishedAt)}
                    </span>
                  </CardHeader>

                  <CardBody className="space-y-3">
                    <h2 className="font-editorial text-xl font-semibold text-[var(--rp-text-primary)]">
                      <Link
                        href={`/research/${report.slug}`}
                        className="hover:text-[var(--rp-accent-ink)]"
                      >
                        {report.title}
                      </Link>
                    </h2>
                    <p className="text-sm text-[var(--rp-text-secondary)]">{report.summary}</p>
                    <p className="rounded border border-[var(--rp-border-subtle)] bg-[var(--rp-bg-canvas)] px-2.5 py-1.5 font-mono text-[11px] text-[var(--rp-text-muted)]">
                      {report.statistics.length} cited stats · {report.charts.length} charts ·{' '}
                      {report.references.length} refs
                      {report.hasPdfAsset ? ' · PDF attached' : ''}
                    </p>
                  </CardBody>
                </div>

                <CardFooter className="flex items-center justify-between font-mono text-xs text-[var(--rp-text-muted)]">
                  <span>
                    {report.pageCount !== null ? `${report.pageCount} pp.` : 'Verified Brief'}
                  </span>
                  <Button href={`/research/${report.slug}`} variant="outline" size="sm">
                    Open Report →
                  </Button>
                </CardFooter>
              </Card>
            ))}
          </div>
        )}

        <Pagination
          basePath="/research"
          page={reports.page}
          totalPages={reports.totalPages}
          totalCount={reports.totalCount}
          searchParams={activeMeta ? { category: activeMeta.slug } : undefined}
        />
      </section>

      {/* Companion Industry Dossiers */}
      <section className="space-y-6">
        <SectionHeading
          eyebrow="INDUSTRY DOSSIERS"
          title="Explore 9-Section Sector Overviews"
        />
        <div className="grid gap-6 md:grid-cols-2">
          {studies.items.map((study) => (
            <Card key={study.id}>
              <CardHeader className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs font-medium text-[var(--rp-text-secondary)]">
                  {study.sector}
                </span>
                {study.projectedCagr !== null ? (
                  <Badge variant="warning">Forecast {study.projectedCagr}% CAGR</Badge>
                ) : (
                  <Badge variant="neutral">{study.horizonYears}Y Horizon</Badge>
                )}
              </CardHeader>
              <CardBody className="space-y-2">
                <h3 className="font-editorial text-lg font-semibold text-[var(--rp-text-primary)]">
                  <Link
                    href={`/future/${study.researchCategory}`}
                    className="hover:text-[var(--rp-accent-ink)]"
                  >
                    {study.title}
                  </Link>
                </h3>
                <p className="text-sm text-[var(--rp-text-secondary)]">{study.summary}</p>
              </CardBody>
              <CardFooter className="flex items-center justify-between font-mono text-xs">
                <span className="text-[var(--rp-text-muted)]">
                  {study.references.length} primary citation(s)
                </span>
                <Button href={`/future/${study.researchCategory}`} variant="ghost" size="sm">
                  9-Section Dossier →
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>
      </section>
    </Container>
  );
}
