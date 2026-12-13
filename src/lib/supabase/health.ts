import { getPublicEnv, getSupabaseConfigStatus } from '@/config/env';
import type { HealthCheckData } from '@/types/api';

/**
 * Inspects real Supabase configuration and, when configured, verifies live reachability
 * of the Supabase Auth health endpoint without fabricating connection state.
 */
export async function checkSupabaseHealth(): Promise<HealthCheckData['supabase']> {
  const configStatus = getSupabaseConfigStatus();
  const { supabaseUrl, supabaseAnonKey } = getPublicEnv();

  if (!configStatus.publicConfigured || !supabaseUrl || !supabaseAnonKey) {
    return {
      status: 'unconfigured',
      publicConfigured: false,
      adminConfigured: configStatus.adminConfigured,
      missingPublicKeys: configStatus.missingPublicKeys,
      authReachable: false,
      message: `Add ${configStatus.missingPublicKeys.join(' and ')} to .env.local to activate Supabase.`,
    };
  }

  try {
    const response = await fetch(`${supabaseUrl.replace(/\/$/, '')}/auth/v1/health`, {
      method: 'GET',
      headers: {
        apikey: supabaseAnonKey,
      },
      cache: 'no-store',
      signal: AbortSignal.timeout(3000),
    });

    if (!response.ok) {
      return {
        status: 'error',
        publicConfigured: true,
        adminConfigured: configStatus.adminConfigured,
        missingPublicKeys: [],
        authReachable: false,
        message: `Supabase auth health responded with HTTP ${response.status}.`,
      };
    }

    return {
      status: 'connected',
      publicConfigured: true,
      adminConfigured: configStatus.adminConfigured,
      missingPublicKeys: [],
      authReachable: true,
      message: 'Supabase project configured and auth service reachable.',
    };
  } catch {
    return {
      status: 'error',
      publicConfigured: true,
      adminConfigured: configStatus.adminConfigured,
      missingPublicKeys: [],
      authReachable: false,
      message: 'Unable to reach Supabase auth health endpoint.',
    };
  }
}
