import { apiError, apiSuccess } from '@/lib/api/response';
import { requireAdminApiSession } from '@/lib/auth/admin-guard';
import { getAdminOverviewStats } from '@/lib/data/admin-queries';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    await requireAdminApiSession('overview');
    const stats = await getAdminOverviewStats();
    return apiSuccess(stats, 200, { 'Cache-Control': 'no-store, max-age=0' });
  } catch (error) {
    return apiError(error);
  }
}
