import { BadRequestError, ForbiddenError, NotFoundError, UpstreamError } from '@/lib/api/errors';
import { apiError, apiSuccess } from '@/lib/api/response';
import { requireAdminApiSession } from '@/lib/auth/admin-guard';
import { canPublishContent } from '@/lib/auth/rbac';
import { isValidUuid } from '@/lib/cms/validation';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const actor = await requireAdminApiSession('media');
    const { id } = await context.params;
    if (!isValidUuid(id)) {
      throw new BadRequestError('Valid media UUID is required.');
    }

    const body = (await request.json().catch(() => null)) as {
      altText?: string;
      caption?: string;
      isPublic?: boolean;
    } | null;

    if (!body) {
      throw new BadRequestError('Request body must be valid JSON.');
    }

    const altText = body.altText?.trim() ?? '';
    if (altText.length < 2 || altText.length > 240) {
      throw new BadRequestError('Alt text / asset title must be between 2 and 240 characters.');
    }

    const supabase = await createSupabaseServerClient();
    const { data: updated, error } = await supabase
      .from('media_library')
      .update({
        alt_text: altText,
        caption: (body.caption ?? '').trim().slice(0, 500) || null,
        ...(typeof body.isPublic === 'boolean' ? { is_public: body.isPublic } : {}),
      })
      .eq('id', id)
      .select('id, bucket_id, storage_path, mime_type, byte_size, alt_text, caption, is_public, created_at')
      .single();

    if (error || !updated) {
      throw new UpstreamError('Failed to update media metadata.', error);
    }

    await supabase.from('admin_activity_logs').insert({
      actor_user_id: actor.id,
      action: 'UPDATE_MEDIA_META',
      target_table: 'media_library',
      target_id: id,
      summary: `Updated media metadata for "${updated.storage_path}".`,
    });

    return apiSuccess({ media: updated });
  } catch (error) {
    return apiError(error);
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const actor = await requireAdminApiSession('media');
    if (!canPublishContent(actor.role)) {
      throw new ForbiddenError('Only editors and admins may delete media assets permanently.');
    }

    const { id } = await context.params;
    if (!isValidUuid(id)) {
      throw new BadRequestError('Valid media UUID is required.');
    }

    const supabase = await createSupabaseServerClient();
    const { data: target } = await supabase
      .from('media_library')
      .select('id, bucket_id, storage_path')
      .eq('id', id)
      .maybeSingle();

    if (!target) {
      throw new NotFoundError('Media record not found.');
    }

    const [articlesUse, reportsUse, studiesUse, schemesUse, launchesUse, projectsUse, ipoUse] =
      await Promise.all([
        supabase.from('articles').select('id', { count: 'exact', head: true }).eq('cover_media_id', id),
        supabase
          .from('research_reports')
          .select('id', { count: 'exact', head: true })
          .or(`report_media_id.eq.${id},cover_media_id.eq.${id}`),
        supabase.from('industry_research').select('id', { count: 'exact', head: true }).eq('cover_media_id', id),
        supabase.from('government_schemes').select('id', { count: 'exact', head: true }).eq('document_media_id', id),
        supabase.from('upcoming_launches').select('id', { count: 'exact', head: true }).eq('cover_media_id', id),
        supabase.from('developer_projects').select('id', { count: 'exact', head: true }).eq('cover_media_id', id),
        supabase.from('ipo_information').select('id', { count: 'exact', head: true }).eq('drhp_media_id', id),
      ]);

    const refTotal =
      (articlesUse.count ?? 0) +
      (reportsUse.count ?? 0) +
      (studiesUse.count ?? 0) +
      (schemesUse.count ?? 0) +
      (launchesUse.count ?? 0) +
      (projectsUse.count ?? 0) +
      (ipoUse.count ?? 0);

    if (refTotal > 0) {
      throw new BadRequestError(
        `This media asset is currently linked to ${refTotal} record(s). Detach it before deleting.`
      );
    }

    await supabase.storage.from(target.bucket_id).remove([target.storage_path]);
    const { error: dbErr } = await supabase.from('media_library').delete().eq('id', id);
    if (dbErr) {
      throw new UpstreamError('Failed to delete media metadata row.', dbErr);
    }

    await supabase.from('admin_activity_logs').insert({
      actor_user_id: actor.id,
      action: 'DELETE_MEDIA',
      target_table: 'media_library',
      target_id: id,
      summary: `Deleted media "${target.storage_path}" from ${target.bucket_id}.`,
    });

    return apiSuccess({ deleted: true, id });
  } catch (error) {
    return apiError(error);
  }
}
