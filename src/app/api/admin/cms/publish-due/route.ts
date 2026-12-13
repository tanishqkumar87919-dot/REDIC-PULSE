import { ForbiddenError } from '@/lib/api/errors';
import { apiError, apiSuccess } from '@/lib/api/response';
import { requireAdminApiSession } from '@/lib/auth/admin-guard';
import { canPublishContent } from '@/lib/auth/rbac';
import { promoteDueScheduledArticles } from '@/lib/cms/service';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export async function POST() {
  try {
    const actor = await requireAdminApiSession('news');
    if (!canPublishContent(actor.role)) {
      throw new ForbiddenError('Only editors and admins may trigger scheduled publication.');
    }

    const supabase = await createSupabaseServerClient();
    const result = await promoteDueScheduledArticles({
      actorUserId: actor.id,
      supabaseOverride: supabase,
    });

    return apiSuccess(result);
  } catch (error) {
    return apiError(error);
  }
}
