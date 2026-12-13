import type { MarketDirection } from '@/components/cards/MarketCard';
import type { IpoStatus, LaunchStatus, MarketDataStatus } from '@/types/database';
import type { VerticalSlug } from '@/types/domain';

export type DataOrigin = 'supabase' | 'sample';

export interface PaginatedResult<T> {
  items: T[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
  dataOrigin: DataOrigin;
}

export interface ArticleSourceItem {
  name: string;
  url: string;
  type: string;
  publishedLabel?: string;
  isPrimary?: boolean;
}

export interface ArticleItem {
  id: string;
  slug: string;
  categorySlug: VerticalSlug;
  categoryName: string;
  categoryShortLabel: string;
  title: string;
  subtitle: string;
  summary: string;
  contentMarkdown: string;
  coverImageUrl?: string;
  coverImageAlt?: string;
  coverImageCaption?: string;
  authorName: string;
  authorTitle: string;
  readTimeMinutes: number;
  isFeatured: boolean;
  isBreaking: boolean;
  publishedAt: string;
  scheduledAt?: string | null;
  seoTitle?: string;
  seoDescription?: string;
  moduleBeat?: string;
  moduleMeta?: {
    companyOrOrg?: string;
    highlightLabel?: string;
  };
  tags: string[];
  sources: ArticleSourceItem[];
  isSample: boolean;
}

export interface MarketUpdateItem {
  id: string;
  symbol: string;
  name: string;
  exchange: string;
  assetClass: string;
  valueLabel: string;
  deltaLabel: string;
  direction: MarketDirection;
  currency: string;
  summary: string;
  sourceName: string;
  providerName: string;
  dataStatus: MarketDataStatus;
  delayMinutes: number;
  isDailySummary: boolean;
  recordedAt: string;
  hasVerifiedValue: boolean;
  isSample: boolean;
  sparkline?: number[];
  projectedTargetLabel?: string;
  projectedDeltaLabel?: string;
}

export interface IpoItem {
  id: string;
  slug: string;
  companyName: string;
  exchange: string;
  sector: string;
  ipoStatus: IpoStatus;
  priceBandLabel: string;
  lotSize: number;
  issueSizeCrores: number;
  subscriptionLabel: string;
  openDate: string;
  closeDate: string;
  listingDate: string;
  notes: string;
  isSample: boolean;
}

export interface GovernmentSchemeItem {
  id: string;
  slug: string;
  title: string;
  schemeCategory: string;
  ministry: string;
  jurisdiction: string;
  sectorFocus: string;
  description: string;
  eligibilitySummary: string;
  benefitsSummary: string;
  applicationProcedure: string;
  outlayCrores: number;
  officialUrl: string;
  isVerified: boolean;
  publishedAt: string;
  isSample: boolean;
}

export interface UpcomingLaunchItem {
  id: string;
  slug: string;
  title: string;
  organization: string;
  launchType: string;
  region: string;
  expectedWindow: string;
  launchStatus: LaunchStatus;
  summary: string;
  sourceName: string;
  referenceUrl: string;
  isVerified: boolean;
  publishedAt: string;
  isSample: boolean;
}

export interface DeveloperProjectItem {
  id: string;
  slug: string;
  name: string;
  entryType: string;
  maintainer: string;
  repoUrl?: string;
  homepageUrl?: string;
  primaryLanguage: string;
  license: string;
  ecosystemTag: string;
  releaseOrEventLabel?: string;
  starsSnapshot: number;
  summary: string;
  isVerified: boolean;
  publishedAt: string;
  isSample: boolean;
}

export interface ResearchStatisticItem {
  label: string;
  value: string;
  unit?: string;
  period?: string;
  sourceName: string;
  sourceUrl: string;
  kind: 'factual' | 'forecast';
}

export interface ResearchChartPoint {
  label: string;
  value: number;
}

export interface ResearchChartSeries {
  title: string;
  unit: string;
  chartType: 'bar' | 'line';
  kind: 'factual' | 'forecast';
  sourceName: string;
  points: ResearchChartPoint[];
}

export interface ResearchReferenceItem {
  title: string;
  url: string;
  sourceType: string;
  publishedLabel?: string;
  classification: 'factual' | 'forecast_opinion';
}

export interface IndustryDossierSections {
  overview: string;
  currentSituation: string;
  importantCompanies: string;
  governmentInitiatives: string;
  marketDevelopments: string;
  growthDrivers: string;
  challenges: string;
  potentialOpportunities: string;
  futureOutlook: string;
}

export interface IndustryResearchItem {
  id: string;
  slug: string;
  title: string;
  researchCategory: string;
  sector: string;
  horizonYears: number;
  projectedCagr: number | null;
  summary: string;
  methodology: string;
  keyFindings: string[];
  sections: IndustryDossierSections;
  statistics: ResearchStatisticItem[];
  charts: ResearchChartSeries[];
  references: ResearchReferenceItem[];
  isVerified: boolean;
  publishedAt: string;
  isSample: boolean;
}

export interface ResearchReportItem {
  id: string;
  slug: string;
  title: string;
  researchCategory: string;
  summary: string;
  bodyMarkdown: string;
  sectorLabel: string;
  pageCount: number | null;
  isSubscriberOnly: boolean;
  downloadCount: number;
  hasPdfAsset: boolean;
  forecastNotice: string;
  statistics: ResearchStatisticItem[];
  charts: ResearchChartSeries[];
  references: ResearchReferenceItem[];
  isVerified: boolean;
  publishedAt: string;
  isSample: boolean;
}

export interface SearchHit {
  id: string;
  kind:
    | 'Article'
    | 'IPO'
    | 'Policy Scheme'
    | 'Launch'
    | 'OSS Project'
    | 'Future Dossier'
    | 'Research Report';
  categorySlug: VerticalSlug;
  categoryLabel: string;
  title: string;
  summary: string;
  href: string;
  dateLabel: string;
  isSample: boolean;
}

export interface PublicWebsiteVisibilitySettings {
  siteName: string;
  tagline: string;
  maintenanceMode: boolean;
  breakingTickerEnabled: boolean;
  hiddenSections: string[];
  siteAnnouncement: string;
}
