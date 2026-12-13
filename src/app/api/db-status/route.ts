import { apiError, apiSuccess } from '@/lib/api/response';
import { verifyDatabaseConnectivityAndPermissions } from '@/lib/supabase/verify';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const report = await verifyDatabaseConnectivityAndPermissions();
    return apiSuccess(report, 200, {
      'Cache-Control': 'no-store, max-age=0',
    });
  } catch (error) {
    return apiError(error);
  }
}
