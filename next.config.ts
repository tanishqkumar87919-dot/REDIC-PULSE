import type { NextConfig } from 'next';

function buildSupabaseImagePatterns(): NonNullable<NextConfig['images']>['remotePatterns'] {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!supabaseUrl) return [];

  try {
    const parsed = new URL(supabaseUrl);
    const protocol = parsed.protocol === 'http:' ? 'http' : 'https';
    return [
      {
        protocol,
        hostname: parsed.hostname,
        pathname: '/storage/v1/object/public/**',
      },
    ];
  } catch {
    return [];
  }
}

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  turbopack: {
    root: import.meta.dirname,
  },
  images: {
    remotePatterns: buildSupabaseImagePatterns(),
  },
};

export default nextConfig;
