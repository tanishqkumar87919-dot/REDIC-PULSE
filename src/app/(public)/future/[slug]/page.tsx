import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ResearchChartsView } from '@/components/research/ResearchChartsView';
import { JsonLdScript } from '@/components/seo/JsonLdScript';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardBody, CardFooter, CardHeader } from '@/components/ui/Card';
import { Container } from '@/components/ui/Container';
import { SampleContentBanner } from '@/components/ui/SampleContentBanner';
import { SectionHeading } from '@/components/ui/SectionHeading';
import {
  FUTURE_RESEARCH_CATEGORIES,
  RESEARCH_SECTION_LABELS,
} from '@/config/future-industries';
import {
  getIndustryStudyByCategoryOrSlug,
  getResearchReports,
} from '@/lib/data/queries';
import {
  buildBreadcrumbJsonLd,
  buildIndustryDossierJsonLd,
  buildPublicPageMetadata,
} from '@/lib/seo/structured-data';
import { formatShortDate } from '@/lib/utils/date';

export const dynamic = 'force-dynamic';

export function generateStaticParams() {
  return FUTURE_RESEARCH_CATEGORIES.map((category) => ({ slug: category.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const { study, categoryMeta } = await getIndustryStudyByCategoryOrSlug(slug);
  if (!study && !categoryMeta) {
    return { title: 'Industry Dossier Not Found' };
  }
  const title = `${study?.title ?? categoryMeta?.name} · Future Markets`;
  const description = study?.summary ?? categoryMeta?.summary ?? '';
  return buildPublicPageMetadata({
    title,
    description,
    path: `/future/${categoryMeta?.slug ?? study?.slug ?? slug}`,
    type: 'article',
    publishedTime: study?.publishedAt,
  });
}

export default async function FutureIndustryDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const { study, categoryMeta, dataOrigin } = await getIndustryStudyByCategoryOrSlug(slug);

  if (!study) {
    notFound();
  }

  const sectorSlug = categoryMeta?.slug ?? study.researchCategory;
  const relatedReports = await getResearchReports({
    researchCategory: sectorSlug,
    page: 1,
    pageSize: 4,
  });

  return (
    <Container className="space-y-12 py-12 sm:py-16">
      <JsonLdScript
        data={[
          buildIndustryDossierJsonLd(study, sectorSlug),
          buildBreadcrumbJsonLd([
            { name: 'Home', path: '/' },
            { name: 'Future Markets', path: '/future' },
            { name: categoryMeta?.name ?? study.sector, path: `/future/${sectorSlug}` },
          ]),
        ]}
      />
      {/* Breadcrumb + Sector Switcher */}
      <div className="space-y-4">
        <nav aria-label="Breadcrumb" className="flex items-center gap-2 font-mono text-xs text-[var(--rp-text-muted)]">
          <Link href="/future" className="text-[var(--rp-accent-ink)] hover:underline">
            ← All 10 Future Markets
          </Link>
          <span>/</span>
          <span>{study.sector}</span>
        </nav>

        <div className="flex flex-wrap gap-2">
          {FUTURE_RESEARCH_CATEGORIES.map((cat) => {
            const active = cat.slug === sectorSlug;
            return (
              <Link
                key={cat.slug}
                href={`/future/${cat.slug}`}
                className={`rounded-[2px] border px-2.5 py-1 font-mono text-[11px] transition-colors ${
                  active
                    ? 'border-[var(--rp-btn-primary-bg)] bg-[var(--rp-btn-primary-bg)] font-semibold text-[var(--rp-btn-primary-text)]'
                    : 'border-[var(--rp-border-subtle)] bg-[var(--rp-bg-surface)] text-[var(--rp-text-secondary)] hover:border-[var(--rp-text-primary)]'
                }`}
              >
                {cat.code} {cat.shortLabel}
              </Link>
            );
          })}
        </div>
      </div>

      {/* Header & Epistemic Notice */}
      <header className="space-y-4 border-b border-[var(--rp-border-strong)] pb-8">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="electric">{categoryMeta?.code ?? 'SECTOR'} · INDUSTRY DOSSIER</Badge>
          <Badge variant="positive">Verified Framework</Badge>
          <Badge variant="neutral">{study.horizonYears}Y Horizon</Badge>
          {study.projectedCagr !== null ? (
            <Badge variant="warning">FORECAST CAGR: {study.projectedCagr}%</Badge>
          ) : null}
        </div>

        <h1 className="font-editorial text-3xl leading-[1.1] font-medium tracking-[-0.02em] text-[var(--rp-text-primary)] sm:text-[2.75rem]">
          {study.title}
        </h1>
        <p className="max-w-3xl text-base leading-relaxed text-[var(--rp-text-secondary)]">
          {study.summary}
        </p>

        <SampleContentBanner dataOrigin={dataOrigin} />

        <div
          role="note"
          className="grid gap-3 rounded-[2px] border border-[var(--rp-border-subtle)] bg-[var(--rp-bg-surface)] p-4 text-xs sm:grid-cols-2"
        >
          <div>
            <Badge variant="positive">FACTUAL / CONTEXT</Badge>
            <p className="mt-1.5 text-[var(--rp-text-secondary)]">
              Sections 01–07 cover observed baseline market structure, companies, enacted policy
              initiatives, developments, structural drivers, and documented challenges backed by
              cited sources.
            </p>
          </div>
          <div>
            <Badge variant="warning">FORECAST / OPINION</Badge>
            <p className="mt-1.5 text-[var(--rp-text-secondary)]">
              Sections 08–09 present forward-looking analytical assessments of potential
              opportunities and sector outlook, kept separate from verifiable statistics.
            </p>
          </div>
        </div>
      </header>

      {/* All 9 Required Industry Sections */}
      <section aria-labelledby="dossier-sections" className="space-y-6">
        <SectionHeading
          eyebrow="9 STRUCTURED INDUSTRY SECTIONS"
          title="Industry Intelligence Breakdown"
          description={study.methodology}
        />

        <div className="grid gap-6 md:grid-cols-2">
          {RESEARCH_SECTION_LABELS.map((sec, idx) => {
            const content = study.sections[sec.key];
            const isFullWidth = idx === RESEARCH_SECTION_LABELS.length - 1;
            return (
              <Card key={sec.key} className={isFullWidth ? 'md:col-span-2' : undefined}>
                <CardHeader className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-xs font-semibold text-[var(--rp-text-primary)]">
                    {sec.number}. {sec.label.toUpperCase()}
                  </span>
                  <Badge
                    variant={sec.classification === 'FORECAST / OPINION' ? 'warning' : 'positive'}
                  >
                    {sec.classification}
                  </Badge>
                </CardHeader>
                <CardBody>
                  <p className="whitespace-pre-line text-sm leading-relaxed text-[var(--rp-text-secondary)]">
                    {content || 'Section update pending verified editorial input.'}
                  </p>
                </CardBody>
              </Card>
            );
          })}
        </div>
      </section>

      {/* Cited Statistics */}
      <section aria-labelledby="stats-heading" className="space-y-4">
        <SectionHeading
          eyebrow="VERIFIED TELEMETRY & CITATIONS"
          title="Cited Industry Statistics"
        />

        {study.statistics.length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {study.statistics.map((stat, i) => (
              <Card key={`${stat.label}-${i}`}>
                <CardHeader className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-[var(--rp-text-secondary)]">
                    {stat.label}
                  </span>
                  <Badge variant={stat.kind === 'forecast' ? 'warning' : 'positive'}>
                    {stat.kind === 'forecast' ? 'FORECAST' : 'FACTUAL'}
                  </Badge>
                </CardHeader>
                <CardBody className="space-y-1">
                  <p className="font-mono text-2xl font-bold text-[var(--rp-text-primary)]">
                    {stat.value}
                    {stat.unit ? (
                      <span className="ml-1.5 text-sm font-normal text-[var(--rp-text-muted)]">
                        {stat.unit}
                      </span>
                    ) : null}
                  </p>
                  {stat.period ? (
                    <p className="font-mono text-[11px] text-[var(--rp-text-muted)]">
                      Period: {stat.period}
                    </p>
                  ) : null}
                </CardBody>
                <CardFooter className="font-mono text-[11px] text-[var(--rp-text-muted)]">
                  Source:{' '}
                  <a
                    href={stat.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[var(--rp-accent-ink)] hover:underline"
                  >
                    {stat.sourceName} ↗
                  </a>
                </CardFooter>
              </Card>
            ))}
          </div>
        ) : (
          <Card>
            <CardBody className="text-sm text-[var(--rp-text-secondary)]">
              No cited numeric statistics have been added to this sector dossier yet. REDIC PULSE
              never displays synthetic or estimated figures without a primary institutional source
              URL.
            </CardBody>
          </Card>
        )}
      </section>

      {/* Charts */}
      {study.charts.length > 0 ? (
        <section className="space-y-4">
          <SectionHeading eyebrow="DATA SERIES" title="Charts & Empirical Trends" />
          <ResearchChartsView charts={study.charts} />
        </section>
      ) : null}

      {/* References */}
      <section aria-labelledby="refs-heading" className="space-y-4">
        <SectionHeading
          eyebrow="PRIMARY SOURCES & CITATIONS"
          title="Verified References & Source Attribution"
        />
        <Card>
          <CardBody className="divide-y divide-[var(--rp-border-subtle)] p-0">
            {study.references.length === 0 ? (
              <p className="p-4 text-sm text-[var(--rp-text-muted)]">
                Primary references are populated by editorial staff prior to statistical publication.
              </p>
            ) : (
              study.references.map((ref, idx) => (
                <div
                  key={`${ref.url}-${idx}`}
                  className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm"
                >
                  <div>
                    <a
                      href={ref.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-medium text-[var(--rp-accent-ink)] hover:underline"
                    >
                      {ref.title} ↗
                    </a>
                    <p className="font-mono text-[11px] text-[var(--rp-text-muted)]">
                      {ref.sourceType}
                      {ref.publishedLabel ? ` · ${ref.publishedLabel}` : ''}
                    </p>
                  </div>
                  <Badge
                    variant={
                      ref.classification === 'forecast_opinion' ? 'warning' : 'positive'
                    }
                  >
                    {ref.classification === 'forecast_opinion'
                      ? 'FORECAST / OPINION'
                      : 'FACTUAL PRIMARY SOURCE'}
                  </Badge>
                </div>
              ))
            )}
          </CardBody>
        </Card>
      </section>

      {/* Related Sector Reports */}
      {relatedReports.items.length > 0 ? (
        <section className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <SectionHeading
              eyebrow="SECTOR REPORTS"
              title={`Research Reports in ${study.sector}`}
            />
            <Button href={`/research?category=${sectorSlug}`} variant="outline" size="sm">
              View All Sector Reports →
            </Button>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {relatedReports.items.map((rep) => (
              <Card key={rep.id}>
                <CardHeader className="flex items-center justify-between gap-2">
                  <Badge variant={rep.hasPdfAsset ? 'positive' : 'neutral'}>
                    {rep.hasPdfAsset ? 'PDF Available' : 'Web Briefing'}
                  </Badge>
                  <span className="font-mono text-[11px] text-[var(--rp-text-muted)]">
                    {formatShortDate(rep.publishedAt)}
                  </span>
                </CardHeader>
                <CardBody className="space-y-2">
                  <h3 className="font-editorial text-lg font-semibold text-[var(--rp-text-primary)]">
                    <Link
                      href={`/research/${rep.slug}`}
                      className="hover:text-[var(--rp-accent-ink)]"
                    >
                      {rep.title}
                    </Link>
                  </h3>
                  <p className="text-sm text-[var(--rp-text-secondary)]">{rep.summary}</p>
                </CardBody>
                <CardFooter className="flex justify-end">
                  <Button href={`/research/${rep.slug}`} variant="ghost" size="sm">
                    Open Report →
                  </Button>
                </CardFooter>
              </Card>
            ))}
          </div>
        </section>
      ) : null}
    </Container>
  );
}
