import type { Metadata } from 'next';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardBody, CardFooter, CardHeader } from '@/components/ui/Card';
import { Container } from '@/components/ui/Container';
import { Pagination } from '@/components/ui/Pagination';
import { SampleContentBanner } from '@/components/ui/SampleContentBanner';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { getIndustryResearch, getResearchReports } from '@/lib/data/queries';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Industry Research & Reports',
  description:
    'Deep-dive sector research reports, whitepapers, and long-horizon market studies from REDIC PULSE.',
};

export default async function ResearchPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);

  const [reports, studies] = await Promise.all([
    getResearchReports({ page, pageSize: 6 }),
    getIndustryResearch(),
  ]);

  return (
    <Container className="space-y-12 py-12 sm:py-16">
      <div className="space-y-4 border-b border-[var(--rp-border-subtle)] pb-8">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="electric">RESEARCH DESK</Badge>
          <Badge variant={reports.dataOrigin === 'supabase' ? 'positive' : 'warning'}>
            {reports.dataOrigin === 'supabase' ? 'LIVE DATABASE' : 'SAMPLE CONTENT'}
          </Badge>
        </div>
        <h1 className="font-editorial text-3xl font-semibold tracking-tight text-[var(--rp-text-primary)] sm:text-5xl">
          Industry Research &amp; Whitepapers
        </h1>
        <p className="max-w-3xl text-base text-[var(--rp-text-secondary)]">
          Institutional whitepapers backed by{' '}
          <code className="font-mono text-[var(--rp-accent-ink)]">public.research_reports</code>{' '}
          and private Supabase Storage signed URLs.
        </p>
      </div>

      <SampleContentBanner dataOrigin={reports.dataOrigin} />

      <section id="reports" className="space-y-6">
        <SectionHeading
          eyebrow="DOWNLOADABLE REPORTS // public.research_reports"
          title="Published Research Catalog"
        />

        <div className="grid gap-5 md:grid-cols-3">
          {reports.items.map((report) => (
            <Card key={report.id}>
              <CardHeader className="flex items-center justify-between gap-2">
                <span className="font-mono text-[11px] text-[var(--rp-text-muted)]">
                  {report.sectorLabel}
                </span>
                <Badge variant={report.isSubscriberOnly ? 'warning' : 'positive'}>
                  {report.isSubscriberOnly ? 'SUBSCRIBER ONLY' : 'OPEN ACCESS'}
                </Badge>
              </CardHeader>
              <CardBody className="space-y-3">
                <h3 className="font-editorial text-xl font-semibold text-[var(--rp-text-primary)]">
                  {report.title}
                </h3>
                <p className="text-sm text-[var(--rp-text-secondary)]">{report.summary}</p>
              </CardBody>
              <CardFooter className="flex items-center justify-between font-mono text-xs text-[var(--rp-text-muted)]">
                <span>
                  {report.pageCount} pages · {report.downloadCount} reads
                </span>
                <Button href="/newsletter" variant="ghost" size="sm">
                  Request Access →
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>

        <Pagination
          basePath="/research"
          page={reports.page}
          totalPages={reports.totalPages}
          totalCount={reports.totalCount}
        />
      </section>

      <section className="space-y-6 border-t border-[var(--rp-border-subtle)] pt-10">
        <SectionHeading
          eyebrow="SECTOR OUTLOOKS // public.industry_research"
          title="Underlying Quantitative Models"
        />
        <div className="grid gap-5 md:grid-cols-2">
          {studies.items.map((study) => (
            <Card key={study.id}>
              <CardHeader className="flex items-center justify-between">
                <span className="font-mono text-xs text-[var(--rp-text-muted)]">
                  {study.sector}
                </span>
                <Badge variant="electric">{study.projectedCagr}% CAGR</Badge>
              </CardHeader>
              <CardBody className="space-y-2">
                <h3 className="font-editorial text-lg font-semibold text-[var(--rp-text-primary)]">
                  {study.title}
                </h3>
                <p className="text-sm text-[var(--rp-text-secondary)]">{study.summary}</p>
              </CardBody>
            </Card>
          ))}
        </div>
      </section>
    </Container>
  );
}
