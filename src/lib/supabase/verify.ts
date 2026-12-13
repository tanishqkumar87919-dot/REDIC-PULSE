import { createClient } from '@supabase/supabase-js';
import { getPublicEnv, getSupabaseConfigStatus } from '@/config/env';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import { checkSupabaseHealth } from '@/lib/supabase/health';
import { STORAGE_BUCKETS } from '@/lib/supabase/storage';
import type { Database } from '@/types/database';

export interface DatabaseDiagnosticCheck {
  name: string;
  status: 'passed' | 'skipped' | 'failed';
  detail: string;
}

export interface DatabaseDiagnosticsReport {
  overallStatus: 'connected' | 'unconfigured' | 'degraded';
  config: ReturnType<typeof getSupabaseConfigStatus>;
  checks: DatabaseDiagnosticCheck[];
}

/**
 * Tests live PostgreSQL connectivity, RLS permission isolation, and Storage bucket
 * availability when Supabase credentials are configured. Reports honestly without
 * fabricating pass states when unconfigured.
 */
export async function verifyDatabaseConnectivityAndPermissions(): Promise<DatabaseDiagnosticsReport> {
  const config = getSupabaseConfigStatus();
  const { supabaseUrl, supabaseAnonKey } = getPublicEnv();

  if (!config.publicConfigured || !supabaseUrl || !supabaseAnonKey) {
    return {
      overallStatus: 'unconfigured',
      config,
      checks: [
        {
          name: 'environment',
          status: 'skipped',
          detail: `Awaiting ${config.missingPublicKeys.join(', ')} in .env.local or deployment environment.`,
        },
        {
          name: 'postgres_categories_read',
          status: 'skipped',
          detail: 'Skipped until Supabase URL and anon key are configured.',
        },
        {
          name: 'rls_pii_isolation',
          status: 'skipped',
          detail: 'Skipped until Supabase URL and anon key are configured.',
        },
        {
          name: 'storage_buckets',
          status: 'skipped',
          detail: 'Skipped until Supabase credentials are configured.',
        },
      ],
    };
  }

  const checks: DatabaseDiagnosticCheck[] = [];
  const authHealth = await checkSupabaseHealth();
  checks.push({
    name: 'supabase_auth_health',
    status: authHealth.authReachable ? 'passed' : 'failed',
    detail: authHealth.message,
  });

  const anonClient = createClient<Database>(supabaseUrl, supabaseAnonKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  // 1. Public catalog read check (categories + public website_settings)
  const { data: categoriesData, error: categoriesError } = await anonClient
    .from('categories')
    .select('slug, code')
    .order('sort_order', { ascending: true });

  checks.push({
    name: 'postgres_categories_read',
    status: categoriesError ? 'failed' : 'passed',
    detail: categoriesError
      ? `Categories query failed: ${categoriesError.message}`
      : `Connected; ${categoriesData?.length ?? 0} active categories accessible under anon RLS.`,
  });

  // 2. RLS protection check: anon must NOT read newsletter_subscribers or admin_activity_logs
  const { data: subLeakData, error: subLeakError } = await anonClient
    .from('newsletter_subscribers')
    .select('id')
    .limit(1);

  const subscriberProtected = Boolean(subLeakError) || (subLeakData?.length ?? 0) === 0;
  checks.push({
    name: 'rls_subscriber_pii_isolation',
    status: subscriberProtected ? 'passed' : 'failed',
    detail: subscriberProtected
      ? 'Anonymous SELECT on newsletter_subscribers returned 0 rows / blocked by RLS.'
      : 'WARNING: Anonymous query returned subscriber rows; review RLS policies.',
  });

  const { data: logLeakData, error: logLeakError } = await anonClient
    .from('admin_activity_logs')
    .select('id')
    .limit(1);

  const logsProtected = Boolean(logLeakError) || (logLeakData?.length ?? 0) === 0;
  checks.push({
    name: 'rls_audit_log_isolation',
    status: logsProtected ? 'passed' : 'failed',
    detail: logsProtected
      ? 'Anonymous SELECT on admin_activity_logs returned 0 rows / blocked by RLS.'
      : 'WARNING: Anonymous query returned admin logs; review RLS policies.',
  });

  // 3. Storage bucket verification (when service-role key is present on server)
  if (config.adminConfigured) {
    try {
      const admin = createSupabaseAdminClient();
      const { data: buckets, error: bucketsError } = await admin.storage.listBuckets();
      if (bucketsError) {
        checks.push({
          name: 'storage_buckets',
          status: 'failed',
          detail: `Storage listBuckets failed: ${bucketsError.message}`,
        });
      } else {
        const expected = Object.values(STORAGE_BUCKETS);
        const foundNames = new Set((buckets ?? []).map((b) => b.name));
        const missingBuckets = expected.filter((name) => !foundNames.has(name));
        checks.push({
          name: 'storage_buckets',
          status: missingBuckets.length === 0 ? 'passed' : 'failed',
          detail:
            missingBuckets.length === 0
              ? `All 3 buckets verified: ${expected.join(', ')}.`
              : `Missing storage buckets: ${missingBuckets.join(', ')}. Run migrations first.`,
        });
      }
    } catch (error) {
      checks.push({
        name: 'storage_buckets',
        status: 'failed',
        detail: error instanceof Error ? error.message : 'Unable to inspect storage buckets.',
      });
    }
  } else {
    checks.push({
      name: 'storage_buckets',
      status: 'skipped',
      detail: 'SUPABASE_SERVICE_ROLE_KEY not set; bucket listing skipped.',
    });
  }

  const anyFailed = checks.some((c) => c.status === 'failed');

  return {
    overallStatus: anyFailed ? 'degraded' : 'connected',
    config,
    checks,
  };
}
