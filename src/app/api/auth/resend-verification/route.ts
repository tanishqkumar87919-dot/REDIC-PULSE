import { getPublicEnv, isSupabasePublicConfigured } from '@/config/env';
import { BadRequestError, ConfigurationError } from '@/lib/api/errors';
import { apiError, apiSuccess } from '@/lib/api/response';
import { validateEmailInput } from '@/lib/auth/validation';
import { enforceRateLimit, RATE_LIMIT_RULES } from '@/lib/security/rate-limit';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export async function POST(request: Request) {
  try {
    enforceRateLimit(
      request,
      RATE_LIMIT_RULES.authRecovery,
      'Please wait briefly before requesting another verification email.'
    );

    if (!isSupabasePublicConfigured()) {
      throw new ConfigurationError('Supabase Auth is not configured.');
    }

    const body = (await request.json().catch(() => null)) as { email?: string } | null;
    const email = validateEmailInput(body?.email);
    const { appUrl } = getPublicEnv();

    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.resend({
      type: 'signup',
      email,
      options: {
        emailRedirectTo: `${appUrl}/auth/callback?next=/profile`,
      },
    });

    if (error && error.status === 429) {
      throw new BadRequestError('Please wait briefly before requesting another verification email.');
    }

    return apiSuccess({
      sent: true,
      message: `If an unverified account exists for ${email}, a fresh verification email has been sent.`,
    });
  } catch (error) {
    return apiError(error);
  }
}
