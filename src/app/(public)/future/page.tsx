import type { Metadata } from 'next';
import Link from 'next/link';
import { ArticleListGrid } from '@/components/cards/ArticleListGrid';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardBody, CardFooter, CardHeader } from '@/components/ui/Card';
import { Container } from '@/components/ui/Container';
import { SampleContentBanner } from '@/components/ui/SampleContentBanner';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { FUTURE_RESEARCH_CATEGORIES } from '@/config/future-industries';
import { getIndustryResearch, getPaginatedArticles } from '@/lib/data/queries';
import { buildPublicPageMetadata } from '@/lib/seo/structured-data';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = buildPublicPageMetadata({
  title: 'Future Markets Intelligence (10 Core Sectors)',
  description:
    'Long-horizon sector dossiers across AI, Semiconductors, Renewable Energy, EVs, Defence, SpaceTech, Biotech, Fintech, AgriTech, and Infrastructure in India.',
  path: '/future',
});

export default async function FutureMarketsPage() {
  const [articlesData, researchData] = await Promise.all([
    getPaginatedArticles({ categorySlug: 'future-markets', page: 1, pageSize: 6 }),
    getIndustryResearch(),
  ]);

  const studyByCategory = new Map(
    researchData.items.map((item) => [item.researchCategory, item])
  );

  return (
    <Container className="space-y-12 py-12 sm:py-16">
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="electric">FUTURE MARKETS INTELLIGENCE</Badge>
          <Badge variant="positive">FACTUAL VS FORECAST SEPARATED</Badge>
        </div>

        <SectionHeading
          eyebrow="SECTOR TAXONOMY"
          title="10 Core Indian Industry Sectors & Structural Dossiers"
          description="Every industry briefing spans 9 structured analytical sections distinguishing verified baseline facts, companies, and government initiatives from forward-looking growth forecasts."
        />

        <SampleContentBanner
          dataOrigin={
            researchData.dataOrigin === 'supabase' ? 'supabase' : articlesData.dataOrigin
          }
        />

        <div
          role="note"
          className="rounded-[2px] border border-[var(--rp-border-strong)] border-l-4 border-l-[var(--rp-accent)] bg-[var(--rp-bg-surface)] px-4 py-3 text-xs text-[var(--rp-text-secondary)]"
        >
          <strong className="text-[var(--rp-text-primary)]">Epistemic Standard:</strong>{' '}
          REDIC PULSE never invents industry statistics or CAGR percentages. Verified figures
          display primary source links; forward-looking estimates are labelled explicitly as
          forecasts or editorial analysis.
        </div>
      </div>

      {/* 10 Canonical Future Research Categories */}
      <section aria-labelledby="categories-heading" className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <SectionHeading
            eyebrow="01 // 10 RESEARCH CATEGORIES"
            title="Select an Industry Dossier"
          />
          <Button href="/research" variant="outline" size="sm">
            Open Research Reports &amp; PDFs →
          </Button>
        </div>

        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {FUTURE_RESEARCH_CATEGORIES.map((category) => {
            const matchedStudy = studyByCategory.get(category.slug);
            return (
              <Card key={category.slug} className="flex flex-col justify-between">
                <div>
                  <CardHeader className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] font-medium text-[var(--rp-accent-ink)]">
                      {category.code} · {category.shortLabel.toUpperCase()}
                    </span>
                    {matchedStudy?.projectedCagr !== null &&
                    matchedStudy?.projectedCagr !== undefined ? (
                      <Badge variant="warning">
                        Forecast {matchedStudy.projectedCagr}% CAGR
                      </Badge>
                    ) : (
                      <Badge variant="neutral">9-Section Dossier</Badge>
                    )}
                  </CardHeader>

                  <CardBody className="space-y-2.5">
                    <h2 className="font-editorial text-xl font-semibold text-[var(--rp-text-primary)]">
                      <Link
                        href={`/future/${category.slug}`}
                        className="hover:text-[var(--rp-accent-ink)]"
                      >
                        {category.name}
                      </Link>
                    </h2>
                    <p className="text-sm text-[var(--rp-text-secondary)]">
                      {matchedStudy?.summary ?? category.summary}
                    </p>
                    <p className="font-mono text-[11px] text-[var(--rp-text-muted)]">
                      Primary Portal: {category.officialPortalLabel}
                    </p>
                  </CardBody>
                </div>

                <CardFooter className="flex items-center justify-between font-mono text-xs">
                  <span className="text-[var(--rp-text-muted)]">
                    {matchedStudy
                      ? `${matchedStudy.statistics.length} stats · ${matchedStudy.references.length} refs`
                      : 'Framework Active'}
                  </span>
                  <Button href={`/future/${category.slug}`} variant="ghost" size="sm">
                    Read 9 Sections →
                  </Button>
                </CardFooter>
              </Card>
            );
          })}
        </div>
      </section>

      {/* Verified Published Studies */}
      <section aria-labelledby="studies-heading" className="space-y-6">
        <SectionHeading
          eyebrow="02 // PUBLISHED SECTOR STUDIES"
          title="Cited Dossiers & Key Findings"
        />

        <div className="grid gap-6 md:grid-cols-2">
          {researchData.items.map((study) => (
            <Card key={study.id}>
              <CardHeader className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-[11px] text-[var(--rp-text-muted)]">
                  {study.sector}
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge variant="electric">{study.horizonYears}Y Horizon</Badge>
                  {study.projectedCagr !== null ? (
                    <Badge variant="warning">Forecast {study.projectedCagr}% CAGR</Badge>
                  ) : null}
                </div>
              </CardHeader>
              <CardBody className="space-y-3">
                <h3 className="font-editorial text-xl font-semibold text-[var(--rp-text-primary)]">
                  <Link
                    href={`/future/${study.researchCategory}`}
                    className="hover:text-[var(--rp-accent-ink)]"
                  >
                    {study.title}
                  </Link>
                </h3>
                <p className="text-sm text-[var(--rp-text-secondary)]">{study.summary}</p>
                {study.keyFindings.length > 0 ? (
                  <ul className="list-disc space-y-1 pl-5 text-sm text-[var(--rp-text-primary)]">
                    {study.keyFindings.slice(0, 3).map((finding) => (
                      <li key={finding}>{finding}</li>
                    ))}
                  </ul>
                ) : null}
              </CardBody>
              <CardFooter className="flex items-center justify-between font-mono text-xs text-[var(--rp-text-muted)]">
                <span>{study.methodology || 'Verified Source Review'}</span>
                <Button href={`/future/${study.researchCategory}`} variant="outline" size="sm">
                  Open Dossier →
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>
      </section>

      {articlesData.items.length > 0 ? (
        <section className="space-y-6">
          <SectionHeading eyebrow="03 // COVERAGE FEED" title="Future Markets Dispatches" />
          <ArticleListGrid articles={articlesData.items} />
        </section>
      ) : null}
    </Container>
  );
}
