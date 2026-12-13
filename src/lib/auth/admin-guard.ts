import { redirect } from 'next/navigation';
import { isSupabasePublicConfigured } from '@/config/env';
import { ConfigurationError, ForbiddenError, UnauthorizedError } from '@/lib/api/errors';
import {
  canAccessAdminSection,
  isStaffRole,
  type AdminSectionKey,
  type PlatformRoleSlug,
} from '@/lib/auth/rbac';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export interface AdminActor {
  id: string;
  email: string;
  fullName: string | null;
  role: PlatformRoleSlug;
  isActive: boolean;
}

export type AdminSessionResult =
  | {
      status: 'authenticated';
      actor: AdminActor;
    }
  | {
      status: 'unconfigured' | 'unauthenticated' | 'forbidden';
      reason: string;
      actor: AdminActor | null;
    };

interface RawAdminProfileRow {
  id: string;
  email: string;
  full_name: string | null;
  is_active: boolean;
  user_roles?: { slug?: string } | Array<{ slug?: string }> | null;
}

export async function getAdminSession(): Promise<AdminSessionResult> {
  if (!isSupabasePublicConfigured()) {
    return {
      status: 'unconfigured',
      reason:
        'Supabase authentication is not configured. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local.',
      actor: null,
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
        reason: 'Please sign in with an authorized staff account.',
        actor: null,
      };
    }

    const { data: profile, error: profileError } = await supabase
      .from('users')
      .select('id, email, full_name, is_active, user_roles(slug)')
      .eq('id', user.id)
      .maybeSingle();

    const typedProfile = profile as unknown as RawAdminProfileRow | null;

    if (profileError || !typedProfile) {
      return {
        status: 'forbidden',
        reason: 'No REDIC PULSE user profile or RBAC role assignment found for this account.',
        actor: null,
      };
    }

    const joinedRole = typedProfile.user_roles;

    const rawSlug = Array.isArray(joinedRole)
      ? joinedRole[0]?.slug
      : joinedRole?.slug;

    const roleSlug: PlatformRoleSlug =
      rawSlug === 'admin' || rawSlug === 'editor' || rawSlug === 'analyst'
        ? rawSlug
        : 'reader';

    const actor: AdminActor = {
      id: typedProfile.id,
      email: typedProfile.email,
      fullName: typedProfile.full_name,
      role: roleSlug,
      isActive: typedProfile.is_active,
    };

    if (!actor.isActive || !isStaffRole(actor.role)) {
      return {
        status: 'forbidden',
        reason: `Account role "${actor.role}" does not have access to the Admin Control Panel.`,
        actor,
      };
    }

    return {
      status: 'authenticated',
      actor,
    };
  } catch {
    return {
      status: 'unauthenticated',
      reason: 'Unable to validate Supabase session.',
      actor: null,
    };
  }
}

/**
 * Server Component / Layout guard for `/admin/*`.
 * Redirects unauthenticated or unconfigured visitors to `/admin/login`.
 */
export async function requireAdminSession(section?: AdminSectionKey): Promise<AdminActor> {
  const session = await getAdminSession();

  if (session.status === 'forbidden') {
    redirect('/admin/login?error=forbidden');
  }

  if (session.status !== 'authenticated' || !session.actor) {
    redirect('/admin/login');
  }

  const actor = session.actor;
  if (section && !canAccessAdminSection(actor.role, section)) {
    redirect('/admin?denied=1');
  }

  return actor;
}

/**
 * Route Handler guard for `/api/admin/*`.
 * Throws typed AppError (`ConfigurationError`, `UnauthorizedError`, `ForbiddenError`).
 */
export async function requireAdminApiSession(
  section?: AdminSectionKey
): Promise<AdminActor> {
  const session = await getAdminSession();

  if (session.status === 'unconfigured') {
    throw new ConfigurationError(session.reason);
  }
  if (session.status === 'unauthenticated') {
    throw new UnauthorizedError(session.reason);
  }
  if (session.status === 'forbidden' || !session.actor) {
    throw new ForbiddenError(
      session.status === 'forbidden'
        ? session.reason
        : 'Authenticated staff actor unavailable.'
    );
  }

  const actor = session.actor;
  if (section && !canAccessAdminSection(actor.role, section)) {
    throw new ForbiddenError(
      `Role "${actor.role}" is not permitted to access section "${section}".`
    );
  }

  return actor;
}
