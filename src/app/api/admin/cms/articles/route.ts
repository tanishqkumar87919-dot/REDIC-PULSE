import { BadRequestError, UpstreamError } from '@/lib/api/errors';
import { apiError, apiSuccess } from '@/lib/api/response';
import { requireAdminApiSession } from '@/lib/auth/admin-guard';
import { revalidatePublicArticlePaths } from '@/lib/cms/revalidation';
import {
  getAdminArticleById,
  syncArticleRelations,
  verifyArticleForeignKeys,
} from '@/lib/cms/service';
import {
  VALID_PUBLISH_STATUSES,
  validateArticleMutationInput,
  type ArticleMutationInput,
} from '@/lib/cms/validation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import type { PublishStatus } from '@/types/database';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    await requireAdminApiSession('news');
    const url = new URL(request.url);
    const q = url.searchParams.get('q')?.trim().toLowerCase() ?? '';
    const status = url.searchParams.get('status')?.trim() ?? '';
    const categorySlug = url.searchParams.get('category')?.trim() ?? '';

    const supabase = await createSupabaseServerClient();
    let query = supabase
      .from('articles')
      .select(
        'id, slug, title, subtitle, summary, status, scheduled_at, published_at, read_time_minutes, is_breaking, is_featured, updated_at, categories(slug, name, short_label), authors(display_name), article_tags(tags(name)), article_sources(id)'
      )
      .order('updated_at', { ascending: false })
      .limit(150);

    if (status && VALID_PUBLISH_STATUSES.includes(status as PublishStatus)) {
      query = query.eq('status', status as PublishStatus);
    }

    if (categorySlug) {
      const { data: cat } = await supabase
        .from('categories')
        .select('id')
        .eq('slug', categorySlug)
        .maybeSingle();
      if (cat?.id) {
        query = query.eq('category_id', cat.id);
      }
    }

    const { data, error } = await query;
    if (error) {
      throw new UpstreamError('Failed to fetch CMS article inventory.', error);
    }

    const typedRows = (data ?? []) as unknown as Array<{
      id: string;
      slug: string;
      title: string;
      subtitle: string | null;
      summary: string;
      status: PublishStatus;
      scheduled_at: string | null;
      published_at: string | null;
      read_time_minutes: number;
      is_breaking: boolean;
      is_featured: boolean;
      updated_at: string;
      categories?: { slug?: string; name?: string; short_label?: string } | null;
      authors?: { display_name?: string } | null;
      article_tags?: Array<{ tags?: { name?: string } | null }> | null;
      article_sources?: Array<{ id: string }> | null;
    }>;

    const articles = typedRows
      .filter((row) => {
        if (!q) return true;
        return `${row.title} ${row.summary} ${row.slug} ${row.categories?.name ?? ''} ${row.authors?.display_name ?? ''}`
          .toLowerCase()
          .includes(q);
      })
      .map((row) => ({
        id: row.id,
        slug: row.slug,
        title: row.title,
        subtitle: row.subtitle ?? '',
        summary: row.summary,
        status: row.status,
        scheduledAt: row.scheduled_at,
        publishedAt: row.published_at,
        readTimeMinutes: row.read_time_minutes,
        isBreaking: row.is_breaking,
        isFeatured: row.is_featured,
        updatedAt: row.updated_at,
        categorySlug: row.categories?.slug ?? '',
        categoryLabel: row.categories?.short_label ?? 'Article',
        authorName: row.authors?.display_name ?? 'REDIC PULSE Desk',
        tagCount: row.article_tags?.length ?? 0,
        sourceCount: row.article_sources?.length ?? 0,
      }));

    return apiSuccess({ articles }, 200, { 'Cache-Control': 'no-store, max-age=0' });
  } catch (error) {
    return apiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const actor = await requireAdminApiSession('news');
    const body = (await request.json().catch(() => null)) as ArticleMutationInput | null;
    if (!body) {
      throw new BadRequestError('Request body must be valid JSON.');
    }

    const validated = validateArticleMutationInput(body, {
      actorRole: actor.role,
    });

    const supabase = await createSupabaseServerClient();
    const { categorySlug } = await verifyArticleForeignKeys(supabase, validated);

    // Prevent cryptic DB error on duplicate slug
    const { data: slugTaken } = await supabase
      .from('articles')
      .select('id')
      .eq('slug', validated.slug)
      .maybeSingle();

    if (slugTaken) {
      throw new BadRequestError(
        `URL slug "${validated.slug}" is already assigned to another article.`
      );
    }

    const { data: inserted, error: insertErr } = await supabase
      .from('articles')
      .insert({
        category_id: validated.categoryId,
        author_id: validated.authorId,
        cover_media_id: validated.coverMediaId,
        slug: validated.slug,
        title: validated.title,
        subtitle: validated.subtitle,
        summary: validated.summary,
        content_markdown: validated.contentMarkdown,
        read_time_minutes: validated.readTimeMinutes,
        is_featured: validated.isFeatured,
        is_breaking: validated.isBreaking,
        status: validated.status,
        scheduled_at: validated.scheduledAt,
        published_at: validated.publishedAt,
        seo_title: validated.seoTitle,
        seo_description: validated.seoDescription,
        metadata: validated.metadata,
        created_by: actor.id,
      })
      .select('id')
      .single();

    if (insertErr || !inserted) {
      throw new UpstreamError('Failed to create article record.', insertErr);
    }

    await syncArticleRelations(supabase, inserted.id, validated.tags, validated.sources);

    await supabase.from('admin_activity_logs').insert({
      actor_user_id: actor.id,
      action:
        validated.status === 'published'
          ? 'PUBLISH_ARTICLE'
          : validated.status === 'scheduled'
            ? 'SCHEDULE_ARTICLE'
            : validated.status === 'in_review'
              ? 'SUBMIT_ARTICLE_REVIEW'
              : 'CREATE_ARTICLE',
      target_table: 'articles',
      target_id: inserted.id,
      summary: `Created article "${validated.title}" (${validated.status}).`,
    });

    revalidatePublicArticlePaths({
      categorySlug,
      slug: validated.slug,
    });

    const fullRecord = await getAdminArticleById(inserted.id);
    return apiSuccess({ article: fullRecord, id: inserted.id }, 201);
  } catch (error) {
    return apiError(error);
  }
}
