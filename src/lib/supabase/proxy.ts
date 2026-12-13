import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import { getPublicEnv, isSupabasePublicConfigured } from '@/config/env';
import {
  isProtectedAdminApi,
  isProtectedAdminPage,
  isProtectedUserApi,
  isProtectedUserPage,
} from '@/lib/auth/proxy-routes';
import type { Database } from '@/types/database';

function buildUnauthorizedApiResponse(
  code: 'CONFIGURATION_ERROR' | 'UNAUTHORIZED',
  message: string
) {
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
 * on `/admin/*`, `/api/admin/*`, `/profile`, `/bookmarks`, `/notifications`,
 * and `/api/user/*` before route handlers or layouts execute.
 */
export async function updateSupabaseSession(request: NextRequest): Promise<NextResponse> {
  const { pathname, search } = request.nextUrl;
  const adminPage = isProtectedAdminPage(pathname);
  const adminApi = isProtectedAdminApi(pathname);
  const userPage = isProtectedUserPage(pathname);
  const userApi = isProtectedUserApi(pathname);

  let response = NextResponse.next({ request });

  if (!isSupabasePublicConfigured()) {
    if (adminApi || userApi) {
      return buildUnauthorizedApiResponse(
        'CONFIGURATION_ERROR',
        adminApi
          ? 'Admin API requires Supabase authentication configuration.'
          : 'User API requires Supabase authentication configuration.'
      );
    }
    if (adminPage) {
      const loginUrl = new URL('/admin/login', request.url);
      loginUrl.searchParams.set('next', pathname);
      return NextResponse.redirect(loginUrl);
    }
    if (userPage) {
      const loginUrl = new URL('/login', request.url);
      loginUrl.searchParams.set('next', `${pathname}${search}`);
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
    if (userApi) {
      return buildUnauthorizedApiResponse(
        'UNAUTHORIZED',
        'Sign in required to access REDIC PULSE reader APIs.'
      );
    }
    if (adminPage) {
      const loginUrl = new URL('/admin/login', request.url);
      loginUrl.searchParams.set('next', pathname);
      return NextResponse.redirect(loginUrl);
    }
    if (userPage) {
      const loginUrl = new URL('/login', request.url);
      loginUrl.searchParams.set('next', `${pathname}${search}`);
      return NextResponse.redirect(loginUrl);
    }
  }

  return response;
}
