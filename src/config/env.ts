export interface PublicEnv {
  appUrl: string;
  supabaseUrl: string | null;
  supabaseAnonKey: string | null;
}

export interface SupabaseConfigStatus {
  publicConfigured: boolean;
  adminConfigured: boolean;
  missingPublicKeys: readonly string[];
  missingServerKeys: readonly string[];
}

function normalizeEnvValue(value: string | undefined): string | null {
  const trimmed = value?.trim();
  return trimmed && trimmed.length > 0 ? trimmed : null;
}

function isValidHttpUrl(value: string | null): value is string {
  if (!value) return false;
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

/**
 * Reads client-safe public environment variables using static property access
 * so Next.js can inline `NEXT_PUBLIC_*` values at build time.
 */
export function getPublicEnv(): PublicEnv {
  const rawAppUrl = normalizeEnvValue(process.env.NEXT_PUBLIC_APP_URL);
  const rawSupabaseUrl = normalizeEnvValue(process.env.NEXT_PUBLIC_SUPABASE_URL);
  const rawSupabaseAnonKey = normalizeEnvValue(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);

  return {
    appUrl: isValidHttpUrl(rawAppUrl) ? rawAppUrl : 'http://localhost:3000',
    supabaseUrl: isValidHttpUrl(rawSupabaseUrl) ? rawSupabaseUrl : null,
    supabaseAnonKey: rawSupabaseAnonKey,
  };
}

export function isSupabasePublicConfigured(): boolean {
  const { supabaseUrl, supabaseAnonKey } = getPublicEnv();
  return Boolean(supabaseUrl && supabaseAnonKey);
}

export function requireSupabasePublicEnv(): { url: string; anonKey: string } {
  const { supabaseUrl, supabaseAnonKey } = getPublicEnv();
  const missing: string[] = [];

  if (!supabaseUrl) missing.push('NEXT_PUBLIC_SUPABASE_URL');
  if (!supabaseAnonKey) missing.push('NEXT_PUBLIC_SUPABASE_ANON_KEY');

  if (missing.length > 0 || !supabaseUrl || !supabaseAnonKey) {
    throw new Error(
      `Supabase public environment is not configured. Missing or invalid: ${missing.join(', ')}.`
    );
  }

  return { url: supabaseUrl, anonKey: supabaseAnonKey };
}

/**
 * Reads server-only Supabase admin secret. Guarded against browser execution.
 */
export function requireSupabaseServiceRoleKey(): string {
  if (typeof window !== 'undefined') {
    throw new Error('Security violation: server-only environment accessed in browser context.');
  }

  const serviceRoleKey = normalizeEnvValue(process.env.SUPABASE_SERVICE_ROLE_KEY);
  if (!serviceRoleKey) {
    throw new Error(
      'Supabase server environment is not configured. Missing: SUPABASE_SERVICE_ROLE_KEY.'
    );
  }

  return serviceRoleKey;
}

/**
 * Non-throwing status inspection for health endpoints and setup diagnostics.
 * Never returns secret values — only presence flags and key names.
 */
export function getSupabaseConfigStatus(): SupabaseConfigStatus {
  const { supabaseUrl, supabaseAnonKey } = getPublicEnv();
  const missingPublicKeys: string[] = [];

  if (!supabaseUrl) missingPublicKeys.push('NEXT_PUBLIC_SUPABASE_URL');
  if (!supabaseAnonKey) missingPublicKeys.push('NEXT_PUBLIC_SUPABASE_ANON_KEY');

  const missingServerKeys: string[] = [];
  if (typeof window === 'undefined') {
    if (!normalizeEnvValue(process.env.SUPABASE_SERVICE_ROLE_KEY)) {
      missingServerKeys.push('SUPABASE_SERVICE_ROLE_KEY');
    }
  }

  return {
    publicConfigured: missingPublicKeys.length === 0,
    adminConfigured: typeof window === 'undefined' ? missingServerKeys.length === 0 : false,
    missingPublicKeys,
    missingServerKeys,
  };
}

export interface MarketDataProviderEnv {
  twelveDataApiKey: string | null;
  alphaVantageApiKey: string | null;
  configuredProviderName: 'Twelve Data' | 'Alpha Vantage' | null;
}

/**
 * Reads server-only licensed market-data provider credentials.
 * Never returns API keys to client components.
 */
export function getMarketDataProviderEnv(): MarketDataProviderEnv {
  if (typeof window !== 'undefined') {
    throw new Error('Security violation: market provider credentials accessed in browser context.');
  }

  const twelveDataApiKey = normalizeEnvValue(process.env.TWELVE_DATA_API_KEY);
  const alphaVantageApiKey = normalizeEnvValue(process.env.ALPHA_VANTAGE_API_KEY);

  return {
    twelveDataApiKey,
    alphaVantageApiKey,
    configuredProviderName: twelveDataApiKey
      ? 'Twelve Data'
      : alphaVantageApiKey
        ? 'Alpha Vantage'
        : null,
  };
}
