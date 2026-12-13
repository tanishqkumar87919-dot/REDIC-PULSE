import { getPublicEnv, isSupabasePublicConfigured } from '@/config/env';
import { BadRequestError, ConfigurationError, UpstreamError } from '@/lib/api/errors';
import { apiError, apiSuccess } from '@/lib/api/response';
import { validateEmailInput, validateStrongPassword } from '@/lib/auth/validation';
import { enforceRateLimit, RATE_LIMIT_RULES } from '@/lib/security/rate-limit';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export async function POST(request: Request) {
  try {
    enforceRateLimit(
      request,
      RATE_LIMIT_RULES.authRegister,
      'Too many registration requests from this network. Please retry later.'
    );

    if (!isSupabasePublicConfigured()) {
      throw new ConfigurationError(
        'Supabase Auth is not configured. Populate NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local.'
      );
    }

    const body = (await request.json().catch(() => null)) as {
      fullName?: string;
      email?: string;
      password?: string;
      confirmPassword?: string;
    } | null;

    const fullName = body?.fullName?.trim() ?? '';
    if (fullName.length < 2 || fullName.length > 100) {
      throw new BadRequestError('Full name (2–100 characters) is required.');
    }

    const email = validateEmailInput(body?.email);
    const password = validateStrongPassword(body?.password);
    if (body?.confirmPassword !== undefined && body.confirmPassword !== password) {
      throw new BadRequestError('Password and confirm password do not match.');
    }

    const { appUrl } = getPublicEnv();
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: fullName },
        emailRedirectTo: `${appUrl}/auth/callback?next=/profile`,
      },
    });

    if (error) {
      throw new BadRequestError(error.message || 'Unable to register account.');
    }

    if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
      throw new BadRequestError(
        'An account with this email already exists. Sign in or request password recovery.'
      );
    }

    const requiresVerification = !data.session;
    return apiSuccess(
      {
        registered: true,
        requiresEmailVerification: requiresVerification,
        email,
        redirectTo: requiresVerification ? null : '/profile',
        message: requiresVerification
          ? `Account created for ${email}. Please click the email verification link sent by Supabase before signing in.`
          : 'Registration complete and authenticated.',
      },
      201
    );
  } catch (error) {
    if (error instanceof UpstreamError) return apiError(error);
    return apiError(error);
  }
}
