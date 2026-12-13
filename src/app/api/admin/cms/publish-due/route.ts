import { ForbiddenError } from '@/lib/api/errors';
import { apiError, apiSuccess } from '@/lib/api/response';
import { requireAdminApiSession } from '@/lib/auth/admin-guard';
import { canPublishContent } from '@/lib/auth/rbac';
import {
  promoteDueScheduledArticles,
  promoteDueScheduledModuleRecords,
} from '@/lib/cms/service';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export async function POST() {
  try {
    const actor = await requireAdminApiSession('news');
    if (!canPublishContent(actor.role)) {
      throw new ForbiddenError('Only editors and admins may trigger scheduled publication.');
    }

    const supabase = await createSupabaseServerClient();
    const [articlesRes, modulesRes] = await Promise.all([
      promoteDueScheduledArticles({ actorUserId: actor.id, supabaseOverride: supabase }),
      promoteDueScheduledModuleRecords({ actorUserId: actor.id, supabaseOverride: supabase }),
    ]);

    return apiSuccess({
      promotedCount: articlesRes.promotedCount + modulesRes.promotedCount,
      promotedSlugs: articlesRes.promotedSlugs,
      promotedModuleCount: modulesRes.promotedCount,
    });
  } catch (error) {
    return apiError(error);
  }
}
