import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { requireSupabasePublicEnv, requireSupabaseServiceRoleKey } from '@/config/env';
import type { Database } from '@/types/database';

/**
 * Creates a strictly server-only Supabase admin client with service-role privileges.
 * Never import or invoke from Client Components.
 */
export function createSupabaseAdminClient(): SupabaseClient<Database> {
  if (typeof window !== 'undefined') {
    throw new Error('Security violation: createSupabaseAdminClient cannot run in the browser.');
  }

  const { url } = requireSupabasePublicEnv();
  const serviceRoleKey = requireSupabaseServiceRoleKey();

  return createClient<Database>(url, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
