import { BadRequestError, UpstreamError } from '@/lib/api/errors';
import { apiError, apiSuccess } from '@/lib/api/response';
import { requireAdminApiSession } from '@/lib/auth/admin-guard';
import { revalidateModulePaths, revalidatePublicArticlePaths } from '@/lib/cms/revalidation';
import {
  getBulkSectionAsAdminKey,
  isValidBulkSection,
  validateBulkActionRequest,
} from '@/lib/admin/bulk';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => null)) as {
      section?: string;
      action?: string;
      ids?: string[];
    } | null;

    if (!body || !isValidBulkSection(body.section)) {
      throw new BadRequestError('Valid section, action, and ids are required.');
    }

    const actor = await requireAdminApiSession(getBulkSectionAsAdminKey(body.section));
    const { section, spec, action, ids } = validateBulkActionRequest({
      section: body.section,
      action: body.action,
      ids: body.ids,
      actorRole: actor.role,
    });

    const supabase = await createSupabaseServerClient();
    const nowIso = new Date().toISOString();
    let affectedIds = [...ids];
    let skippedUnverifiedCount = 0;

    if (spec.tableName === 'newsletter_subscribers') {
      if (action === 'delete') {
        const { error } = await supabase
          .from('newsletter_subscribers')
          .delete()
          .in('id', affectedIds);
        if (error) throw new UpstreamError('Bulk delete failed.', error);
      } else {
        const nextStatus = action === 'approve_publish' ? 'active' : 'unsubscribed';
        const { error } = await supabase
          .from('newsletter_subscribers')
          .update({
            status: nextStatus,
            ...(nextStatus === 'active'
              ? { verified_at: nowIso, unsubscribed_at: null }
              : { unsubscribed_at: nowIso }),
          })
          .in('id', affectedIds);
        if (error) throw new UpstreamError('Bulk subscriber status update failed.', error);
      }
    } else {
      if (action === 'approve_publish' && spec.requiresVerification) {
        const { data: verifiedRows, error: verErr } = await supabase
          .from(spec.tableName as 'government_schemes')
          .select('id, is_verified')
          .in('id', ids);

        if (verErr) throw new UpstreamError('Failed verifying selected records.', verErr);
        const verifiedSet = (verifiedRows ?? []).filter((r) => r.is_verified).map((r) => r.id);
        skippedUnverifiedCount = ids.length - verifiedSet.length;
        affectedIds = verifiedSet;

        if (affectedIds.length === 0) {
          throw new BadRequestError(
            'None of the selected records have verified source attribution. Verify entries before bulk publishing.'
          );
        }
      }

      if (action === 'delete') {
        const { error } = await supabase
          .from(spec.tableName as 'articles')
          .delete()
          .in('id', affectedIds);
        if (error) throw new UpstreamError('Bulk delete operation failed.', error);
      } else {
        const statusMap = {
          approve_publish: 'published',
          submit_review: 'in_review',
          draft: 'draft',
          archive: 'archived',
        } as const;
        const nextStatus = statusMap[action];

        const updatePayload: Record<string, unknown> = { status: nextStatus };
        if (nextStatus === 'published') {
          updatePayload.published_at = nowIso;
          if (spec.hasScheduleColumn) updatePayload.scheduled_at = null;
        } else {
          updatePayload.published_at = null;
          if (spec.hasScheduleColumn) updatePayload.scheduled_at = null;
        }

        const { error } = await supabase
          .from(spec.tableName as 'articles')
          .update(updatePayload as never)
          .in('id', affectedIds);

        if (error) throw new UpstreamError('Bulk status update failed.', error);
      }

      if (spec.tableName === 'articles') {
        revalidatePublicArticlePaths({});
      } else if (spec.revalidateRoutes.length > 0) {
        revalidateModulePaths(spec.revalidateRoutes);
      }
    }

    await supabase.from('admin_activity_logs').insert({
      actor_user_id: actor.id,
      action: `BULK_${action.toUpperCase()}`,
      target_table: spec.tableName,
      target_id: affectedIds[0] ?? null,
      summary: `Executed bulk "${action}" on ${affectedIds.length} record(s) in ${section}${skippedUnverifiedCount > 0 ? ` (${skippedUnverifiedCount} unverified skipped)` : ''}.`,
      metadata: { affectedIds, skippedUnverifiedCount },
    });

    return apiSuccess({
      updatedCount: affectedIds.length,
      skippedUnverifiedCount,
      affectedIds,
      action,
    });
  } catch (error) {
    return apiError(error);
  }
}
