import { cache } from 'react';
import { redirect } from 'next/navigation';
import { isSupabasePublicConfigured } from '@/config/env';
import { ConfigurationError, ForbiddenError, UnauthorizedError } from '@/lib/api/errors';
import {
  normalizePlatformRole,
  parseRawPlatformRole,
  type CanonicalPlatformRoleSlug,
  type PlatformRoleSlug,
} from '@/lib/auth/rbac';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export interface AuthenticatedMember {
  id: string;
  email: string;
  emailVerified: boolean;
  emailVerifiedAt: string | null;
  fullName: string | null;
  bio: string | null;
  organization: string | null;
  jobTitle: string | null;
  role: PlatformRoleSlug;
  canonicalRole: CanonicalPlatformRoleSlug;
  isActive: boolean;
  createdAt: string;
}

export type MemberSessionResult =
  | { status: 'authenticated'; user: AuthenticatedMember }
  | {
      status: 'unconfigured' | 'unauthenticated' | 'inactive';
      reason: string;
      user: AuthenticatedMember | null;
    };

interface RawMemberProfileRow {
  id: string;
  email: string;
  full_name: string | null;
  bio: string | null;
  organization: string | null;
  job_title: string | null;
  email_verified_at: string | null;
  is_active: boolean;
  created_at: string;
  user_roles?: { slug?: string } | Array<{ slug?: string }> | null;
}

/**
 * Resolves the current authenticated Supabase user + `public.users` RBAC profile
 * for public member routes (`/profile`, `/bookmarks`, `/notifications`) and APIs.
 */
export const getAuthenticatedUserSession = cache(
  async function getAuthenticatedUserSession(): Promise<MemberSessionResult> {
  if (!isSupabasePublicConfigured()) {
    return {
      status: 'unconfigured',
      reason:
        'Supabase Auth is not configured yet. Configure NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local.',
      user: null,
    };
  }

  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return {
        status: 'unauthenticated',
        reason: 'Please sign in to access your REDIC PULSE account.',
        user: null,
      };
    }

    const { data: profile } = await supabase
      .from('users')
      .select(
        'id, email, full_name, bio, organization, job_title, email_verified_at, is_active, created_at, user_roles(slug)'
      )
      .eq('id', user.id)
      .maybeSingle();

    const typed = profile as unknown as RawMemberProfileRow | null;
    const joined = typed?.user_roles;
    const rawRoleSlug = Array.isArray(joined) ? joined[0]?.slug : joined?.slug;
    const role = parseRawPlatformRole(rawRoleSlug);

    const member: AuthenticatedMember = {
      id: user.id,
      email: typed?.email ?? user.email ?? '',
      emailVerified: Boolean(user.email_confirmed_at || typed?.email_verified_at),
      emailVerifiedAt: user.email_confirmed_at ?? typed?.email_verified_at ?? null,
      fullName:
        typed?.full_name ??
        (typeof user.user_metadata?.full_name === 'string'
          ? user.user_metadata.full_name
          : null),
      bio: typed?.bio ?? null,
      organization: typed?.organization ?? null,
      jobTitle: typed?.job_title ?? null,
      role,
      canonicalRole: normalizePlatformRole(role),
      isActive: typed ? typed.is_active : true,
      createdAt: typed?.created_at ?? user.created_at ?? new Date().toISOString(),
    };

    if (!member.isActive) {
      return {
        status: 'inactive',
        reason: 'Your account has been suspended by an administrator.',
        user: member,
      };
    }

    return {
      status: 'authenticated',
      user: member,
    };
  } catch {
    return {
      status: 'unauthenticated',
      reason: 'Unable to verify active Supabase session.',
      user: null,
    };
  }
});

export async function requireAuthenticatedUserPage(nextPath: string): Promise<AuthenticatedMember> {
  const session = await getAuthenticatedUserSession();
  if (session.status === 'inactive') {
    redirect('/login?error=suspended');
  }
  if (session.status !== 'authenticated' || !session.user) {
    redirect(`/login?next=${encodeURIComponent(nextPath)}`);
  }
  return session.user;
}

export async function requireAuthenticatedUserApi(): Promise<AuthenticatedMember> {
  const session = await getAuthenticatedUserSession();
  if (session.status === 'unconfigured') {
    throw new ConfigurationError(session.reason);
  }
  if (session.status === 'unauthenticated') {
    throw new UnauthorizedError(session.reason);
  }
  if (session.status === 'inactive') {
    throw new ForbiddenError(session.reason);
  }
  if (!session.user) {
    throw new ForbiddenError('Authenticated user session is unavailable.');
  }
  return session.user;
}
