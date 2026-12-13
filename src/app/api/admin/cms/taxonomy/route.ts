import { apiError, apiSuccess } from '@/lib/api/response';
import { requireAdminApiSession } from '@/lib/auth/admin-guard';
import { getCmsTaxonomyData } from '@/lib/cms/service';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    await requireAdminApiSession('news');
    const taxonomy = await getCmsTaxonomyData();
    return apiSuccess(taxonomy, 200, { 'Cache-Control': 'no-store, max-age=0' });
  } catch (error) {
    return apiError(error);
  }
}
