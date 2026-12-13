import { SITE_CONFIG } from '@/config/site';
import { apiError, apiSuccess } from '@/lib/api/response';
import { checkSupabaseHealth } from '@/lib/supabase/health';
import type { HealthCheckData } from '@/types/api';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const supabase = await checkSupabaseHealth();

    const payload: HealthCheckData = {
      service: SITE_CONFIG.name,
      tagline: SITE_CONFIG.tagline,
      phase: SITE_CONFIG.phase,
      runtime: 'nodejs',
      supabase,
    };

    return apiSuccess(payload, 200, {
      'Cache-Control': 'no-store, max-age=0',
    });
  } catch (error) {
    return apiError(error);
  }
}
