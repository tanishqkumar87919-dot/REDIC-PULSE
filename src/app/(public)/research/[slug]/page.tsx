import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArticleRichContent } from '@/components/cms/ArticleRichContent';
import { ResearchChartsView } from '@/components/research/ResearchChartsView';
import { JsonLdScript } from '@/components/seo/JsonLdScript';
import { ReadingHistoryBeacon } from '@/components/user/ReadingHistoryBeacon';
import { SaveBookmarkButton } from '@/components/user/SaveBookmarkButton';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardBody, CardFooter, CardHeader } from '@/components/ui/Card';
import { Container } from '@/components/ui/Container';
import { SampleContentBanner } from '@/components/ui/SampleContentBanner';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { getViewerEngagementState } from '@/lib/auth/user-data';
import { getResearchReportBySlug } from '@/lib/data/queries';
import {
  buildBreadcrumbJsonLd,
  buildPublicPageMetadata,
  buildResearchReportJsonLd,
} from '@/lib/seo/structured-data';
import { formatShortDate } from '@/lib/utils/date';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const report = await getResearchReportBySlug(slug);
  if (!report) {
    return { title: 'Research Report Not Found' };
  }
  return buildPublicPageMetadata({
    title: `${report.title} · Research`,
    description: report.summary,
    path: `/research/${report.slug}`,
    type: 'article',
    publishedTime: report.publishedAt,
  });
}

export default async function ResearchReportDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const report = await getResearchReportBySlug(slug);
  if (!report) {
    notFound();
  }

  const engagement = await getViewerEngagementState({
    researchReportId: report.id,
  });

  return (
    <Container className="space-y-10 py-12 sm:py-16">
      <JsonLdScript
        data={[
          buildResearchReportJsonLd(report),
          buildBreadcrumbJsonLd([
            { name: 'Home', path: '/' },
            { name: 'Industry Research', path: '/research' },
            { name: `${report.sectorLabel} Dossier`, path: `/future/${report.researchCategory}` },
            { name: report.title, path: `/research/${report.slug}` },
          ]),
        ]}
      />
      <ReadingHistoryBeacon
        targetType="report"
        targetId={report.id}
        enabled={engagement.signedIn && !report.isSample}
      />
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 font-mono text-xs text-[var(--rp-text-muted)]">
        <Link href="/research" className="text-[var(--rp-accent-ink)] hover:underline">
          ← All Research Reports
        </Link>
        <span>/</span>
        <Link
          href={`/future/${report.researchCategory}`}
          className="text-[var(--rp-accent-ink)] hover:underline"
        >
          {report.sectorLabel} Dossier
        </Link>
      </nav>

      <header className="space-y-4 border-b border-[var(--rp-border-subtle)] pb-8">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="electric">{report.sectorLabel.toUpperCase()}</Badge>
          <Badge variant="positive">Verified Report</Badge>
          <Badge variant={report.isSubscriberOnly ? 'warning' : 'neutral'}>
            {report.isSubscriberOnly ? 'Subscriber PDF Access' : 'Open Report'}
          </Badge>
          {report.pageCount !== null ? (
            <Badge variant="neutral">{report.pageCount} Pages</Badge>
          ) : null}
          <span className="font-mono text-xs text-[var(--rp-text-muted)]">
            Published {formatShortDate(report.publishedAt)}
          </span>
        </div>

        <h1 className="font-editorial text-3xl leading-[1.1] font-medium tracking-[-0.02em] text-[var(--rp-text-primary)] sm:text-[2.75rem]">
          {report.title}
        </h1>
        <p className="max-w-3xl text-base leading-relaxed text-[var(--rp-text-secondary)]">
          {report.summary}
        </p>

        <SampleContentBanner dataOrigin={report.isSample ? 'sample' : 'supabase'} />

        <div
          role="note"
          className="rounded-[2px] border border-[var(--rp-border-strong)] border-l-4 border-l-[var(--rp-warning)] bg-[var(--rp-bg-surface)] px-4 py-3 text-xs text-[var(--rp-text-primary)]"
        >
          <strong>Factual vs Forecast Disclosure:</strong> {report.forecastNotice}
        </div>

        <div className="flex flex-wrap items-start gap-3 pt-1">
          {report.hasPdfAsset ? (
            <Button href={`/api/research/${report.slug}/pdf`} variant="primary" size="md">
              Download Verified PDF →
            </Button>
          ) : (
            <span className="rounded-[2px] border border-[var(--rp-border-subtle)] bg-[var(--rp-bg-surface)] px-3 py-2 font-mono text-xs text-[var(--rp-text-muted)]">
              PDF attachment not yet uploaded in Admin Research Studio.
            </span>
          )}
          <Button href={`/future/${report.researchCategory}`} variant="outline" size="md">
            Open 9-Section {report.sectorLabel} Dossier →
          </Button>
          <SaveBookmarkButton
            targetType="report"
            targetId={report.id}
            isSample={report.isSample}
            signedIn={engagement.signedIn}
            initialSaved={engagement.saved}
          />
        </div>
      </header>

      {/* Cited Statistics */}
      {report.statistics.length > 0 ? (
        <section className="space-y-4">
          <SectionHeading eyebrow="CITED METRICS" title="Source-Attributed Statistics" />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {report.statistics.map((stat, idx) => (
              <Card key={`${stat.label}-${idx}`}>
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
                      <span className="ml-1 text-sm font-normal text-[var(--rp-text-muted)]">
                        {stat.unit}
                      </span>
                    ) : null}
                  </p>
                  {stat.period ? (
                    <p className="font-mono text-[11px] text-[var(--rp-text-muted)]">
                      {stat.period}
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
        </section>
      ) : null}

      {/* Data Charts */}
      {report.charts.length > 0 ? (
        <section className="space-y-4">
          <SectionHeading eyebrow="QUANTITATIVE SERIES" title="Research Charts" />
          <ResearchChartsView charts={report.charts} />
        </section>
      ) : null}

      {/* Full Report Markdown Body */}
      {report.bodyMarkdown ? (
        <section className="space-y-4">
          <SectionHeading eyebrow="REPORT BRIEFING" title="Full Analysis & Findings" />
          <Card>
            <CardBody className="max-w-none">
              <ArticleRichContent markdown={report.bodyMarkdown} />
            </CardBody>
          </Card>
        </section>
      ) : null}

      {/* References */}
      <section className="space-y-4">
        <SectionHeading eyebrow="BIBLIOGRAPHY" title="References & Source Classification" />
        <Card>
          <CardBody className="divide-y divide-[var(--rp-border-subtle)] p-0">
            {report.references.length === 0 ? (
              <p className="p-4 text-sm text-[var(--rp-text-muted)]">
                No references attached yet.
              </p>
            ) : (
              report.references.map((ref, idx) => (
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
    </Container>
  );
}
