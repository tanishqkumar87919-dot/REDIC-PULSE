import { isSupabasePublicConfigured } from '@/config/env';
import { apiError, apiSuccess } from '@/lib/api/response';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export async function POST() {
  try {
    if (isSupabasePublicConfigured()) {
      const supabase = await createSupabaseServerClient();
      await supabase.auth.signOut();
    }
    return apiSuccess({ signedOut: true, redirectTo: '/login' });
  } catch (error) {
    return apiError(error);
  }
}
