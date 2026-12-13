import { isSupabasePublicConfigured } from '@/config/env';
import {
  BadRequestError,
  ConfigurationError,
  ForbiddenError,
  UnauthorizedError,
} from '@/lib/api/errors';
import { apiError, apiSuccess } from '@/lib/api/response';
import { parseRawPlatformRole } from '@/lib/auth/rbac';
import { normalizeSafeRedirectTarget, validateEmailInput } from '@/lib/auth/validation';
import { enforceRateLimit, RATE_LIMIT_RULES } from '@/lib/security/rate-limit';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export async function POST(request: Request) {
  try {
    enforceRateLimit(
      request,
      RATE_LIMIT_RULES.authLogin,
      'Too many sign-in attempts. Please wait before trying again.'
    );

    if (!isSupabasePublicConfigured()) {
      throw new ConfigurationError(
        'Supabase Auth is not configured. Populate NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local.'
      );
    }

    const body = (await request.json().catch(() => null)) as {
      email?: string;
      password?: string;
      next?: string;
    } | null;

    const email = validateEmailInput(body?.email);
    const password = body?.password ?? '';
    if (password.length < 6) {
      throw new BadRequestError('Password is required to sign in.');
    }

    const supabase = await createSupabaseServerClient();
    const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (authError || !authData.user) {
      const msg = authError?.message?.toLowerCase() ?? '';
      if (msg.includes('email not confirmed') || msg.includes('not confirmed')) {
        throw new UnauthorizedError(
          'Your email address is not verified yet. Please confirm the link in your inbox or resend verification.'
        );
      }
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

    if (typedProfile && !typedProfile.is_active) {
      await supabase.auth.signOut();
      throw new ForbiddenError('This account is suspended. Contact REDIC PULSE support.');
    }

    const joined = typedProfile?.user_roles;
    const rawSlug = Array.isArray(joined) ? joined[0]?.slug : joined?.slug;
    const role = parseRawPlatformRole(rawSlug);

    await supabase
      .from('users')
      .update({
        last_seen_at: new Date().toISOString(),
        ...(authData.user.email_confirmed_at
          ? { email_verified_at: authData.user.email_confirmed_at }
          : {}),
      })
      .eq('id', authData.user.id);

    return apiSuccess({
      authenticated: true,
      role,
      redirectTo: normalizeSafeRedirectTarget(body?.next, '/profile'),
    });
  } catch (error) {
    return apiError(error);
  }
}
