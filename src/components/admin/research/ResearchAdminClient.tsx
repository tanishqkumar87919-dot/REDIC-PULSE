'use client';

import { useMemo, useState, type FormEvent } from 'react';
import { BulkActionBar } from '@/components/admin/BulkActionBar';
import { ConfirmDialog } from '@/components/admin/ConfirmDialog';
import {
  ChartsBuilder,
  ReferencesBuilder,
  StatisticsBuilder,
  toApiCharts,
  toEditableCharts,
  type EditableChartSeries,
} from '@/components/admin/research/ResearchDataBuilders';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import {
  FUTURE_RESEARCH_CATEGORIES,
  RESEARCH_SECTION_LABELS,
} from '@/config/future-industries';
import { apiRequest } from '@/lib/api/client';
import { canPublishContent, type PlatformRoleSlug } from '@/lib/auth/rbac';
import { slugifyText } from '@/lib/cms/validation';
import type {
  IndustryDossierSections,
  ResearchChartSeries,
  ResearchReferenceItem,
  ResearchStatisticItem,
} from '@/types/content';
import type { PublishStatus } from '@/types/database';

type GenericResearchRow = Record<string, unknown> & {
  id: string;
  slug: string;
  title: string;
  research_category?: string;
  status: PublishStatus;
  is_verified?: boolean;
  scheduled_at?: string | null;
  published_at?: string | null;
  updated_at: string;
};

interface StudyOption {
  id: string;
  title: string;
  research_category: string;
}

const EMPTY_SECTIONS: IndustryDossierSections = {
  overview: '',
  currentSituation: '',
  importantCompanies: '',
  governmentInitiatives: '',
  marketDevelopments: '',
  growthDrivers: '',
  challenges: '',
  potentialOpportunities: '',
  futureOutlook: '',
};

const DEFAULT_FORECAST_NOTICE =
  'Editorial Distinction: Factual metrics include direct primary citations; analytical scenarios represent staff opinions rather than guarantees.';

function toLocalDatetimeInput(iso?: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

const STATUS_BADGE: Record<PublishStatus, 'positive' | 'warning' | 'neutral' | 'electric'> = {
  published: 'positive',
  scheduled: 'electric',
  in_review: 'electric',
  draft: 'warning',
  archived: 'neutral',
};

function parseJsonArray<T>(raw: unknown): T[] {
  return Array.isArray(raw) ? (raw as T[]) : [];
}

function parseSections(raw: unknown): IndustryDossierSections {
  const s = (raw && typeof raw === 'object' ? raw : {}) as Partial<IndustryDossierSections>;
  return {
    overview: s.overview ?? '',
    currentSituation: s.currentSituation ?? '',
    importantCompanies: s.importantCompanies ?? '',
    governmentInitiatives: s.governmentInitiatives ?? '',
    marketDevelopments: s.marketDevelopments ?? '',
    growthDrivers: s.growthDrivers ?? '',
    challenges: s.challenges ?? '',
    potentialOpportunities: s.potentialOpportunities ?? '',
    futureOutlook: s.futureOutlook ?? '',
  };
}

export function ResearchAdminClient({
  mode,
  initialRows,
  studiesList = [],
  actorRole,
}: {
  mode: 'studies' | 'reports';
  initialRows: GenericResearchRow[];
  studiesList?: StudyOption[];
  actorRole: PlatformRoleSlug;
}) {
  const isStudies = mode === 'studies';
  const apiEndpoint = isStudies
    ? '/api/admin/research/studies'
    : '/api/admin/research/reports';
  const canPublish = canPublishContent(actorRole);

  const [rows, setRows] = useState<GenericResearchRow[]>(initialRows);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploadingPdf, setUploadingPdf] = useState(false);
  const [promotingDue, setPromotingDue] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  // Shared metadata
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [researchCategory, setResearchCategory] = useState<string>(
    FUTURE_RESEARCH_CATEGORIES[0]!.slug
  );
  const [summary, setSummary] = useState('');
  const [statistics, setStatistics] = useState<ResearchStatisticItem[]>([]);
  const [charts, setCharts] = useState<EditableChartSeries[]>([]);
  const [references, setReferences] = useState<ResearchReferenceItem[]>([]);
  const [isVerified, setIsVerified] = useState(false);
  const [status, setStatus] = useState<PublishStatus>('draft');
  const [scheduledLocal, setScheduledLocal] = useState('');

  // Industry study specific fields
  const [horizonYears, setHorizonYears] = useState('5');
  const [projectedCagr, setProjectedCagr] = useState('');
  const [methodology, setMethodology] = useState('');
  const [keyFindingsText, setKeyFindingsText] = useState('');
  const [sections, setSections] = useState<IndustryDossierSections>(EMPTY_SECTIONS);

  // Research report specific fields
  const [industryResearchId, setIndustryResearchId] = useState('');
  const [bodyMarkdown, setBodyMarkdown] = useState('');
  const [forecastNotice, setForecastNotice] = useState(DEFAULT_FORECAST_NOTICE);
  const [reportMediaId, setReportMediaId] = useState<string | null>(null);
  const [uploadedPdfLabel, setUploadedPdfLabel] = useState('');
  const [pageCount, setPageCount] = useState('');
  const [isSubscriberOnly, setIsSubscriberOnly] = useState(false);

  const [confirmState, setConfirmState] = useState<{
    open: boolean;
    title: string;
    description: string;
    confirmLabel: string;
    destructive: boolean;
    onConfirm: () => Promise<void>;
  } | null>(null);
  const [confirmLoading, setConfirmLoading] = useState(false);

  const reloadRows = async () => {
    const res = await apiRequest<{ rows: GenericResearchRow[] }>(apiEndpoint);
    setRows(res.rows);
  };

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setSlug('');
    setResearchCategory(FUTURE_RESEARCH_CATEGORIES[0]!.slug);
    setSummary('');
    setStatistics([]);
    setCharts([]);
    setReferences([]);
    setIsVerified(false);
    setStatus('draft');
    setScheduledLocal('');
    setHorizonYears('5');
    setProjectedCagr('');
    setMethodology('');
    setKeyFindingsText('');
    setSections(EMPTY_SECTIONS);
    setIndustryResearchId('');
    setBodyMarkdown('');
    setForecastNotice(DEFAULT_FORECAST_NOTICE);
    setReportMediaId(null);
    setUploadedPdfLabel('');
    setPageCount('');
    setIsSubscriberOnly(false);
  };

  const openEditRow = (row: GenericResearchRow) => {
    setEditingId(row.id);
    setTitle(row.title ?? '');
    setSlug(row.slug ?? '');
    setResearchCategory(String(row.research_category ?? FUTURE_RESEARCH_CATEGORIES[0]!.slug));
    setSummary(String(row.summary ?? ''));
    setStatistics(parseJsonArray<ResearchStatisticItem>(row.statistics));
    setCharts(toEditableCharts(parseJsonArray<ResearchChartSeries>(row.charts)));
    setReferences(parseJsonArray<ResearchReferenceItem>(row.references_list));
    setIsVerified(Boolean(row.is_verified));
    setStatus(row.status ?? 'draft');
    setScheduledLocal(toLocalDatetimeInput(row.scheduled_at));

    if (isStudies) {
      setHorizonYears(String(row.horizon_years ?? 5));
      setProjectedCagr(
        row.projected_cagr !== null && row.projected_cagr !== undefined
          ? String(row.projected_cagr)
          : ''
      );
      setMethodology(String(row.methodology ?? ''));
      setKeyFindingsText(parseJsonArray<string>(row.key_findings).join('\n'));
      setSections(parseSections(row.sections));
    } else {
      setIndustryResearchId(String(row.industry_research_id ?? ''));
      setBodyMarkdown(String(row.body_markdown ?? ''));
      setForecastNotice(String(row.forecast_notice ?? DEFAULT_FORECAST_NOTICE));
      setReportMediaId(row.report_media_id ? String(row.report_media_id) : null);
      const pdfMeta = row.pdf_media as { title?: string; storagePath?: string } | null | undefined;
      setUploadedPdfLabel(
        pdfMeta?.title ?? pdfMeta?.storagePath ?? (row.report_media_id ? 'Attached PDF' : '')
      );
      setPageCount(
        row.page_count !== null && row.page_count !== undefined ? String(row.page_count) : ''
      );
      setIsSubscriberOnly(Boolean(row.is_subscriber_only));
    }

    setFormOpen(true);
    setFeedback(null);
  };

  const applyCategoryFramework = () => {
    const cat = FUTURE_RESEARCH_CATEGORIES.find((c) => c.slug === researchCategory);
    if (!cat) return;
    setSections({ ...cat.defaultFrameworkSections });
    if (!title.trim()) {
      setTitle(`${cat.name} Intelligence Dossier`);
      setSlug(`${cat.slug}-dossier`);
    }
    if (!summary.trim()) {
      setSummary(cat.summary);
    }
    if (references.length === 0) {
      setReferences([
        {
          title: cat.officialPortalLabel,
          url: cat.officialPortalUrl,
          sourceType: 'government',
          classification: 'factual',
        },
      ]);
    }
  };

  const handlePdfUpload = async (file: File | null) => {
    if (!file) return;
    setUploadingPdf(true);
    setFeedback(null);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('title', title.trim() || file.name);

      const response = await fetch('/api/admin/research/upload-pdf', {
        method: 'POST',
        body: formData,
      });
      const parsed = (await response.json()) as {
        ok: boolean;
        data?: { media: { id: string; storagePath: string; title: string } };
        error?: { message: string };
      };

      if (!response.ok || !parsed.ok || !parsed.data?.media) {
        throw new Error(parsed.error?.message ?? 'PDF upload failed.');
      }

      setReportMediaId(parsed.data.media.id);
      setUploadedPdfLabel(parsed.data.media.title || parsed.data.media.storagePath);
      setFeedback({
        type: 'success',
        text: `PDF "${parsed.data.media.storagePath}" uploaded to Supabase Storage.`,
      });
    } catch (error) {
      setFeedback({
        type: 'error',
        text: error instanceof Error ? error.message : 'PDF upload failed.',
      });
    } finally {
      setUploadingPdf(false);
    }
  };

  const buildPayloadFromRow = (row: GenericResearchRow, overrideStatus: PublishStatus) => {
    if (isStudies) {
      return {
        id: row.id,
        title: row.title,
        slug: row.slug,
        researchCategory: String(row.research_category ?? 'artificial-intelligence'),
        horizonYears: Number(row.horizon_years ?? 5),
        projectedCagr:
          row.projected_cagr !== null && row.projected_cagr !== undefined
            ? Number(row.projected_cagr)
            : null,
        summary: String(row.summary ?? ''),
        methodology: String(row.methodology ?? ''),
        keyFindings: parseJsonArray<string>(row.key_findings),
        sections: parseSections(row.sections),
        statistics: parseJsonArray<ResearchStatisticItem>(row.statistics),
        charts: parseJsonArray<ResearchChartSeries>(row.charts),
        references: parseJsonArray<ResearchReferenceItem>(row.references_list),
        isVerified: Boolean(row.is_verified),
        scheduledAt:
          overrideStatus === 'scheduled' && row.scheduled_at ? String(row.scheduled_at) : null,
        status: overrideStatus,
      };
    }

    return {
      id: row.id,
      title: row.title,
      slug: row.slug,
      researchCategory: String(row.research_category ?? 'artificial-intelligence'),
      industryResearchId: row.industry_research_id ? String(row.industry_research_id) : null,
      summary: String(row.summary ?? ''),
      bodyMarkdown: String(row.body_markdown ?? ''),
      forecastNotice: String(row.forecast_notice ?? DEFAULT_FORECAST_NOTICE),
      reportMediaId: row.report_media_id ? String(row.report_media_id) : null,
      pageCount:
        row.page_count !== null && row.page_count !== undefined ? Number(row.page_count) : null,
      isSubscriberOnly: Boolean(row.is_subscriber_only),
      statistics: parseJsonArray<ResearchStatisticItem>(row.statistics),
      charts: parseJsonArray<ResearchChartSeries>(row.charts),
      references: parseJsonArray<ResearchReferenceItem>(row.references_list),
      isVerified: Boolean(row.is_verified),
      scheduledAt:
        overrideStatus === 'scheduled' && row.scheduled_at ? String(row.scheduled_at) : null,
      status: overrideStatus,
    };
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);

    try {
      const scheduledIso =
        status === 'scheduled' && scheduledLocal ? new Date(scheduledLocal).toISOString() : null;
      const base = {
        ...(editingId ? { id: editingId } : {}),
        title: title.trim(),
        slug: (slug.trim() || slugifyText(title)) ?? '',
        researchCategory,
        summary: summary.trim(),
        statistics,
        charts: toApiCharts(charts),
        references,
        isVerified,
        scheduledAt: scheduledIso,
        status,
      };

      const payload = isStudies
        ? {
            ...base,
            horizonYears: Number(horizonYears || 5),
            projectedCagr: projectedCagr.trim() === '' ? null : Number(projectedCagr),
            methodology: methodology.trim(),
            keyFindings: keyFindingsText
              .split('\n')
              .map((line) => line.trim())
              .filter(Boolean),
            sections,
          }
        : {
            ...base,
            industryResearchId: industryResearchId || null,
            bodyMarkdown,
            forecastNotice,
            reportMediaId,
            pageCount: pageCount.trim() === '' ? null : Number(pageCount),
            isSubscriberOnly,
          };

      await apiRequest(apiEndpoint, {
        method: editingId ? 'PATCH' : 'POST',
        body: payload,
      });

      await reloadRows();
      setFeedback({
        type: 'success',
        text: `${isStudies ? 'Industry Study' : 'Research Report'} "${title}" saved (${status}).`,
      });
      resetForm();
      setFormOpen(false);
    } catch (error) {
      setFeedback({
        type: 'error',
        text: error instanceof Error ? error.message : 'Save failed.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handlePromoteDue = async () => {
    setPromotingDue(true);
    setFeedback(null);
    try {
      const res = await apiRequest<{ promotedCount: number }>('/api/admin/cms/publish-due', {
        method: 'POST',
      });
      await reloadRows();
      setFeedback({
        type: 'success',
        text: `Promoted ${res.promotedCount} due scheduled item(s).`,
      });
    } catch (error) {
      setFeedback({
        type: 'error',
        text: error instanceof Error ? error.message : 'Failed to promote scheduled items.',
      });
    } finally {
      setPromotingDue(false);
    }
  };

  const visibleRows = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return rows.filter((row) => {
      if (statusFilter !== 'all' && row.status !== statusFilter) return false;
      if (categoryFilter !== 'all' && row.research_category !== categoryFilter) return false;
      if (!needle) return true;
      return `${row.title} ${row.slug} ${row.research_category ?? ''}`
        .toLowerCase()
        .includes(needle);
    });
  }, [rows, search, statusFilter, categoryFilter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Badge variant="neutral">
            {isStudies ? '09 · FUTURE MARKETS INTELLIGENCE' : '10 · RESEARCH REPORTS & PDF STUDIO'}
          </Badge>
          <h1 className="mt-2 font-display text-2xl font-bold tracking-[-0.02em] text-[var(--rp-text-primary)] sm:text-3xl">
            {isStudies
              ? 'Future Markets Industry Dossiers (10 Sectors)'
              : 'Research Reports, PDF Studio & Cited Data'}
          </h1>
          <p className="mt-1 max-w-3xl text-sm text-[var(--rp-text-secondary)]">
            {isStudies
              ? 'Author 9-section strategic industry dossiers across 10 core Indian sectors, with cited statistics, charts, and explicit Factual vs Forecast separation.'
              : 'Upload verified PDF reports, compose structured research briefs with cited statistics and charts, attach primary references, and schedule or publish.'}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {canPublish ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              loading={promotingDue}
              onClick={handlePromoteDue}
            >
              Promote Due Scheduled
            </Button>
          ) : null}
          <Button
            type="button"
            variant="primary"
            size="sm"
            onClick={() => {
              resetForm();
              setFormOpen(true);
            }}
          >
            {isStudies ? '+ New Industry Study' : '+ New Research Report'}
          </Button>
        </div>
      </div>

      {feedback ? (
        <div
          className={`rounded-[2px] border px-4 py-2.5 font-mono text-xs ${
            feedback.type === 'success'
              ? 'border-[var(--rp-positive)]/40 bg-[var(--rp-positive-soft)] text-[var(--rp-positive)]'
              : 'border-[var(--rp-negative)]/40 bg-[var(--rp-negative-soft)] text-[var(--rp-negative)]'
          }`}
        >
          {feedback.text}
        </div>
      ) : null}

      {formOpen ? (
        <Card>
          <CardHeader className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-xs font-medium text-[var(--rp-text-primary)]">
              {editingId
                ? `EDIT ${isStudies ? 'INDUSTRY STUDY' : 'RESEARCH REPORT'}`
                : `CREATE ${isStudies ? 'INDUSTRY STUDY' : 'RESEARCH REPORT'}`}
            </span>
            {isStudies ? (
              <Button type="button" variant="outline" size="sm" onClick={applyCategoryFramework}>
                Populate 9-Section Framework
              </Button>
            ) : null}
          </CardHeader>

          <CardBody>
            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-3">
                <FormField id="res-cat" label="Industry Research Category" required>
                  <Select
                    id="res-cat"
                    value={researchCategory}
                    onChange={(e) => setResearchCategory(e.target.value)}
                  >
                    {FUTURE_RESEARCH_CATEGORIES.map((cat) => (
                      <option key={cat.slug} value={cat.slug}>
                        {cat.code} · {cat.name}
                      </option>
                    ))}
                  </Select>
                </FormField>

                <FormField id="res-title" label="Title" required>
                  <Input
                    id="res-title"
                    value={title}
                    onChange={(e) => {
                      setTitle(e.target.value);
                      if (!editingId && !slug) setSlug(slugifyText(e.target.value));
                    }}
                    required
                  />
                </FormField>

                <FormField id="res-slug" label="URL Slug" required>
                  <Input
                    id="res-slug"
                    value={slug}
                    onChange={(e) => setSlug(slugifyText(e.target.value))}
                    required
                  />
                </FormField>
              </div>

              <FormField id="res-summary" label="Executive Summary (factual overview)" required>
                <Textarea
                  id="res-summary"
                  rows={2}
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  required
                />
              </FormField>

              {isStudies ? (
                <>
                  <div className="grid gap-4 sm:grid-cols-3">
                    <FormField id="st-horizon" label="Analysis Horizon (Years)">
                      <Input
                        id="st-horizon"
                        type="number"
                        min={1}
                        max={30}
                        value={horizonYears}
                        onChange={(e) => setHorizonYears(e.target.value)}
                      />
                    </FormField>
                    <FormField
                      id="st-cagr"
                      label="Cited Forecast CAGR % (optional — leave blank if uncited)"
                    >
                      <Input
                        id="st-cagr"
                        type="number"
                        step="0.1"
                        placeholder="Leave blank if uncited"
                        value={projectedCagr}
                        onChange={(e) => setProjectedCagr(e.target.value)}
                      />
                    </FormField>
                    <FormField id="st-method" label="Methodology / Scope Note">
                      <Input
                        id="st-method"
                        value={methodology}
                        onChange={(e) => setMethodology(e.target.value)}
                        placeholder="Primary source synthesis & regulatory tracking"
                      />
                    </FormField>
                  </div>

                  <FormField
                    id="st-findings"
                    label="Key Factual Findings (one concise point per line)"
                  >
                    <Textarea
                      id="st-findings"
                      rows={3}
                      value={keyFindingsText}
                      onChange={(e) => setKeyFindingsText(e.target.value)}
                    />
                  </FormField>

                  <div className="space-y-3 border-t border-[var(--rp-border-subtle)] pt-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-mono text-xs font-medium text-[var(--rp-text-primary)]">
                        9 REQUIRED INDUSTRY SECTIONS (FACTUAL VS FORECAST LABELLED)
                      </p>
                      <span className="text-xs text-[var(--rp-text-muted)]">
                        All 9 sections must be populated before publishing or scheduling.
                      </span>
                    </div>

                    <div className="grid gap-4 md:grid-cols-2">
                      {RESEARCH_SECTION_LABELS.map((sec) => (
                        <div
                          key={sec.key}
                          className="rounded-md border border-[var(--rp-border-subtle)] bg-[var(--rp-bg-canvas)] p-3"
                        >
                          <div className="mb-1.5 flex items-center justify-between gap-2">
                            <label
                              htmlFor={`sec-${sec.key}`}
                              className="text-xs font-semibold text-[var(--rp-text-primary)]"
                            >
                              {sec.number}. {sec.label}
                            </label>
                            <Badge
                              variant={
                                sec.classification === 'FORECAST / OPINION'
                                  ? 'warning'
                                  : 'positive'
                              }
                            >
                              {sec.classification}
                            </Badge>
                          </div>
                          <Textarea
                            id={`sec-${sec.key}`}
                            rows={3}
                            value={sections[sec.key]}
                            onChange={(e) =>
                              setSections((prev) => ({
                                ...prev,
                                [sec.key]: e.target.value,
                              }))
                            }
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <div className="grid gap-4 sm:grid-cols-3">
                    <FormField id="rep-study" label="Linked Industry Study (optional)">
                      <Select
                        id="rep-study"
                        value={industryResearchId}
                        onChange={(e) => setIndustryResearchId(e.target.value)}
                      >
                        <option value="">None (Standalone Sector Report)</option>
                        {studiesList.map((st) => (
                          <option key={st.id} value={st.id}>
                            {st.title} ({st.research_category})
                          </option>
                        ))}
                      </Select>
                    </FormField>

                    <FormField id="rep-pages" label="PDF Page Count (optional)">
                      <Input
                        id="rep-pages"
                        type="number"
                        min={1}
                        placeholder="Leave blank if N/A"
                        value={pageCount}
                        onChange={(e) => setPageCount(e.target.value)}
                      />
                    </FormField>

                    <label className="mt-6 flex items-center gap-2 rounded-md border border-[var(--rp-border-subtle)] bg-[var(--rp-bg-canvas)] px-3 py-2 text-xs text-[var(--rp-text-primary)]">
                      <input
                        type="checkbox"
                        checked={isSubscriberOnly}
                        onChange={(e) => setIsSubscriberOnly(e.target.checked)}
                      />
                      <span>Subscriber-only PDF access</span>
                    </label>
                  </div>

                  <div className="rounded-lg border border-[var(--rp-border-subtle)] bg-[var(--rp-bg-canvas)] p-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="font-mono text-xs font-medium text-[var(--rp-text-primary)]">
                          PDF REPORT UPLOAD (`research-reports` bucket, max 50 MB)
                        </p>
                        <p className="text-xs text-[var(--rp-text-muted)]">
                          {reportMediaId
                            ? `Linked PDF: ${uploadedPdfLabel} (${reportMediaId})`
                            : 'No PDF binary uploaded yet.'}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <input
                          type="file"
                          accept="application/pdf"
                          disabled={uploadingPdf}
                          onChange={(e) => handlePdfUpload(e.target.files?.[0] ?? null)}
                          className="text-xs text-[var(--rp-text-secondary)]"
                        />
                        {reportMediaId ? (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              setReportMediaId(null);
                              setUploadedPdfLabel('');
                            }}
                          >
                            Detach PDF
                          </Button>
                        ) : null}
                      </div>
                    </div>
                  </div>

                  <FormField
                    id="rep-body"
                    label="Full Research Narrative (Markdown — distinguish factual baselines vs forecasts)"
                  >
                    <Textarea
                      id="rep-body"
                      rows={6}
                      value={bodyMarkdown}
                      onChange={(e) => setBodyMarkdown(e.target.value)}
                    />
                  </FormField>

                  <FormField
                    id="rep-notice"
                    label="Factual vs Forecast Methodology Banner"
                  >
                    <Input
                      id="rep-notice"
                      value={forecastNotice}
                      onChange={(e) => setForecastNotice(e.target.value)}
                    />
                  </FormField>
                </>
              )}

              <StatisticsBuilder items={statistics} onChange={setStatistics} />
              <ChartsBuilder charts={charts} onChange={setCharts} />
              <ReferencesBuilder references={references} onChange={setReferences} />

              <div className="grid gap-4 border-t border-[var(--rp-border-subtle)] pt-4 sm:grid-cols-3 sm:items-end">
                <FormField id="res-status" label="Workflow Status">
                  <Select
                    id="res-status"
                    value={status}
                    onChange={(e) => setStatus(e.target.value as PublishStatus)}
                  >
                    <option value="draft">Draft</option>
                    <option value="in_review">Pending Review</option>
                    {canPublish ? <option value="scheduled">Scheduled</option> : null}
                    {canPublish ? <option value="published">Published</option> : null}
                    {canPublish ? <option value="archived">Archived</option> : null}
                  </Select>
                </FormField>

                <FormField id="res-sched" label="Schedule Timestamp (if Scheduled)">
                  <Input
                    id="res-sched"
                    type="datetime-local"
                    disabled={status !== 'scheduled'}
                    value={scheduledLocal}
                    onChange={(e) => setScheduledLocal(e.target.value)}
                  />
                </FormField>

                <label className="flex items-start gap-2 rounded-md border border-[var(--rp-border-subtle)] bg-[var(--rp-bg-canvas)] p-2.5 text-xs text-[var(--rp-text-primary)]">
                  <input
                    type="checkbox"
                    checked={isVerified}
                    onChange={(e) => setIsVerified(e.target.checked)}
                    className="mt-0.5"
                  />
                  <span>
                    <strong>Verified Research &amp; Sources</strong> (never invent statistics;
                    required before scheduling or publishing)
                  </span>
                </label>
              </div>

              <div className="flex items-center gap-2">
                <Button type="submit" variant="primary" size="sm" loading={saving}>
                  {editingId ? 'Save Changes' : 'Save Entry'}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    resetForm();
                    setFormOpen(false);
                  }}
                >
                  Cancel
                </Button>
              </div>
            </form>
          </CardBody>
        </Card>
      ) : null}

      <div className="grid gap-3 rounded-lg border border-[var(--rp-border-subtle)] bg-[var(--rp-bg-surface)] p-4 sm:grid-cols-[1fr_220px_180px]">
        <Input
          type="search"
          placeholder="Search title, slug, or sector..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <Select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
          <option value="all">All 10 Industry Categories</option>
          {FUTURE_RESEARCH_CATEGORIES.map((cat) => (
            <option key={cat.slug} value={cat.slug}>
              {cat.name}
            </option>
          ))}
        </Select>
        <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="all">All Statuses</option>
          <option value="published">Published</option>
          <option value="scheduled">Scheduled</option>
          <option value="in_review">Pending Review</option>
          <option value="draft">Draft</option>
          <option value="archived">Archived</option>
        </Select>
      </div>

      <BulkActionBar
        section={isStudies ? 'future' : 'research'}
        selectedIds={selectedIds}
        canPublish={canPublish}
        onClear={() => setSelectedIds([])}
        onCompleted={async (fb) => {
          setFeedback(fb);
          if (fb.type === 'success') await reloadRows();
        }}
      />

      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[var(--rp-border-subtle)] bg-[var(--rp-bg-canvas)] font-mono text-[11px] text-[var(--rp-text-muted)]">
              <tr>
                <th className="w-10 px-4 py-3">
                  <input
                    type="checkbox"
                    aria-label="Select all visible research records"
                    checked={
                      visibleRows.length > 0 &&
                      visibleRows.every((r) => selectedIds.includes(r.id))
                    }
                    onChange={(e) =>
                      setSelectedIds(e.target.checked ? visibleRows.map((r) => r.id) : [])
                    }
                  />
                </th>
                <th className="px-4 py-3">Title &amp; Category</th>
                <th className="px-4 py-3">Evidence</th>
                <th className="px-4 py-3">Verified</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--rp-border-subtle)]">
              {visibleRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-8 text-center text-sm text-[var(--rp-text-muted)]"
                  >
                    No PostgreSQL research entries match this filter yet.
                  </td>
                </tr>
              ) : (
                visibleRows.map((row) => {
                  const statsCount = parseJsonArray(row.statistics).length;
                  const chartsCount = parseJsonArray(row.charts).length;
                  const refsCount = parseJsonArray(row.references_list).length;
                  return (
                    <tr key={row.id}>
                      <td className="px-4 py-3">
                        <input
                          type="checkbox"
                          aria-label={`Select ${row.title}`}
                          checked={selectedIds.includes(row.id)}
                          onChange={() =>
                            setSelectedIds((prev) =>
                              prev.includes(row.id)
                                ? prev.filter((item) => item !== row.id)
                                : [...prev, row.id]
                            )
                          }
                        />
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-[var(--rp-text-primary)]">{row.title}</p>
                        <p className="text-xs text-[var(--rp-text-muted)]">
                          {String(row.research_category ?? row.sector ?? '')} · /{row.slug}
                        </p>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-[var(--rp-text-secondary)]">
                        {statsCount} stats · {chartsCount} charts · {refsCount} refs
                        {!isStudies ? (row.report_media_id ? ' · PDF attached' : ' · No PDF') : ''}
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={row.is_verified ? 'positive' : 'warning'}>
                          {row.is_verified ? 'Verified' : 'Unverified'}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={STATUS_BADGE[row.status] ?? 'neutral'}>{row.status}</Badge>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex flex-wrap gap-1.5">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => openEditRow(row)}
                          >
                            Edit
                          </Button>
                          {canPublish && row.status !== 'published' ? (
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() =>
                                setConfirmState({
                                  open: true,
                                  title: 'Publish verified research?',
                                  description: `Publish "${row.title}" immediately to public pages.`,
                                  confirmLabel: 'Publish',
                                  destructive: false,
                                  onConfirm: async () => {
                                    await apiRequest(apiEndpoint, {
                                      method: 'PATCH',
                                      body: buildPayloadFromRow(row, 'published'),
                                    });
                                    await reloadRows();
                                    setFeedback({
                                      type: 'success',
                                      text: `Published "${row.title}".`,
                                    });
                                  },
                                })
                              }
                            >
                              Publish
                            </Button>
                          ) : null}
                          {canPublish ? (
                            <Button
                              type="button"
                              variant="danger"
                              size="sm"
                              onClick={() =>
                                setConfirmState({
                                  open: true,
                                  title: 'Delete research record permanently?',
                                  description: `Delete "${row.title}" permanently from PostgreSQL.`,
                                  confirmLabel: 'Delete',
                                  destructive: true,
                                  onConfirm: async () => {
                                    await apiRequest(`${apiEndpoint}?id=${row.id}`, {
                                      method: 'DELETE',
                                    });
                                    await reloadRows();
                                    setFeedback({
                                      type: 'success',
                                      text: `Deleted "${row.title}".`,
                                    });
                                  },
                                })
                              }
                            >
                              Delete
                            </Button>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <ConfirmDialog
        open={Boolean(confirmState?.open)}
        title={confirmState?.title ?? ''}
        description={confirmState?.description ?? ''}
        confirmLabel={confirmState?.confirmLabel}
        destructive={confirmState?.destructive}
        loading={confirmLoading}
        onConfirm={async () => {
          if (!confirmState) return;
          setConfirmLoading(true);
          try {
            await confirmState.onConfirm();
          } catch (error) {
            setFeedback({
              type: 'error',
              text: error instanceof Error ? error.message : 'Action failed.',
            });
          } finally {
            setConfirmLoading(false);
            setConfirmState(null);
          }
        }}
        onCancel={() => setConfirmState(null)}
      />
    </div>
  );
}
