import { cache } from 'react';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { getPublicEnv, isSupabasePublicConfigured } from '@/config/env';
import {
  FUTURE_RESEARCH_CATEGORIES,
  getFutureIndustryBySlug,
} from '@/config/future-industries';
import { getVerticalBySlug, INTELLIGENCE_VERTICALS } from '@/config/verticals';
import { matchesArticleBeat } from '@/config/module-beats';
import { buildPublicMediaObjectUrl } from '@/lib/cms/revalidation';
import {
  promoteDueScheduledArticles,
  promoteDueScheduledModuleRecords,
} from '@/lib/cms/service';
import {
  CANONICAL_MARKET_INSTRUMENTS,
  fetchLicensedProviderQuotes,
  formatMarketNumericValue,
  licensedQuoteToMarketItem,
} from '@/lib/markets/provider';
import {
  getAllLiveBenchmarkSeries,
  seriesPayloadToMarketItem,
  type LiveMarketSeriesPayload,
} from '@/lib/markets/live-series';
import {
  getExternalPredictionFeeds,
  type ExternalPredictionFeedsPayload,
} from '@/lib/markets/prediction-feeds';
import {
  SAMPLE_ARTICLES,
  SAMPLE_DEVELOPER_PROJECTS,
  SAMPLE_GOVERNMENT_SCHEMES,
  SAMPLE_INDUSTRY_RESEARCH,
  SAMPLE_IPOS,
  SAMPLE_MARKET_UPDATES,
  SAMPLE_RESEARCH_REPORTS,
  SAMPLE_UPCOMING_LAUNCHES,
} from '@/lib/data/sample-content';
import type {
  ArticleItem,
  DataOrigin,
  DeveloperProjectItem,
  GovernmentSchemeItem,
  IndustryDossierSections,
  IndustryResearchItem,
  IpoItem,
  MarketUpdateItem,
  PaginatedResult,
  PublicWebsiteVisibilitySettings,
  ResearchChartSeries,
  ResearchReferenceItem,
  ResearchReportItem,
  ResearchStatisticItem,
  SearchHit,
  UpcomingLaunchItem,
} from '@/types/content';
import type { Database } from '@/types/database';
import type { VerticalSlug } from '@/types/domain';

function createPublicReadClient(): SupabaseClient<Database> | null {
  if (!isSupabasePublicConfigured()) return null;
  const { supabaseUrl, supabaseAnonKey } = getPublicEnv();
  if (!supabaseUrl || !supabaseAnonKey) return null;

  return createClient<Database>(supabaseUrl, supabaseAnonKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

function paginateArray<T>(
  items: readonly T[],
  page: number,
  pageSize: number,
  dataOrigin: DataOrigin
): PaginatedResult<T> {
  const safeSize = Math.max(1, pageSize);
  const totalCount = items.length;
  const totalPages = Math.max(1, Math.ceil(totalCount / safeSize));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const start = (safePage - 1) * safeSize;

  return {
    items: items.slice(start, start + safeSize),
    totalCount,
    page: safePage,
    pageSize: safeSize,
    totalPages,
    dataOrigin,
  };
}

interface RawArticleJoinRow {
  id: string;
  slug: string;
  title: string;
  subtitle: string | null;
  summary: string;
  content_markdown: string;
  read_time_minutes: number;
  is_featured: boolean;
  is_breaking: boolean;
  published_at: string | null;
  scheduled_at: string | null;
  seo_title: string | null;
  seo_description: string | null;
  metadata: {
    moduleBeat?: string;
    moduleMeta?: {
      companyOrOrg?: string;
      highlightLabel?: string;
    };
  } | null;
  created_at: string;
  categories: { slug: string; name: string; short_label: string } | null;
  authors: { display_name: string; role_title: string } | null;
  media_library: {
    bucket_id: string;
    storage_path: string;
    alt_text: string;
    caption: string | null;
  } | null;
  article_tags: Array<{ tags: { name: string } | null }> | null;
  article_sources: Array<{
    source_name: string;
    source_url: string;
    source_type: string;
    published_label: string | null;
    is_primary: boolean;
  }> | null;
}

function mapSupabaseArticle(row: RawArticleJoinRow): ArticleItem {
  const categorySlug = (row.categories?.slug as VerticalSlug) ?? 'business-startups';
  const fallbackVertical = getVerticalBySlug(categorySlug);
  const coverImageUrl = buildPublicMediaObjectUrl(
    row.media_library?.bucket_id,
    row.media_library?.storage_path
  );

  return {
    id: row.id,
    slug: row.slug,
    categorySlug,
    categoryName: row.categories?.name ?? fallbackVertical?.name ?? 'Business & Startups',
    categoryShortLabel:
      row.categories?.short_label ?? fallbackVertical?.shortLabel ?? 'Intelligence',
    title: row.title,
    subtitle: row.subtitle ?? '',
    summary: row.summary,
    contentMarkdown: row.content_markdown,
    coverImageUrl,
    coverImageAlt: row.media_library?.alt_text ?? undefined,
    coverImageCaption: row.media_library?.caption ?? undefined,
    authorName: row.authors?.display_name ?? 'REDIC PULSE Desk',
    authorTitle: row.authors?.role_title ?? 'Editorial Staff',
    readTimeMinutes: row.read_time_minutes,
    isFeatured: row.is_featured,
    isBreaking: row.is_breaking,
    publishedAt: row.published_at ?? row.created_at,
    scheduledAt: row.scheduled_at,
    seoTitle: row.seo_title ?? undefined,
    seoDescription: row.seo_description ?? undefined,
    moduleBeat: row.metadata?.moduleBeat ?? undefined,
    moduleMeta: row.metadata?.moduleMeta
      ? {
          companyOrOrg: row.metadata.moduleMeta.companyOrOrg,
          highlightLabel: row.metadata.moduleMeta.highlightLabel,
        }
      : undefined,
    tags: (row.article_tags ?? [])
      .map((entry) => entry.tags?.name)
      .filter((name): name is string => Boolean(name)),
    sources: (row.article_sources ?? []).map((src) => ({
      name: src.source_name,
      url: src.source_url,
      type: src.source_type,
      publishedLabel: src.published_label ?? undefined,
      isPrimary: src.is_primary,
    })),
    isSample: false,
  };
}

export async function getPaginatedArticles(options: {
  categorySlug?: VerticalSlug;
  moduleBeat?: string;
  query?: string;
  breakingOnly?: boolean;
  featuredOnly?: boolean;
  page?: number;
  pageSize?: number;
} = {}): Promise<PaginatedResult<ArticleItem>> {
  const {
    categorySlug,
    moduleBeat,
    query,
    breakingOnly,
    featuredOnly,
    page = 1,
    pageSize = 6,
  } = options;
  const supabase = createPublicReadClient();

  if (supabase) {
    try {
      await promoteDueScheduledArticles().catch(() => undefined);

      let categoryIdFilter: string | null = null;
      if (categorySlug) {
        const { data: catRow } = await supabase
          .from('categories')
          .select('id')
          .eq('slug', categorySlug)
          .maybeSingle();
        if (catRow?.id) {
          categoryIdFilter = catRow.id;
        }
      }

      let dbQuery = supabase
        .from('articles')
        .select(
          'id, slug, title, subtitle, summary, content_markdown, read_time_minutes, is_featured, is_breaking, published_at, scheduled_at, seo_title, seo_description, metadata, created_at, categories(slug, name, short_label), authors(display_name, role_title), media_library(bucket_id, storage_path, alt_text, caption), article_tags(tags(name)), article_sources(source_name, source_url, source_type, published_label, is_primary)',
          { count: 'exact' }
        )
        .eq('status', 'published')
        .order('published_at', { ascending: false, nullsFirst: false });

      if (categoryIdFilter) {
        dbQuery = dbQuery.eq('category_id', categoryIdFilter);
      }
      if (breakingOnly) {
        dbQuery = dbQuery.eq('is_breaking', true);
      }
      if (featuredOnly) {
        dbQuery = dbQuery.eq('is_featured', true);
      }
      if (query && query.trim().length > 0) {
        const q = query.trim();
        dbQuery = dbQuery.or(`title.ilike.%${q}%,summary.ilike.%${q}%`);
      }

      const safeSize = Math.max(1, pageSize);
      const safePage = Math.max(1, page);
      const from = (safePage - 1) * safeSize;
      const to = from + safeSize - 1;

      const hasBeatFilter = Boolean(moduleBeat && moduleBeat !== 'all');
      const { data, count, error } = hasBeatFilter
        ? await dbQuery.limit(100)
        : await dbQuery.range(from, to);

      if (!error && data) {
        const nowMs = Date.now();
        const rawRows = (data as unknown as RawArticleJoinRow[]).filter(
          (row) => !row.published_at || Date.parse(row.published_at) <= nowMs
        );

        if (rawRows.length > 0 || (count ?? 0) > 0) {
          const allMapped = rawRows.map(mapSupabaseArticle);
          if (hasBeatFilter) {
            const beatMatched = allMapped.filter((art) => matchesArticleBeat(art, moduleBeat));
            return paginateArray(beatMatched, safePage, safeSize, 'supabase');
          }

          const totalCount = count ?? allMapped.length;
          return {
            items: allMapped,
            totalCount,
            page: safePage,
            pageSize: safeSize,
            totalPages: Math.max(1, Math.ceil(totalCount / safeSize)),
            dataOrigin: 'supabase',
          };
        }

        // If DB has other published articles, return authentic empty filtered state instead of sample mix
        const { count: anyPublishedCount } = await supabase
          .from('articles')
          .select('id', { count: 'exact', head: true })
          .eq('status', 'published');

        if ((anyPublishedCount ?? 0) > 0) {
          return {
            items: [],
            totalCount: 0,
            page: safePage,
            pageSize: safeSize,
            totalPages: 1,
            dataOrigin: 'supabase',
          };
        }
      }
    } catch {
      // Fallback cleanly to development sample dataset below
    }
  }

  const normalizedQuery = query?.trim().toLowerCase() ?? '';
  const filtered = SAMPLE_ARTICLES.filter((article) => {
    if (categorySlug && article.categorySlug !== categorySlug) return false;
    if (breakingOnly && !article.isBreaking) return false;
    if (featuredOnly && !article.isFeatured) return false;
    if (moduleBeat && moduleBeat !== 'all' && !matchesArticleBeat(article, moduleBeat)) {
      return false;
    }
    if (normalizedQuery) {
      const haystack = [
        article.title,
        article.subtitle,
        article.summary,
        article.categoryName,
        ...article.tags,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(normalizedQuery);
    }
    return true;
  });

  return paginateArray(filtered, page, pageSize, 'sample');
}

export const getArticleBySlug = cache(async function getArticleBySlug(slug: string): Promise<{
  article: ArticleItem | null;
  related: ArticleItem[];
  dataOrigin: DataOrigin;
}> {
  const supabase = createPublicReadClient();

  if (supabase) {
    try {
      await promoteDueScheduledArticles().catch(() => undefined);

      const { data, error } = await supabase
        .from('articles')
        .select(
          'id, slug, title, subtitle, summary, content_markdown, read_time_minutes, is_featured, is_breaking, published_at, scheduled_at, seo_title, seo_description, metadata, created_at, categories(slug, name, short_label), authors(display_name, role_title), media_library(bucket_id, storage_path, alt_text, caption), article_tags(tags(name)), article_sources(source_name, source_url, source_type, published_label, is_primary)'
        )
        .eq('slug', slug)
        .eq('status', 'published')
        .maybeSingle();

      if (!error && data) {
        const typedRow = data as unknown as RawArticleJoinRow;
        if (!typedRow.published_at || Date.parse(typedRow.published_at) <= Date.now()) {
          const article = mapSupabaseArticle(typedRow);
          const relatedPage = await getPaginatedArticles({
            categorySlug: article.categorySlug,
            page: 1,
            pageSize: 4,
          });
          return {
            article,
            related: relatedPage.items.filter((item) => item.slug !== article.slug).slice(0, 3),
            dataOrigin: 'supabase',
          };
        }
      }
    } catch {
      // Fallback cleanly to sample lookup
    }
  }

  const sampleArticle = SAMPLE_ARTICLES.find((item) => item.slug === slug) ?? null;
  if (!sampleArticle) {
    return { article: null, related: [], dataOrigin: 'sample' };
  }

  const related = SAMPLE_ARTICLES.filter(
    (item) => item.slug !== sampleArticle.slug && item.categorySlug === sampleArticle.categorySlug
  );
  const supplemental =
    related.length >= 3
      ? related
      : [
          ...related,
          ...SAMPLE_ARTICLES.filter(
            (item) => item.slug !== sampleArticle.slug && item.categorySlug !== sampleArticle.categorySlug
          ),
        ];

  return {
    article: sampleArticle,
    related: supplemental.slice(0, 3),
    dataOrigin: 'sample',
  };
});

export async function getMarketUpdates(): Promise<{
  items: MarketUpdateItem[];
  liveSeries: LiveMarketSeriesPayload[];
  externalPredictions: ExternalPredictionFeedsPayload;
  dailySummaries: MarketUpdateItem[];
  configuredProviderName: string | null;
  checkedAtIso: string;
  dataOrigin: DataOrigin;
}> {
  const [
    { quotes: providerQuotes, configuredProviderName, checkedAtIso },
    liveSeries,
    externalPredictions,
  ] = await Promise.all([
    fetchLicensedProviderQuotes(),
    getAllLiveBenchmarkSeries('1mo'),
    getExternalPredictionFeeds(),
  ]);

  const seriesBySymbol = new Map<string, LiveMarketSeriesPayload>(
    liveSeries.map((entry) => [entry.symbol.toUpperCase(), entry])
  );

  const supabase = createPublicReadClient();
  const dbLatestBySymbol = new Map<string, MarketUpdateItem>();
  const dailySummaries: MarketUpdateItem[] = [];
  let hasSupabaseData = false;

  if (supabase) {
    try {
      const { data, error } = await supabase
        .from('market_updates')
        .select('*')
        .eq('status', 'published')
        .order('recorded_at', { ascending: false })
        .limit(40);

      if (!error && data && data.length > 0) {
        const nowMs = Date.now();
        const visibleRows = data.filter(
          (row) => !row.published_at || Date.parse(row.published_at) <= nowMs
        );
        hasSupabaseData = visibleRows.length > 0;

        for (const row of visibleRows) {
          const hasValue =
            row.data_status !== 'unavailable' &&
            row.current_value !== null &&
            Number.isFinite(Number(row.current_value));

          const symSeries = seriesBySymbol.get(row.symbol.toUpperCase());
          const tailObserved = symSeries ? symSeries.observed.slice(-14).map((p) => p.value) : [];
          const tailForecast = symSeries
            ? symSeries.forecast.slice(0, 4).map((p) => p.projected)
            : [];

          const mapped: MarketUpdateItem = {
            id: row.id,
            symbol: row.symbol,
            name: row.name,
            exchange: row.exchange,
            assetClass: row.asset_class,
            valueLabel: hasValue
              ? formatMarketNumericValue(Number(row.current_value), row.currency, row.asset_class)
              : 'Unavailable',
            deltaLabel: !hasValue
              ? 'UNAVAILABLE'
              : `${Number(row.change_percent) >= 0 ? '+' : ''}${Number(row.change_percent).toFixed(2)}%`,
            direction: hasValue ? row.direction : 'awaiting-feed',
            currency: row.currency,
            summary: row.summary ?? '',
            sourceName: row.source_name,
            providerName: row.provider_name || row.source_name,
            dataStatus: hasValue ? row.data_status : 'unavailable',
            delayMinutes: hasValue ? row.delay_minutes : 0,
            isDailySummary: Boolean(row.is_daily_summary),
            recordedAt: row.recorded_at,
            hasVerifiedValue: hasValue,
            isSample: false,
            sparkline: tailObserved.length > 1 ? [...tailObserved, ...tailForecast] : undefined,
          };

          if (row.is_daily_summary) {
            dailySummaries.push(mapped);
          } else if (!dbLatestBySymbol.has(row.symbol.toUpperCase())) {
            dbLatestBySymbol.set(row.symbol.toUpperCase(), mapped);
          }
        }
      }
    } catch {
      // Fall through gracefully to provider / public live series / unavailable slots
    }
  }

  // Build canonical 6 instruments (NIFTY 50, SENSEX, BANK NIFTY, GOLD, SILVER, USD/INR):
  // Prefer verified Supabase row -> licensed provider -> public live session feed -> explicit Unavailable
  const items: MarketUpdateItem[] = CANONICAL_MARKET_INSTRUMENTS.map((inst) => {
    const symSeries = seriesBySymbol.get(inst.symbol.toUpperCase());
    const seriesMapped = symSeries ? seriesPayloadToMarketItem(symSeries) : null;

    const fromDb = dbLatestBySymbol.get(inst.symbol.toUpperCase());
    if (fromDb) {
      return {
        ...fromDb,
        sparkline: fromDb.sparkline ?? seriesMapped?.sparkline,
        projectedTargetLabel: seriesMapped?.projectedTargetLabel,
        projectedDeltaLabel: seriesMapped?.projectedDeltaLabel,
      };
    }

    const fromProvider = providerQuotes.find((q) => q.symbol === inst.symbol);
    if (fromProvider && fromProvider.currentValue !== null) {
      const mappedProvider = licensedQuoteToMarketItem(fromProvider, 'provider', false);
      return {
        ...mappedProvider,
        sparkline: seriesMapped?.sparkline,
        projectedTargetLabel: seriesMapped?.projectedTargetLabel,
        projectedDeltaLabel: seriesMapped?.projectedDeltaLabel,
      };
    }

    if (seriesMapped && seriesMapped.hasVerifiedValue) {
      return seriesMapped;
    }

    return (
      SAMPLE_MARKET_UPDATES.find((s) => s.symbol === inst.symbol) ?? {
        id: `unavailable-${inst.symbol}`,
        symbol: inst.symbol,
        name: inst.name,
        exchange: inst.exchange,
        assetClass: inst.assetClass,
        valueLabel: 'Unavailable',
        deltaLabel: 'UNAVAILABLE',
        direction: 'awaiting-feed',
        currency: inst.currency,
        summary: '',
        sourceName: 'Licensed Provider Unconfigured',
        providerName: 'Unconfigured',
        dataStatus: 'unavailable',
        delayMinutes: 0,
        isDailySummary: false,
        recordedAt: checkedAtIso,
        hasVerifiedValue: false,
        isSample: !hasSupabaseData,
      }
    );
  });

  const anyLiveProviderValue = providerQuotes.some((q) => q.currentValue !== null);
  return {
    items,
    liveSeries,
    externalPredictions,
    dailySummaries,
    configuredProviderName:
      configuredProviderName ??
      (liveSeries.some((s) => s.currentValue !== null)
        ? 'Yahoo Finance / ECB Public Delayed Telemetry'
        : null),
    checkedAtIso,
    dataOrigin: hasSupabaseData || anyLiveProviderValue ? 'supabase' : 'sample',
  };
}

export async function getIpoInformation(): Promise<{
  items: IpoItem[];
  dataOrigin: DataOrigin;
}> {
  const supabase = createPublicReadClient();

  if (supabase) {
    try {
      const { data, error } = await supabase
        .from('ipo_information')
        .select('*')
        .eq('status', 'published')
        .order('open_date', { ascending: false, nullsFirst: false })
        .limit(12);

      if (!error && data && data.length > 0) {
        return {
          dataOrigin: 'supabase',
          items: data.map((row) => ({
            id: row.id,
            slug: row.slug,
            companyName: row.company_name,
            exchange: row.exchange,
            sector: row.sector,
            ipoStatus: row.ipo_status,
            priceBandLabel:
              row.price_band_min != null && row.price_band_max != null
                ? `₹${row.price_band_min} – ₹${row.price_band_max}`
                : 'TBD',
            lotSize: row.lot_size ?? 0,
            issueSizeCrores: Number(row.issue_size_crores ?? 0),
            subscriptionLabel:
              row.subscription_times != null ? `${row.subscription_times}x` : 'Awaiting',
            openDate: row.open_date ?? 'TBD',
            closeDate: row.close_date ?? 'TBD',
            listingDate: row.listing_date ?? 'TBD',
            notes: row.notes ?? '',
            isSample: false,
          })),
        };
      }
    } catch {
      // Fallback
    }
  }

  return { items: [...SAMPLE_IPOS], dataOrigin: 'sample' };
}

export async function getGovernmentSchemes(options: {
  schemeCategory?: string;
} = {}): Promise<{
  items: GovernmentSchemeItem[];
  dataOrigin: DataOrigin;
}> {
  const { schemeCategory } = options;
  const supabase = createPublicReadClient();

  if (supabase) {
    try {
      await promoteDueScheduledModuleRecords().catch(() => undefined);

      let dbQuery = supabase
        .from('government_schemes')
        .select('*')
        .eq('status', 'published')
        .eq('is_verified', true)
        .order('published_at', { ascending: false, nullsFirst: false })
        .limit(24);

      if (schemeCategory && schemeCategory !== 'all') {
        dbQuery = dbQuery.eq('scheme_category', schemeCategory);
      }

      const { data, error } = await dbQuery;

      if (!error && data) {
        const nowMs = Date.now();
        const visible = data.filter(
          (row) => !row.published_at || Date.parse(row.published_at) <= nowMs
        );

        if (visible.length > 0) {
          return {
            dataOrigin: 'supabase',
            items: visible.map((row) => ({
              id: row.id,
              slug: row.slug,
              title: row.title,
              schemeCategory: row.scheme_category,
              ministry: row.ministry,
              jurisdiction: row.jurisdiction,
              sectorFocus: row.sector_focus,
              description: row.description || row.benefits_summary,
              eligibilitySummary: row.eligibility_summary,
              benefitsSummary: row.benefits_summary,
              applicationProcedure: row.application_procedure || 'Visit official portal linked below.',
              outlayCrores: Number(row.outlay_crores ?? 0),
              officialUrl: row.official_url ?? 'https://www.india.gov.in',
              isVerified: Boolean(row.is_verified),
              publishedAt: row.published_at ?? row.created_at,
              isSample: false,
            })),
          };
        }

        const { count: totalLive } = await supabase
          .from('government_schemes')
          .select('id', { count: 'exact', head: true })
          .eq('status', 'published')
          .eq('is_verified', true);

        if ((totalLive ?? 0) > 0) {
          return { items: [], dataOrigin: 'supabase' };
        }
      }
    } catch {
      // Fallback
    }
  }

  const filtered = SAMPLE_GOVERNMENT_SCHEMES.filter(
    (s) => !schemeCategory || schemeCategory === 'all' || s.schemeCategory === schemeCategory
  );
  return { items: filtered, dataOrigin: 'sample' };
}

export async function getUpcomingLaunches(options: {
  launchType?: string;
} = {}): Promise<{
  items: UpcomingLaunchItem[];
  dataOrigin: DataOrigin;
}> {
  const { launchType } = options;
  const supabase = createPublicReadClient();

  if (supabase) {
    try {
      await promoteDueScheduledModuleRecords().catch(() => undefined);

      let dbQuery = supabase
        .from('upcoming_launches')
        .select('*')
        .eq('status', 'published')
        .eq('is_verified', true)
        .order('expected_date', { ascending: true, nullsFirst: false })
        .limit(24);

      if (launchType && launchType !== 'all') {
        dbQuery = dbQuery.eq('launch_type', launchType);
      }

      const { data, error } = await dbQuery;

      if (!error && data) {
        const nowMs = Date.now();
        const visible = data.filter(
          (row) => !row.published_at || Date.parse(row.published_at) <= nowMs
        );

        if (visible.length > 0) {
          return {
            dataOrigin: 'supabase',
            items: visible.map((row) => ({
              id: row.id,
              slug: row.slug,
              title: row.title,
              organization: row.organization,
              launchType: row.launch_type,
              region: row.region,
              expectedWindow: row.expected_window ?? row.expected_date ?? 'TBD',
              launchStatus: row.launch_status,
              summary: row.summary,
              sourceName: row.source_name || row.organization,
              referenceUrl: row.reference_url ?? '#',
              isVerified: Boolean(row.is_verified),
              publishedAt: row.published_at ?? row.created_at,
              isSample: false,
            })),
          };
        }

        const { count: totalLive } = await supabase
          .from('upcoming_launches')
          .select('id', { count: 'exact', head: true })
          .eq('status', 'published')
          .eq('is_verified', true);

        if ((totalLive ?? 0) > 0) {
          return { items: [], dataOrigin: 'supabase' };
        }
      }
    } catch {
      // Fallback
    }
  }

  const filtered = SAMPLE_UPCOMING_LAUNCHES.filter(
    (l) => !launchType || launchType === 'all' || l.launchType === launchType
  );
  return { items: filtered, dataOrigin: 'sample' };
}

export async function getDeveloperProjects(options: {
  entryType?: string;
} = {}): Promise<{
  items: DeveloperProjectItem[];
  dataOrigin: DataOrigin;
}> {
  const { entryType } = options;
  const supabase = createPublicReadClient();

  if (supabase) {
    try {
      await promoteDueScheduledModuleRecords().catch(() => undefined);

      let dbQuery = supabase
        .from('developer_projects')
        .select('*')
        .eq('status', 'published')
        .eq('is_verified', true)
        .order('stars_snapshot', { ascending: false })
        .limit(24);

      if (entryType && entryType !== 'all') {
        dbQuery = dbQuery.eq('entry_type', entryType);
      }

      const { data, error } = await dbQuery;

      if (!error && data) {
        const nowMs = Date.now();
        const visible = data.filter(
          (row) => !row.published_at || Date.parse(row.published_at) <= nowMs
        );

        if (visible.length > 0) {
          return {
            dataOrigin: 'supabase',
            items: visible.map((row) => ({
              id: row.id,
              slug: row.slug,
              name: row.name,
              entryType: row.entry_type,
              maintainer: row.maintainer,
              repoUrl: row.repo_url ?? undefined,
              homepageUrl: row.homepage_url ?? undefined,
              primaryLanguage: row.primary_language,
              license: row.license,
              ecosystemTag: row.ecosystem_tag,
              releaseOrEventLabel: row.release_or_event_label ?? undefined,
              starsSnapshot: row.stars_snapshot,
              summary: row.summary,
              isVerified: Boolean(row.is_verified),
              publishedAt: row.published_at ?? row.created_at,
              isSample: false,
            })),
          };
        }

        const { count: totalLive } = await supabase
          .from('developer_projects')
          .select('id', { count: 'exact', head: true })
          .eq('status', 'published')
          .eq('is_verified', true);

        if ((totalLive ?? 0) > 0) {
          return { items: [], dataOrigin: 'supabase' };
        }
      }
    } catch {
      // Fallback
    }
  }

  const filtered = SAMPLE_DEVELOPER_PROJECTS.filter(
    (d) => !entryType || entryType === 'all' || d.entryType === entryType
  );
  return { items: filtered, dataOrigin: 'sample' };
}

function parseSectionsJson(
  raw: unknown,
  fallbackSections?: IndustryDossierSections
): IndustryDossierSections {
  const s = (raw && typeof raw === 'object' ? raw : {}) as Partial<IndustryDossierSections>;
  return {
    overview: s.overview?.trim() || fallbackSections?.overview || '',
    currentSituation: s.currentSituation?.trim() || fallbackSections?.currentSituation || '',
    importantCompanies: s.importantCompanies?.trim() || fallbackSections?.importantCompanies || '',
    governmentInitiatives:
      s.governmentInitiatives?.trim() || fallbackSections?.governmentInitiatives || '',
    marketDevelopments: s.marketDevelopments?.trim() || fallbackSections?.marketDevelopments || '',
    growthDrivers: s.growthDrivers?.trim() || fallbackSections?.growthDrivers || '',
    challenges: s.challenges?.trim() || fallbackSections?.challenges || '',
    potentialOpportunities:
      s.potentialOpportunities?.trim() || fallbackSections?.potentialOpportunities || '',
    futureOutlook: s.futureOutlook?.trim() || fallbackSections?.futureOutlook || '',
  };
}

function mapIndustryResearchRow(
  row: Database['public']['Tables']['industry_research']['Row']
): IndustryResearchItem {
  const catMeta = getFutureIndustryBySlug(row.research_category);
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    researchCategory: row.research_category,
    sector: row.sector,
    horizonYears: row.horizon_years,
    projectedCagr:
      row.projected_cagr !== null && row.projected_cagr !== undefined
        ? Number(row.projected_cagr)
        : null,
    summary: row.summary,
    methodology: row.methodology ?? '',
    keyFindings: Array.isArray(row.key_findings)
      ? row.key_findings.filter((x): x is string => typeof x === 'string')
      : [],
    sections: parseSectionsJson(row.sections, catMeta?.defaultFrameworkSections),
    statistics: Array.isArray(row.statistics)
      ? (row.statistics as unknown as ResearchStatisticItem[])
      : [],
    charts: Array.isArray(row.charts)
      ? (row.charts as unknown as ResearchChartSeries[])
      : [],
    references: Array.isArray(row.references_list)
      ? (row.references_list as unknown as ResearchReferenceItem[])
      : [],
    isVerified: Boolean(row.is_verified),
    publishedAt: row.published_at ?? row.created_at,
    isSample: false,
  };
}

function mapResearchReportRow(
  row: Database['public']['Tables']['research_reports']['Row']
): ResearchReportItem {
  const catMeta = getFutureIndustryBySlug(row.research_category);
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    researchCategory: row.research_category,
    summary: row.summary,
    bodyMarkdown: row.body_markdown ?? '',
    sectorLabel: catMeta?.name ?? 'Research Report',
    pageCount: row.page_count ?? null,
    isSubscriberOnly: row.is_subscriber_only,
    downloadCount: row.download_count ?? 0,
    hasPdfAsset: Boolean(row.report_media_id),
    forecastNotice: row.forecast_notice,
    statistics: Array.isArray(row.statistics)
      ? (row.statistics as unknown as ResearchStatisticItem[])
      : [],
    charts: Array.isArray(row.charts)
      ? (row.charts as unknown as ResearchChartSeries[])
      : [],
    references: Array.isArray(row.references_list)
      ? (row.references_list as unknown as ResearchReferenceItem[])
      : [],
    isVerified: Boolean(row.is_verified),
    publishedAt: row.published_at ?? row.created_at,
    isSample: false,
  };
}

export async function getIndustryResearch(options: {
  researchCategory?: string;
} = {}): Promise<{
  items: IndustryResearchItem[];
  dataOrigin: DataOrigin;
}> {
  const category = options.researchCategory?.trim();
  const supabase = createPublicReadClient();

  if (supabase) {
    try {
      await promoteDueScheduledModuleRecords();
      const nowIso = new Date().toISOString();
      let query = supabase
        .from('industry_research')
        .select('*')
        .eq('status', 'published')
        .eq('is_verified', true)
        .or(`published_at.is.null,published_at.lte.${nowIso}`)
        .order('published_at', { ascending: false, nullsFirst: false })
        .limit(24);

      if (category) {
        query = query.eq('research_category', category);
      }

      const { data, error } = await query;

      if (!error && data && data.length > 0) {
        return {
          dataOrigin: 'supabase',
          items: data.map(mapIndustryResearchRow),
        };
      }
    } catch {
      // Fallback
    }
  }

  const filtered = category
    ? SAMPLE_INDUSTRY_RESEARCH.filter((s) => s.researchCategory === category)
    : SAMPLE_INDUSTRY_RESEARCH;

  return { items: [...filtered], dataOrigin: 'sample' };
}

export const getIndustryStudyByCategoryOrSlug = cache(
  async function getIndustryStudyByCategoryOrSlug(slug: string): Promise<{
    study: IndustryResearchItem | null;
    categoryMeta: (typeof FUTURE_RESEARCH_CATEGORIES)[number] | undefined;
    dataOrigin: DataOrigin;
  }> {
  const normalized = slug.trim();
  const categoryMeta = getFutureIndustryBySlug(normalized);
  const supabase = createPublicReadClient();

  if (supabase) {
    try {
      await promoteDueScheduledModuleRecords();
      const nowIso = new Date().toISOString();
      const { data, error } = await supabase
        .from('industry_research')
        .select('*')
        .eq('status', 'published')
        .eq('is_verified', true)
        .or(`published_at.is.null,published_at.lte.${nowIso}`)
        .or(`research_category.eq.${normalized},slug.eq.${normalized}`)
        .order('published_at', { ascending: false, nullsFirst: false })
        .limit(1)
        .maybeSingle();

      if (!error && data) {
        return {
          study: mapIndustryResearchRow(data),
          categoryMeta: categoryMeta ?? getFutureIndustryBySlug(data.research_category),
          dataOrigin: 'supabase',
        };
      }
    } catch {
      // Fallback
    }
  }

  const sampleMatch = SAMPLE_INDUSTRY_RESEARCH.find(
    (s) => s.researchCategory === normalized || s.slug === normalized
  );
  if (sampleMatch) {
    return {
      study: sampleMatch,
      categoryMeta: categoryMeta ?? getFutureIndustryBySlug(sampleMatch.researchCategory),
      dataOrigin: 'sample',
    };
  }

  if (categoryMeta) {
    return {
      study: {
        id: `framework-${categoryMeta.slug}`,
        slug: categoryMeta.slug,
        title: `${categoryMeta.name} Intelligence Dossier`,
        researchCategory: categoryMeta.slug,
        sector: categoryMeta.name,
        horizonYears: 5,
        projectedCagr: null,
        summary: categoryMeta.summary,
        methodology:
          'Structured REDIC PULSE 9-section industry framework. Verified empirical statistics and official circulars appear only once cited in PostgreSQL.',
        keyFindings: [
          `Primary official monitoring gateway: ${categoryMeta.officialPortalLabel}`,
          'Numeric forecasts are omitted unless sourced from an external cited institution.',
        ],
        sections: { ...categoryMeta.defaultFrameworkSections },
        statistics: [],
        charts: [],
        references: [
          {
            title: categoryMeta.officialPortalLabel,
            url: categoryMeta.officialPortalUrl,
            sourceType: 'government',
            classification: 'factual',
          },
        ],
        isVerified: true,
        publishedAt: '2026-12-13T00:00:00Z',
        isSample: true,
      },
      categoryMeta,
      dataOrigin: 'sample',
    };
  }

  return { study: null, categoryMeta: undefined, dataOrigin: 'sample' };
});

export async function getResearchReports(options: {
  researchCategory?: string;
  page?: number;
  pageSize?: number;
} = {}): Promise<PaginatedResult<ResearchReportItem>> {
  const { researchCategory, page = 1, pageSize = 6 } = options;
  const supabase = createPublicReadClient();

  if (supabase) {
    try {
      await promoteDueScheduledModuleRecords();
      const nowIso = new Date().toISOString();
      const from = (Math.max(1, page) - 1) * pageSize;
      const to = from + pageSize - 1;
      let query = supabase
        .from('research_reports')
        .select('*', { count: 'exact' })
        .eq('status', 'published')
        .eq('is_verified', true)
        .or(`published_at.is.null,published_at.lte.${nowIso}`)
        .order('published_at', { ascending: false, nullsFirst: false })
        .range(from, to);

      if (researchCategory) {
        query = query.eq('research_category', researchCategory);
      }

      const { data, count, error } = await query;

      if (!error && data && data.length > 0) {
        const totalCount = count ?? data.length;
        return {
          items: data.map(mapResearchReportRow),
          totalCount,
          page: Math.max(1, page),
          pageSize,
          totalPages: Math.max(1, Math.ceil(totalCount / pageSize)),
          dataOrigin: 'supabase',
        };
      }
    } catch {
      // Fallback
    }
  }

  const filtered = researchCategory
    ? SAMPLE_RESEARCH_REPORTS.filter((r) => r.researchCategory === researchCategory)
    : SAMPLE_RESEARCH_REPORTS;

  return paginateArray(filtered, page, pageSize, 'sample');
}

export const getResearchReportBySlug = cache(
  async function getResearchReportBySlug(slug: string): Promise<ResearchReportItem | null> {
  const normalized = slug.trim();
  const supabase = createPublicReadClient();

  if (supabase) {
    try {
      await promoteDueScheduledModuleRecords();
      const nowIso = new Date().toISOString();
      const { data, error } = await supabase
        .from('research_reports')
        .select('*')
        .eq('slug', normalized)
        .eq('status', 'published')
        .eq('is_verified', true)
        .or(`published_at.is.null,published_at.lte.${nowIso}`)
        .maybeSingle();

      if (!error && data) {
        return mapResearchReportRow(data);
      }
    } catch {
      // Fallback
    }
  }

  return SAMPLE_RESEARCH_REPORTS.find((r) => r.slug === normalized) ?? null;
});

export async function searchPlatform(options: {
  query?: string;
  categorySlug?: VerticalSlug;
  page?: number;
  pageSize?: number;
} = {}): Promise<PaginatedResult<SearchHit>> {
  const { query = '', categorySlug, page = 1, pageSize = 8 } = options;
  const normalized = query.trim().toLowerCase();

  const [articlesRes, iposRes, schemesRes, launchesRes, projectsRes, studiesRes, reportsRes] =
    await Promise.all([
      getPaginatedArticles({ categorySlug, query, page: 1, pageSize: 25 }),
      getIpoInformation(),
      getGovernmentSchemes(),
      getUpcomingLaunches(),
      getDeveloperProjects(),
      getIndustryResearch(),
      getResearchReports({ page: 1, pageSize: 25 }),
    ]);

  const hits: SearchHit[] = [];

  for (const a of articlesRes.items) {
    hits.push({
      id: a.id,
      kind: 'Article',
      categorySlug: a.categorySlug,
      categoryLabel: a.categoryShortLabel,
      title: a.title,
      summary: a.summary,
      href: `/news/${a.slug}`,
      dateLabel: a.publishedAt.slice(0, 10),
      isSample: a.isSample,
    });
  }

  const pushIfMatched = (hit: SearchHit) => {
    if (categorySlug && hit.categorySlug !== categorySlug) return;
    if (
      normalized &&
      !`${hit.title} ${hit.summary} ${hit.kind} ${hit.categoryLabel}`
        .toLowerCase()
        .includes(normalized)
    ) {
      return;
    }
    hits.push(hit);
  };

  for (const ipo of iposRes.items) {
    pushIfMatched({
      id: ipo.id,
      kind: 'IPO',
      categorySlug: 'stock-markets',
      categoryLabel: 'Markets',
      title: ipo.companyName,
      summary: `${ipo.sector} · ${ipo.priceBandLabel} · ${ipo.notes}`,
      href: '/markets#ipos',
      dateLabel: ipo.openDate,
      isSample: ipo.isSample,
    });
  }

  for (const scheme of schemesRes.items) {
    pushIfMatched({
      id: scheme.id,
      kind: 'Policy Scheme',
      categorySlug: 'government-policies',
      categoryLabel: 'Policy',
      title: scheme.title,
      summary: `${scheme.ministry} · ${scheme.benefitsSummary}`,
      href: '/government#schemes',
      dateLabel: scheme.publishedAt.slice(0, 10),
      isSample: scheme.isSample,
    });
  }

  for (const launch of launchesRes.items) {
    pushIfMatched({
      id: launch.id,
      kind: 'Launch',
      categorySlug: 'upcoming-launches',
      categoryLabel: 'Launches',
      title: launch.title,
      summary: `${launch.organization} (${launch.expectedWindow}) · ${launch.summary}`,
      href: '/upcoming#launches',
      dateLabel: launch.expectedWindow,
      isSample: launch.isSample,
    });
  }

  for (const project of projectsRes.items) {
    pushIfMatched({
      id: project.id,
      kind: 'OSS Project',
      categorySlug: 'developer-ecosystem',
      categoryLabel: 'Developers',
      title: project.name,
      summary: `${project.primaryLanguage} · ${project.license} · ${project.summary}`,
      href: '/developers#projects',
      dateLabel: project.publishedAt.slice(0, 10),
      isSample: project.isSample,
    });
  }

  for (const study of studiesRes.items) {
    pushIfMatched({
      id: study.id,
      kind: 'Future Dossier',
      categorySlug: 'future-markets',
      categoryLabel: study.sector,
      title: study.title,
      summary: `${study.sector} · ${study.summary}`,
      href: `/future/${study.researchCategory}`,
      dateLabel: study.publishedAt.slice(0, 10),
      isSample: study.isSample,
    });
  }

  for (const report of reportsRes.items) {
    const pagesLabel = report.pageCount !== null ? ` (${report.pageCount} pp.)` : '';
    pushIfMatched({
      id: report.id,
      kind: 'Research Report',
      categorySlug: 'future-markets',
      categoryLabel: 'Research',
      title: report.title,
      summary: `${report.sectorLabel}${pagesLabel} · ${report.summary}`,
      href: `/research/${report.slug}`,
      dateLabel: report.publishedAt.slice(0, 10),
      isSample: report.isSample,
    });
  }

  const origin: DataOrigin =
    articlesRes.dataOrigin === 'supabase' ? 'supabase' : 'sample';

  return paginateArray(hits, page, pageSize, origin);
}

export const getPublicWebsiteVisibilitySettings = cache(
  async function getPublicWebsiteVisibilitySettings(): Promise<PublicWebsiteVisibilitySettings> {
  const defaults: PublicWebsiteVisibilitySettings = {
    siteName: 'REDIC PULSE',
    tagline: 'Stay Informed. Stay Ahead.',
    maintenanceMode: false,
    breakingTickerEnabled: true,
    hiddenSections: [],
    siteAnnouncement: '',
  };

  const supabase = createPublicReadClient();
  if (!supabase) return defaults;

  try {
    const { data, error } = await supabase
      .from('website_settings')
      .select('key, value')
      .eq('is_public', true)
      .in('key', [
        'site_name',
        'tagline',
        'maintenance_mode',
        'breaking_ticker_enabled',
        'hidden_sections',
        'site_announcement',
      ]);

    if (error || !data) return defaults;

    for (const row of data) {
      if (row.key === 'site_name' && typeof row.value === 'string' && row.value.trim()) {
        defaults.siteName = row.value.trim();
      } else if (row.key === 'tagline' && typeof row.value === 'string' && row.value.trim()) {
        defaults.tagline = row.value.trim();
      } else if (row.key === 'maintenance_mode' && typeof row.value === 'boolean') {
        defaults.maintenanceMode = row.value;
      } else if (row.key === 'breaking_ticker_enabled' && typeof row.value === 'boolean') {
        defaults.breakingTickerEnabled = row.value;
      } else if (row.key === 'site_announcement' && typeof row.value === 'string') {
        defaults.siteAnnouncement = row.value.trim();
      } else if (row.key === 'hidden_sections' && Array.isArray(row.value)) {
        defaults.hiddenSections = row.value.filter(
          (item): item is string => typeof item === 'string' && item.startsWith('/')
        );
      }
    }
  } catch {
    // Fallback to safe defaults
  }

  return defaults;
});

export async function getHomepageIntelligenceData() {
  const [
    allArticles,
    breakingArticles,
    featuredArticles,
    marketUpdates,
    businessArticles,
    techArticles,
    govtArticles,
    schemes,
    launches,
    launchArticles,
    devProjects,
    devArticles,
    researchStudies,
    researchReports,
    researchArticles,
  ] = await Promise.all([
    getPaginatedArticles({ page: 1, pageSize: 6 }),
    getPaginatedArticles({ breakingOnly: true, page: 1, pageSize: 4 }),
    getPaginatedArticles({ featuredOnly: true, page: 1, pageSize: 3 }),
    getMarketUpdates(),
    getPaginatedArticles({ categorySlug: 'business-startups', page: 1, pageSize: 3 }),
    getPaginatedArticles({ categorySlug: 'technology-ai', page: 1, pageSize: 3 }),
    getPaginatedArticles({ categorySlug: 'government-policies', page: 1, pageSize: 2 }),
    getGovernmentSchemes(),
    getUpcomingLaunches(),
    getPaginatedArticles({ categorySlug: 'upcoming-launches', page: 1, pageSize: 2 }),
    getDeveloperProjects(),
    getPaginatedArticles({ categorySlug: 'developer-ecosystem', page: 1, pageSize: 2 }),
    getIndustryResearch(),
    getResearchReports({ page: 1, pageSize: 3 }),
    getPaginatedArticles({ categorySlug: 'future-markets', page: 1, pageSize: 2 }),
  ]);

  const dataOrigin: DataOrigin =
    allArticles.dataOrigin === 'supabase' || marketUpdates.dataOrigin === 'supabase'
      ? 'supabase'
      : 'sample';

  return {
    dataOrigin,
    verticalCount: INTELLIGENCE_VERTICALS.length,
    breaking: breakingArticles.items,
    headlines: allArticles.items,
    featured: featuredArticles.items,
    markets: marketUpdates.items,
    liveSeries: marketUpdates.liveSeries,
    externalPredictions: marketUpdates.externalPredictions,
    marketCheckedAtIso: marketUpdates.checkedAtIso,
    marketProviderName: marketUpdates.configuredProviderName,
    business: businessArticles.items,
    technology: techArticles.items,
    government: {
      articles: govtArticles.items,
      schemes: schemes.items.slice(0, 3),
    },
    upcoming: {
      launches: launches.items.slice(0, 3),
      articles: launchArticles.items,
    },
    developers: {
      projects: devProjects.items.slice(0, 4),
      articles: devArticles.items,
    },
    futureMarkets: {
      studies: researchStudies.items.slice(0, 3),
      reports: researchReports.items.slice(0, 3),
      articles: researchArticles.items,
    },
  };
}
