import { BadRequestError, ForbiddenError, NotFoundError, UpstreamError } from '@/lib/api/errors';
import { apiError, apiSuccess } from '@/lib/api/response';
import { requireAdminApiSession } from '@/lib/auth/admin-guard';
import { canPublishContent } from '@/lib/auth/rbac';
import { revalidatePublicArticlePaths } from '@/lib/cms/revalidation';
import {
  getAdminArticleById,
  syncArticleRelations,
  verifyArticleForeignKeys,
} from '@/lib/cms/service';
import {
  isValidUuid,
  validateArticleMutationInput,
  type ArticleMutationInput,
} from '@/lib/cms/validation';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdminApiSession('news');
    const { id } = await context.params;
    const article = await getAdminArticleById(id);
    if (!article) {
      throw new NotFoundError('Article record not found.');
    }
    return apiSuccess({ article }, 200, { 'Cache-Control': 'no-store, max-age=0' });
  } catch (error) {
    return apiError(error);
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const actor = await requireAdminApiSession('news');
    const { id } = await context.params;

    if (!isValidUuid(id)) {
      throw new BadRequestError('Invalid article identifier.');
    }

    const body = (await request.json().catch(() => null)) as ArticleMutationInput | null;
    if (!body) {
      throw new BadRequestError('Request body must be valid JSON.');
    }

    const existing = await getAdminArticleById(id);
    if (!existing) {
      throw new NotFoundError('Target article record not found.');
    }

    const validated = validateArticleMutationInput(body, {
      actorRole: actor.role,
      existingPublishedAt: existing.publishedAt,
    });

    const supabase = await createSupabaseServerClient();
    const { categorySlug } = await verifyArticleForeignKeys(supabase, validated);

    // Check slug conflict excluding self
    const { data: conflicting } = await supabase
      .from('articles')
      .select('id')
      .eq('slug', validated.slug)
      .neq('id', id)
      .maybeSingle();

    if (conflicting) {
      throw new BadRequestError(
        `URL slug "${validated.slug}" is already assigned to another article.`
      );
    }

    const { error: updErr } = await supabase
      .from('articles')
      .update({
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
      })
      .eq('id', id);

    if (updErr) {
      throw new UpstreamError('Failed to update article.', updErr);
    }

    await syncArticleRelations(supabase, id, validated.tags, validated.sources);

    const actionCode =
      validated.status === 'published' && existing.status !== 'published'
        ? 'PUBLISH_ARTICLE'
        : validated.status === 'scheduled'
          ? 'SCHEDULE_ARTICLE'
          : validated.status === 'archived'
            ? 'ARCHIVE_ARTICLE'
            : validated.status === 'in_review'
              ? 'SUBMIT_ARTICLE_REVIEW'
              : 'UPDATE_ARTICLE';

    await supabase.from('admin_activity_logs').insert({
      actor_user_id: actor.id,
      action: actionCode,
      target_table: 'articles',
      target_id: id,
      summary: `Updated "${validated.title}" (${existing.status} -> ${validated.status}).`,
    });

    revalidatePublicArticlePaths({
      categorySlug,
      previousCategorySlug: existing.categorySlug,
      slug: validated.slug,
      previousSlug: existing.slug,
    });

    const refreshed = await getAdminArticleById(id);
    return apiSuccess({ article: refreshed });
  } catch (error) {
    return apiError(error);
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const actor = await requireAdminApiSession('news');
    if (!canPublishContent(actor.role)) {
      throw new ForbiddenError('Only editors and admins may delete articles permanently.');
    }

    const { id } = await context.params;
    if (!isValidUuid(id)) {
      throw new BadRequestError('Invalid article identifier.');
    }

    const existing = await getAdminArticleById(id);
    if (!existing) {
      throw new NotFoundError('Article not found.');
    }

    const supabase = await createSupabaseServerClient();
    const { error: delErr } = await supabase.from('articles').delete().eq('id', id);
    if (delErr) {
      throw new UpstreamError('Failed to delete article.', delErr);
    }

    await supabase.from('admin_activity_logs').insert({
      actor_user_id: actor.id,
      action: 'DELETE_ARTICLE',
      target_table: 'articles',
      target_id: id,
      summary: `Deleted article "${existing.title}" (${existing.slug}).`,
    });

    revalidatePublicArticlePaths({
      categorySlug: existing.categorySlug,
      slug: existing.slug,
    });

    return apiSuccess({ deleted: true, id });
  } catch (error) {
    return apiError(error);
  }
}
