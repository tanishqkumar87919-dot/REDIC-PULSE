import { createBrowserClient } from '@supabase/ssr';
import type { SupabaseClient } from '@supabase/supabase-js';
import { requireSupabasePublicEnv } from '@/config/env';
import type { Database } from '@/types/database';

let cachedBrowserClient: SupabaseClient<Database> | null = null;

/**
 * Returns a singleton browser Supabase client using public anon credentials.
 * Enforces Row-Level Security (RLS) policies on all queries.
 */
export function createSupabaseBrowserClient(): SupabaseClient<Database> {
  if (cachedBrowserClient) {
    return cachedBrowserClient;
  }

  const { url, anonKey } = requireSupabasePublicEnv();
  cachedBrowserClient = createBrowserClient<Database>(url, anonKey);
  return cachedBrowserClient;
}
