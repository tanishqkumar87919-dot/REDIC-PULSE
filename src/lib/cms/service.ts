import type { SupabaseClient } from '@supabase/supabase-js';
import { getSupabaseConfigStatus, isSupabasePublicConfigured } from '@/config/env';
import { BadRequestError, NotFoundError, UpstreamError } from '@/lib/api/errors';
import { buildPublicMediaObjectUrl, revalidateModulePaths, revalidatePublicArticlePaths } from '@/lib/cms/revalidation';
import { isValidUuid, type ValidatedArticlePayload } from '@/lib/cms/validation';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import type { Database, PublishStatus } from '@/types/database';

export interface CmsCategoryOption {
  id: string;
  slug: string;
  code: string;
  name: string;
  shortLabel: string;
}

export interface CmsAuthorOption {
  id: string;
  slug: string;
  displayName: string;
  roleTitle: string;
  bio: string;
  beatCategoryId: string | null;
}

export interface CmsTagOption {
  id: string;
  slug: string;
  name: string;
}

export interface CmsMediaOption {
  id: string;
  bucketId: string;
  storagePath: string;
  publicUrl: string;
  altText: string;
  caption: string | null;
  mimeType: string;
  createdAt: string;
}

export interface CmsTaxonomyData {
  categories: CmsCategoryOption[];
  authors: CmsAuthorOption[];
  tags: CmsTagOption[];
  media: CmsMediaOption[];
}

export interface CmsArticleRecord {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  summary: string;
  contentMarkdown: string;
  categoryId: string;
  categorySlug: string;
  categoryName: string;
  categoryShortLabel: string;
  authorId: string | null;
  authorName: string;
  authorTitle: string;
  coverMediaId: string | null;
  coverImageUrl?: string;
  coverImageAlt?: string;
  coverImageCaption?: string;
  status: PublishStatus;
  scheduledAt: string | null;
  publishedAt: string | null;
  readTimeMinutes: number;
  isBreaking: boolean;
  isFeatured: boolean;
  seoTitle: string;
  seoDescription: string;
  moduleBeat: string;
  companyOrOrg: string;
  highlightLabel: string;
  tags: string[];
  sources: Array<{
    id?: string;
    sourceName: string;
    sourceUrl: string;
    sourceType: string;
    publishedLabel: string;
    isPrimary: boolean;
  }>;
  createdAt: string;
  updatedAt: string;
}

interface RawCmsArticleRow {
  id: string;
  slug: string;
  title: string;
  subtitle: string | null;
  summary: string;
  content_markdown: string;
  category_id: string;
  author_id: string | null;
  cover_media_id: string | null;
  status: PublishStatus;
  scheduled_at: string | null;
  published_at: string | null;
  read_time_minutes: number;
  is_breaking: boolean;
  is_featured: boolean;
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
  updated_at: string;
  categories?: { slug?: string; name?: string; short_label?: string } | null;
  authors?: { id?: string; display_name?: string; role_title?: string } | null;
  media_library?: {
    id?: string;
    bucket_id?: string;
    storage_path?: string;
    alt_text?: string;
    caption?: string | null;
  } | null;
  article_tags?: Array<{ tags?: { name?: string; slug?: string } | null }> | null;
  article_sources?: Array<{
    id: string;
    source_name: string;
    source_url: string;
    source_type: string;
    published_label: string | null;
    is_primary: boolean;
  }> | null;
}

function mapRawCmsArticle(row: RawCmsArticleRow): CmsArticleRecord {
  const coverUrl = buildPublicMediaObjectUrl(
    row.media_library?.bucket_id,
    row.media_library?.storage_path
  );

  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    subtitle: row.subtitle ?? '',
    summary: row.summary,
    contentMarkdown: row.content_markdown,
    categoryId: row.category_id,
    categorySlug: row.categories?.slug ?? 'business-startups',
    categoryName: row.categories?.name ?? 'Business & Startups',
    categoryShortLabel: row.categories?.short_label ?? 'Article',
    authorId: row.author_id,
    authorName: row.authors?.display_name ?? 'REDIC PULSE Desk',
    authorTitle: row.authors?.role_title ?? 'Editorial Staff',
    coverMediaId: row.cover_media_id,
    coverImageUrl: coverUrl,
    coverImageAlt: row.media_library?.alt_text ?? undefined,
    coverImageCaption: row.media_library?.caption ?? undefined,
    status: row.status,
    scheduledAt: row.scheduled_at,
    publishedAt: row.published_at,
    readTimeMinutes: row.read_time_minutes,
    isBreaking: row.is_breaking,
    isFeatured: row.is_featured,
    seoTitle: row.seo_title ?? '',
    seoDescription: row.seo_description ?? '',
    moduleBeat: row.metadata?.moduleBeat ?? '',
    companyOrOrg: row.metadata?.moduleMeta?.companyOrOrg ?? '',
    highlightLabel: row.metadata?.moduleMeta?.highlightLabel ?? '',
    tags: (row.article_tags ?? [])
      .map((entry) => entry.tags?.name)
      .filter((name): name is string => Boolean(name)),
    sources: (row.article_sources ?? []).map((src) => ({
      id: src.id,
      sourceName: src.source_name,
      sourceUrl: src.source_url,
      sourceType: src.source_type,
      publishedLabel: src.published_label ?? '',
      isPrimary: src.is_primary,
    })),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function getCmsTaxonomyData(): Promise<CmsTaxonomyData> {
  const supabase = await createSupabaseServerClient();

  const [catRes, authRes, tagRes, mediaRes] = await Promise.all([
    supabase
      .from('categories')
      .select('id, slug, code, name, short_label')
      .eq('is_active', true)
      .order('sort_order', { ascending: true }),
    supabase
      .from('authors')
      .select('id, slug, display_name, role_title, bio, beat_category_id')
      .eq('is_active', true)
      .order('display_name', { ascending: true }),
    supabase.from('tags').select('id, slug, name').order('name', { ascending: true }).limit(200),
    supabase
      .from('media_library')
      .select('id, bucket_id, storage_path, alt_text, caption, mime_type, created_at')
      .eq('bucket_id', 'public-media')
      .order('created_at', { ascending: false })
      .limit(50),
  ]);

  return {
    categories: (catRes.data ?? []).map((c) => ({
      id: c.id,
      slug: c.slug,
      code: c.code,
      name: c.name,
      shortLabel: c.short_label,
    })),
    authors: (authRes.data ?? []).map((a) => ({
      id: a.id,
      slug: a.slug,
      displayName: a.display_name,
      roleTitle: a.role_title,
      bio: a.bio,
      beatCategoryId: a.beat_category_id,
    })),
    tags: (tagRes.data ?? []).map((t) => ({
      id: t.id,
      slug: t.slug,
      name: t.name,
    })),
    media: (mediaRes.data ?? []).map((m) => ({
      id: m.id,
      bucketId: m.bucket_id,
      storagePath: m.storage_path,
      publicUrl: buildPublicMediaObjectUrl(m.bucket_id, m.storage_path) ?? '',
      altText: m.alt_text,
      caption: m.caption,
      mimeType: m.mime_type,
      createdAt: m.created_at,
    })),
  };
}

export async function getAdminArticleById(id: string): Promise<CmsArticleRecord | null> {
  if (!isValidUuid(id)) return null;
  const supabase = await createSupabaseServerClient();

  const { data, error } = await supabase
    .from('articles')
    .select(
      'id, slug, title, subtitle, summary, content_markdown, category_id, author_id, cover_media_id, status, scheduled_at, published_at, read_time_minutes, is_breaking, is_featured, seo_title, seo_description, metadata, created_at, updated_at, categories(slug, name, short_label), authors(id, display_name, role_title), media_library(id, bucket_id, storage_path, alt_text, caption), article_tags(tags(name, slug)), article_sources(id, source_name, source_url, source_type, published_label, is_primary)'
    )
    .eq('id', id)
    .maybeSingle();

  if (error || !data) return null;
  return mapRawCmsArticle(data as unknown as RawCmsArticleRow);
}

export async function syncArticleRelations(
  supabase: SupabaseClient<Database>,
  articleId: string,
  tags: ValidatedArticlePayload['tags'],
  sources: ValidatedArticlePayload['sources']
): Promise<void> {
  // 1. Sync tags
  const { error: delTagsErr } = await supabase
    .from('article_tags')
    .delete()
    .eq('article_id', articleId);
  if (delTagsErr) {
    throw new UpstreamError('Failed to reset article tags.', delTagsErr);
  }

  if (tags.length > 0) {
    const { data: upsertedTags, error: tagUpsertErr } = await supabase
      .from('tags')
      .upsert(
        tags.map((t) => ({ slug: t.slug, name: t.name })),
        { onConflict: 'slug' }
      )
      .select('id, slug');

    if (tagUpsertErr) {
      throw new UpstreamError('Failed to save article tags.', tagUpsertErr);
    }

    const tagIds = (upsertedTags ?? []).map((t) => t.id);
    if (tagIds.length > 0) {
      const { error: attachErr } = await supabase
        .from('article_tags')
        .insert(tagIds.map((tagId) => ({ article_id: articleId, tag_id: tagId })));
      if (attachErr) {
        throw new UpstreamError('Failed to link tags to article.', attachErr);
      }
    }
  }

  // 2. Sync sources
  const { error: delSrcErr } = await supabase
    .from('article_sources')
    .delete()
    .eq('article_id', articleId);
  if (delSrcErr) {
    throw new UpstreamError('Failed to reset article sources.', delSrcErr);
  }

  if (sources.length > 0) {
    const { error: insSrcErr } = await supabase.from('article_sources').insert(
      sources.map((src) => ({
        article_id: articleId,
        source_name: src.source_name,
        source_url: src.source_url,
        source_type: src.source_type,
        published_label: src.published_label,
        is_primary: src.is_primary,
      }))
    );
    if (insSrcErr) {
      throw new UpstreamError('Failed to save article citation sources.', insSrcErr);
    }
  }
}

export async function verifyArticleForeignKeys(
  supabase: SupabaseClient<Database>,
  payload: ValidatedArticlePayload
): Promise<{ categorySlug: string }> {
  const { data: cat, error: catErr } = await supabase
    .from('categories')
    .select('id, slug')
    .eq('id', payload.categoryId)
    .maybeSingle();

  if (catErr || !cat) {
    throw new BadRequestError('Selected category does not exist.');
  }

  if (payload.authorId) {
    const { data: author } = await supabase
      .from('authors')
      .select('id')
      .eq('id', payload.authorId)
      .maybeSingle();
    if (!author) {
      throw new BadRequestError('Selected author record does not exist.');
    }
  }

  if (payload.coverMediaId) {
    const { data: media } = await supabase
      .from('media_library')
      .select('id')
      .eq('id', payload.coverMediaId)
      .maybeSingle();
    if (!media) {
      throw new BadRequestError('Selected featured image record does not exist.');
    }
  }

  return { categorySlug: cat.slug };
}

/**
 * Promotes any `scheduled` articles whose `scheduled_at <= now()` into `published`.
 * Safe no-op when service-role credentials are unavailable during public SSR.
 */
export async function promoteDueScheduledArticles(options: {
  actorUserId?: string;
  supabaseOverride?: SupabaseClient<Database>;
} = {}): Promise<{ promotedCount: number; promotedSlugs: string[] }> {
  if (!isSupabasePublicConfigured()) {
    return { promotedCount: 0, promotedSlugs: [] };
  }

  let client = options.supabaseOverride;
  if (!client) {
    const cfg = getSupabaseConfigStatus();
    if (!cfg.adminConfigured) {
      return { promotedCount: 0, promotedSlugs: [] };
    }
    client = createSupabaseAdminClient();
  }

  const nowIso = new Date().toISOString();
  const { data: dueRows, error: fetchErr } = await client
    .from('articles')
    .select('id, slug, title, scheduled_at, categories(slug)')
    .eq('status', 'scheduled')
    .not('scheduled_at', 'is', null)
    .lte('scheduled_at', nowIso)
    .limit(50);

  const typedDue = (dueRows ?? []) as unknown as Array<{
    id: string;
    slug: string;
    title: string;
    scheduled_at: string | null;
    categories?: { slug?: string } | null;
  }>;

  if (fetchErr || typedDue.length === 0) {
    return { promotedCount: 0, promotedSlugs: [] };
  }

  const promotedSlugs: string[] = [];

  for (const row of typedDue) {
    const { error: updErr } = await client
      .from('articles')
      .update({
        status: 'published',
        published_at: row.scheduled_at || nowIso,
        scheduled_at: null,
      })
      .eq('id', row.id)
      .eq('status', 'scheduled');

    if (!updErr) {
      promotedSlugs.push(row.slug);
      revalidatePublicArticlePaths({
        categorySlug: row.categories?.slug,
        slug: row.slug,
      });
      await client.from('admin_activity_logs').insert({
        actor_user_id: options.actorUserId ?? null,
        action: 'AUTO_PUBLISH_SCHEDULED',
        target_table: 'articles',
        target_id: row.id,
        summary: `Promoted scheduled article "${row.title}" to published.`,
      });
    }
  }

  return {
    promotedCount: promotedSlugs.length,
    promotedSlugs,
  };
}

/**
 * Promotes due verified scheduled items across module tables (government_schemes,
 * developer_projects, upcoming_launches, industry_research, research_reports)
 * when `scheduled_at <= now()`.
 */
export async function promoteDueScheduledModuleRecords(options: {
  actorUserId?: string;
  supabaseOverride?: SupabaseClient<Database>;
} = {}): Promise<{ promotedCount: number }> {
  if (!isSupabasePublicConfigured()) {
    return { promotedCount: 0 };
  }

  let client = options.supabaseOverride;
  if (!client) {
    const cfg = getSupabaseConfigStatus();
    if (!cfg.adminConfigured) return { promotedCount: 0 };
    client = createSupabaseAdminClient();
  }

  const nowIso = new Date().toISOString();
  let promotedCount = 0;

  const specs = [
    { table: 'government_schemes' as const, labelCol: 'title', route: '/government' },
    { table: 'developer_projects' as const, labelCol: 'name', route: '/developers' },
    { table: 'upcoming_launches' as const, labelCol: 'title', route: '/upcoming' },
    { table: 'industry_research' as const, labelCol: 'title', route: '/future' },
    { table: 'research_reports' as const, labelCol: 'title', route: '/research' },
  ];

  for (const spec of specs) {
    const { data: dueRows } = await client
      .from(spec.table)
      .select(`id, ${spec.labelCol}, scheduled_at`)
      .eq('status', 'scheduled')
      .eq('is_verified', true)
      .not('scheduled_at', 'is', null)
      .lte('scheduled_at', nowIso)
      .limit(40);

    const typed = (dueRows ?? []) as unknown as Array<{
      id: string;
      title?: string;
      name?: string;
      scheduled_at: string | null;
    }>;

    for (const row of typed) {
      const { error } = await client
        .from(spec.table)
        .update({
          status: 'published',
          published_at: row.scheduled_at || nowIso,
          scheduled_at: null,
        })
        .eq('id', row.id)
        .eq('status', 'scheduled')
        .eq('is_verified', true);

      if (!error) {
        promotedCount += 1;
        revalidateModulePaths([spec.route]);
        await client.from('admin_activity_logs').insert({
          actor_user_id: options.actorUserId ?? null,
          action: 'AUTO_PUBLISH_SCHEDULED_MODULE',
          target_table: spec.table,
          target_id: row.id,
          summary: `Promoted scheduled ${spec.table} "${row.title ?? row.name ?? row.id}" to published.`,
        });
      }
    }
  }

  return { promotedCount };
}

export function assertArticleFound<T>(record: T | null): T {
  if (!record) {
    throw new NotFoundError('Requested article record could not be found.');
  }
  return record;
}
