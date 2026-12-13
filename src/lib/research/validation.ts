import { BadRequestError, ForbiddenError } from '@/lib/api/errors';
import { canPublishContent, type PlatformRoleSlug } from '@/lib/auth/rbac';
import { FUTURE_RESEARCH_CATEGORIES } from '@/config/future-industries';
import {
  isValidExternalHttpUrl,
  isValidUuid,
  resolveLifecycleTimestamps,
  slugifyText,
  VALID_PUBLISH_STATUSES,
} from '@/lib/cms/validation';
import type {
  IndustryDossierSections,
  ResearchChartSeries,
  ResearchReferenceItem,
  ResearchStatisticItem,
} from '@/types/content';
import type { Json, PublishStatus } from '@/types/database';

const VALID_RESEARCH_CATEGORIES = new Set(FUTURE_RESEARCH_CATEGORIES.map((c) => c.slug));
export const MAX_PDF_BYTES = 50 * 1024 * 1024; // 50 MiB matching research-reports bucket

export function validatePdfUploadFile(file: File | null): File {
  if (!file) {
    throw new BadRequestError('A PDF file must be selected for upload.');
  }
  if (file.type !== 'application/pdf') {
    throw new BadRequestError('Only application/pdf research reports are permitted.');
  }
  if (file.size <= 0 || file.size > MAX_PDF_BYTES) {
    throw new BadRequestError('PDF size must be between 1 byte and 50 MB.');
  }
  return file;
}

export function validateStatisticsArray(
  rawStats: readonly Partial<ResearchStatisticItem>[] | undefined
): ResearchStatisticItem[] {
  const cleaned: ResearchStatisticItem[] = [];

  for (const s of rawStats ?? []) {
    const label = s.label?.trim() ?? '';
    const value = s.value !== undefined && s.value !== null ? String(s.value).trim() : '';
    const sourceName = s.sourceName?.trim() ?? '';
    const sourceUrl = s.sourceUrl?.trim() ?? '';
    if (!label && !value && !sourceName && !sourceUrl) continue;

    if (!label || !value) {
      throw new BadRequestError('Every statistic entry must have both a label and a verified value.');
    }
    if (!sourceName || !isValidExternalHttpUrl(sourceUrl)) {
      throw new BadRequestError(
        `Statistic "${label}" requires a cited source name and valid http(s):// source URL (never invent statistics).`
      );
    }

    const kind = s.kind === 'forecast' ? 'forecast' : 'factual';
    cleaned.push({
      label: label.slice(0, 120),
      value: value.slice(0, 60),
      unit: s.unit?.trim().slice(0, 40) || undefined,
      period: s.period?.trim().slice(0, 40) || undefined,
      sourceName: sourceName.slice(0, 120),
      sourceUrl,
      kind,
    });
  }

  return cleaned;
}

export function validateChartsArray(
  rawCharts: readonly Partial<ResearchChartSeries>[] | undefined
): ResearchChartSeries[] {
  const cleaned: ResearchChartSeries[] = [];

  for (const c of rawCharts ?? []) {
    const title = c.title?.trim() ?? '';
    const unit = c.unit?.trim() ?? '';
    const sourceName = c.sourceName?.trim() ?? '';
    const pts = (c.points ?? []).filter(
      (p) => p && typeof p.label === 'string' && p.label.trim().length > 0
    );

    if (!title && pts.length === 0) continue;

    if (!title || !unit || !sourceName) {
      throw new BadRequestError('Every research chart requires a title, unit, and source attribution.');
    }
    if (pts.length < 2) {
      throw new BadRequestError(`Chart "${title}" requires at least 2 valid numeric data points.`);
    }

    const normalizedPts = pts.map((p) => {
      const n = Number(p.value);
      if (!Number.isFinite(n)) {
        throw new BadRequestError(`Chart "${title}" contains a non-numeric value for "${p.label}".`);
      }
      return { label: p.label.trim().slice(0, 32), value: n };
    });

    cleaned.push({
      title: title.slice(0, 120),
      unit: unit.slice(0, 40),
      chartType: c.chartType === 'line' ? 'line' : 'bar',
      kind: c.kind === 'forecast' ? 'forecast' : 'factual',
      sourceName: sourceName.slice(0, 120),
      points: normalizedPts,
    });
  }

  return cleaned;
}

export function validateReferencesArray(
  rawRefs: readonly Partial<ResearchReferenceItem>[] | undefined
): ResearchReferenceItem[] {
  const cleaned: ResearchReferenceItem[] = [];

  for (const r of rawRefs ?? []) {
    const title = r.title?.trim() ?? '';
    const url = r.url?.trim() ?? '';
    if (!title && !url) continue;

    if (!title || !isValidExternalHttpUrl(url)) {
      throw new BadRequestError(`Reference "${title || url}" requires a title and valid http(s):// URL.`);
    }

    cleaned.push({
      title: title.slice(0, 160),
      url,
      sourceType: r.sourceType?.trim() || 'primary_source',
      publishedLabel: r.publishedLabel?.trim() || undefined,
      classification: r.classification === 'forecast_opinion' ? 'forecast_opinion' : 'factual',
    });
  }

  return cleaned;
}

function assertResearchGate(options: {
  status: PublishStatus;
  isVerified: boolean;
  references: ResearchReferenceItem[];
  actorRole: PlatformRoleSlug;
  scheduledAt?: string | null;
  existingPublishedAt?: string | null;
}) {
  if (!VALID_PUBLISH_STATUSES.includes(options.status)) {
    throw new BadRequestError(`Unsupported research status "${options.status}".`);
  }

  if (
    (options.status === 'scheduled' ||
      options.status === 'published' ||
      options.status === 'archived') &&
    !canPublishContent(options.actorRole)
  ) {
    throw new ForbiddenError(
      `Role "${options.actorRole}" can author drafts and submit for review, but only editors and admins may schedule, publish, or archive research.`
    );
  }

  if (options.status === 'published' || options.status === 'scheduled') {
    if (!options.isVerified) {
      throw new BadRequestError(
        'Research must be verified before scheduling or publishing to public pages.'
      );
    }
    if (options.references.length === 0) {
      throw new BadRequestError(
        'At least one verified primary reference citation is required before publishing or scheduling.'
      );
    }
  }

  return resolveLifecycleTimestamps({
    status: options.status,
    scheduledAt: options.scheduledAt,
    existingPublishedAt: options.existingPublishedAt,
  });
}

export interface IndustryStudyMutationInput {
  id?: string;
  title?: string;
  slug?: string;
  researchCategory?: string;
  horizonYears?: string | number;
  projectedCagr?: string | number | null;
  summary?: string;
  methodology?: string;
  keyFindings?: string[];
  sections?: Partial<IndustryDossierSections>;
  statistics?: Partial<ResearchStatisticItem>[];
  charts?: Partial<ResearchChartSeries>[];
  references?: Partial<ResearchReferenceItem>[];
  isVerified?: boolean;
  scheduledAt?: string | null;
  status?: string;
}

export function validateIndustryStudyInput(
  input: IndustryStudyMutationInput,
  options: { actorRole: PlatformRoleSlug; existingPublishedAt?: string | null }
) {
  const title = input.title?.trim() ?? '';
  const slug = slugifyText(input.slug?.trim() || title);
  const researchCategory = input.researchCategory?.trim() || 'artificial-intelligence';
  const catMeta = FUTURE_RESEARCH_CATEGORIES.find((c) => c.slug === researchCategory);

  if (title.length < 4 || !slug) {
    throw new BadRequestError('Industry study title (min 4 chars) and valid slug are required.');
  }
  if (!VALID_RESEARCH_CATEGORIES.has(researchCategory) || !catMeta) {
    throw new BadRequestError(`Unsupported research industry category "${researchCategory}".`);
  }

  const summary = input.summary?.trim() ?? '';
  if (summary.length < 15) {
    throw new BadRequestError('Executive summary must be at least 15 characters.');
  }

  const horizonYears = Math.max(1, Math.min(30, Math.round(Number(input.horizonYears ?? 5))));
  let projectedCagr: number | null = null;
  if (
    input.projectedCagr !== '' &&
    input.projectedCagr !== null &&
    input.projectedCagr !== undefined
  ) {
    const parsed = Number(input.projectedCagr);
    if (!Number.isFinite(parsed) || parsed < -100 || parsed > 500) {
      throw new BadRequestError('Projected CAGR (%) must be a realistic finite number or left blank.');
    }
    projectedCagr = parsed;
  }

  const s = input.sections ?? {};
  const sections: IndustryDossierSections = {
    overview: s.overview?.trim() || '',
    currentSituation: s.currentSituation?.trim() || '',
    importantCompanies: s.importantCompanies?.trim() || '',
    governmentInitiatives: s.governmentInitiatives?.trim() || '',
    marketDevelopments: s.marketDevelopments?.trim() || '',
    growthDrivers: s.growthDrivers?.trim() || '',
    challenges: s.challenges?.trim() || '',
    potentialOpportunities: s.potentialOpportunities?.trim() || '',
    futureOutlook: s.futureOutlook?.trim() || '',
  };

  const statistics = validateStatisticsArray(input.statistics);
  const charts = validateChartsArray(input.charts);
  const references = validateReferencesArray(input.references);
  const isVerified = Boolean(input.isVerified);
  const status = (input.status?.trim() || 'draft') as PublishStatus;

  const { scheduledAt, publishedAt } = assertResearchGate({
    status,
    isVerified,
    references,
    actorRole: options.actorRole,
    scheduledAt: input.scheduledAt,
    existingPublishedAt: options.existingPublishedAt,
  });

  if (status === 'published' || status === 'scheduled') {
    const emptyKeys = (Object.keys(sections) as Array<keyof IndustryDossierSections>).filter(
      (k) => sections[k].length < 10
    );
    if (emptyKeys.length > 0) {
      throw new BadRequestError(
        `All 9 industry sections must be populated before publishing/scheduling (incomplete: ${emptyKeys.join(', ')}).`
      );
    }
  }

  return {
    title,
    slug,
    research_category: researchCategory,
    sector: catMeta.name,
    horizon_years: horizonYears,
    projected_cagr: projectedCagr,
    summary,
    methodology:
      input.methodology?.trim() ||
      'Primary source review with factual metrics separated cleanly from forecasts.',
    key_findings: (input.keyFindings ?? []).map((f) => f.trim()).filter(Boolean) as unknown as Json,
    sections: sections as unknown as Json,
    statistics: statistics as unknown as Json,
    charts: charts as unknown as Json,
    references_list: references as unknown as Json,
    is_verified: isVerified,
    status,
    scheduled_at: scheduledAt,
    published_at: publishedAt,
  };
}

export interface ResearchReportMutationInput {
  id?: string;
  title?: string;
  slug?: string;
  researchCategory?: string;
  industryResearchId?: string | null;
  summary?: string;
  bodyMarkdown?: string;
  forecastNotice?: string;
  reportMediaId?: string | null;
  pageCount?: string | number | null;
  isSubscriberOnly?: boolean;
  statistics?: Partial<ResearchStatisticItem>[];
  charts?: Partial<ResearchChartSeries>[];
  references?: Partial<ResearchReferenceItem>[];
  isVerified?: boolean;
  scheduledAt?: string | null;
  status?: string;
}

export function validateResearchReportInput(
  input: ResearchReportMutationInput,
  options: { actorRole: PlatformRoleSlug; existingPublishedAt?: string | null }
) {
  const title = input.title?.trim() ?? '';
  const slug = slugifyText(input.slug?.trim() || title);
  const researchCategory = input.researchCategory?.trim() || 'artificial-intelligence';

  if (title.length < 4 || !slug) {
    throw new BadRequestError('Research report title (min 4 chars) and slug are required.');
  }
  if (!VALID_RESEARCH_CATEGORIES.has(researchCategory)) {
    throw new BadRequestError(`Unsupported research category "${researchCategory}".`);
  }

  const industryResearchId = input.industryResearchId?.trim() || null;
  if (industryResearchId && !isValidUuid(industryResearchId)) {
    throw new BadRequestError('Invalid linked industry study ID.');
  }

  const reportMediaId = input.reportMediaId?.trim() || null;
  if (reportMediaId && !isValidUuid(reportMediaId)) {
    throw new BadRequestError('Invalid uploaded PDF media record ID.');
  }

  const summary = input.summary?.trim() ?? '';
  if (summary.length < 15) {
    throw new BadRequestError('Report executive summary must be at least 15 characters.');
  }

  let pageCount: number | null = null;
  if (input.pageCount !== '' && input.pageCount !== null && input.pageCount !== undefined) {
    const parsed = Math.round(Number(input.pageCount));
    if (!Number.isFinite(parsed) || parsed <= 0) {
      throw new BadRequestError('Page count must be a positive integer or blank.');
    }
    pageCount = parsed;
  }

  const statistics = validateStatisticsArray(input.statistics);
  const charts = validateChartsArray(input.charts);
  const references = validateReferencesArray(input.references);
  const isVerified = Boolean(input.isVerified);
  const status = (input.status?.trim() || 'draft') as PublishStatus;

  const { scheduledAt, publishedAt } = assertResearchGate({
    status,
    isVerified,
    references,
    actorRole: options.actorRole,
    scheduledAt: input.scheduledAt,
    existingPublishedAt: options.existingPublishedAt,
  });

  return {
    title,
    slug,
    research_category: researchCategory,
    industry_research_id: industryResearchId,
    summary,
    body_markdown: input.bodyMarkdown?.trim() || '',
    forecast_notice:
      input.forecastNotice?.trim() ||
      'Editorial Distinction: Factual metrics include direct primary citations; analytical scenarios represent staff opinions rather than guarantees.',
    report_media_id: reportMediaId,
    page_count: pageCount,
    is_subscriber_only: Boolean(input.isSubscriberOnly),
    statistics: statistics as unknown as Json,
    charts: charts as unknown as Json,
    references_list: references as unknown as Json,
    is_verified: isVerified,
    status,
    scheduled_at: scheduledAt,
    published_at: publishedAt,
  };
}
