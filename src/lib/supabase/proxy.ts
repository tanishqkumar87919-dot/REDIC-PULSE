import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import { getPublicEnv, isSupabasePublicConfigured } from '@/config/env';
import type { Database } from '@/types/database';

function isProtectedAdminPage(pathname: string): boolean {
  if (pathname === '/admin/login' || pathname.startsWith('/admin/login/')) {
    return false;
  }
  return pathname === '/admin' || pathname.startsWith('/admin/');
}

function isProtectedAdminApi(pathname: string): boolean {
  if (pathname.startsWith('/api/admin/auth/')) {
    return false;
  }
  return pathname === '/api/admin' || pathname.startsWith('/api/admin/');
}

function buildUnauthorizedApiResponse(code: 'CONFIGURATION_ERROR' | 'UNAUTHORIZED', message: string) {
  return NextResponse.json(
    {
      ok: false,
      error: { code, message },
      timestamp: new Date().toISOString(),
    },
    { status: code === 'CONFIGURATION_ERROR' ? 503 : 401 }
  );
}

/**
 * Refreshes Supabase Auth session cookies and enforces early edge-level protection
 * on `/admin/*` and `/api/admin/*` before route handlers or layouts execute.
 */
export async function updateSupabaseSession(request: NextRequest): Promise<NextResponse> {
  const { pathname } = request.nextUrl;
  const adminPage = isProtectedAdminPage(pathname);
  const adminApi = isProtectedAdminApi(pathname);

  let response = NextResponse.next({ request });

  if (!isSupabasePublicConfigured()) {
    if (adminApi) {
      return buildUnauthorizedApiResponse(
        'CONFIGURATION_ERROR',
        'Admin API requires Supabase authentication configuration.'
      );
    }
    if (adminPage) {
      const loginUrl = new URL('/admin/login', request.url);
      loginUrl.searchParams.set('next', pathname);
      return NextResponse.redirect(loginUrl);
    }
    return response;
  }

  const { supabaseUrl, supabaseAnonKey } = getPublicEnv();
  if (!supabaseUrl || !supabaseAnonKey) {
    return response;
  }

  const supabase = createServerClient<Database>(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => {
          request.cookies.set(name, value);
        });

        response = NextResponse.next({ request });

        cookiesToSet.forEach(({ name, value, options }) => {
          response.cookies.set(name, value, options);
        });

        Object.entries(headers).forEach(([key, value]) => {
          response.headers.set(key, value);
        });
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser().catch(() => ({ data: { user: null } }));

  if (!user) {
    if (adminApi) {
      return buildUnauthorizedApiResponse(
        'UNAUTHORIZED',
        'Authentication required to access REDIC PULSE admin endpoints.'
      );
    }
    if (adminPage) {
      const loginUrl = new URL('/admin/login', request.url);
      loginUrl.searchParams.set('next', pathname);
      return NextResponse.redirect(loginUrl);
    }
  }

  return response;
}
