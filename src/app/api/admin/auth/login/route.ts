import { isSupabasePublicConfigured } from '@/config/env';
import {
  BadRequestError,
  ConfigurationError,
  ForbiddenError,
  UnauthorizedError,
} from '@/lib/api/errors';
import { apiError, apiSuccess } from '@/lib/api/response';
import { isStaffRole } from '@/lib/auth/rbac';
import { enforceRateLimit, RATE_LIMIT_RULES } from '@/lib/security/rate-limit';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export async function POST(request: Request) {
  try {
    enforceRateLimit(
      request,
      RATE_LIMIT_RULES.adminLogin,
      'Too many staff sign-in attempts. Access is temporarily rate-limited.'
    );

    if (!isSupabasePublicConfigured()) {
      throw new ConfigurationError(
        'Supabase Auth is not configured. Populate NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local.'
      );
    }

    const body = (await request.json().catch(() => null)) as {
      email?: string;
      password?: string;
    } | null;

    const email = body?.email?.trim().toLowerCase() ?? '';
    const password = body?.password ?? '';

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new BadRequestError('Please enter a valid staff email address.');
    }
    if (password.length < 6) {
      throw new BadRequestError('Password must be at least 6 characters.');
    }

    const supabase = await createSupabaseServerClient();
    const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (authError || !authData.user) {
      throw new UnauthorizedError('Invalid email or password.');
    }

    const { data: profile } = await supabase
      .from('users')
      .select('id, is_active, user_roles(slug)')
      .eq('id', authData.user.id)
      .maybeSingle();

    const typedProfile = profile as unknown as {
      id: string;
      is_active: boolean;
      user_roles?: { slug?: string } | Array<{ slug?: string }> | null;
    } | null;

    const joined = typedProfile?.user_roles;
    const roleSlug = Array.isArray(joined) ? joined[0]?.slug : joined?.slug;

    if (!typedProfile?.is_active || !isStaffRole(roleSlug)) {
      await supabase.auth.signOut();
      throw new ForbiddenError(
        'Access denied: registered users cannot sign in to /admin. Requires Author, Editor, Admin, or Super Admin role.'
      );
    }

    await supabase.from('admin_activity_logs').insert({
      actor_user_id: authData.user.id,
      action: 'ADMIN_SIGN_IN',
      target_table: 'users',
      target_id: authData.user.id,
      summary: `Staff sign-in (${roleSlug}) authenticated via /admin/login.`,
    });

    return apiSuccess({
      authenticated: true,
      role: roleSlug,
      redirectTo: '/admin',
    });
  } catch (error) {
    return apiError(error);
  }
}
