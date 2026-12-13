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
      'Too many recovery requests. Please wait before retrying.'
    );

    if (!isSupabasePublicConfigured()) {
      throw new ConfigurationError('Supabase Auth is not configured.');
    }

    const body = (await request.json().catch(() => null)) as { email?: string } | null;
    const email = validateEmailInput(body?.email);
    const { appUrl } = getPublicEnv();

    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${appUrl}/auth/callback?next=/reset-password&type=recovery`,
    });

    if (error && error.status === 429) {
      throw new BadRequestError('Too many recovery requests. Please wait before retrying.');
    }

    return apiSuccess({
      sent: true,
      message: `If an active account matches ${email}, a Supabase password recovery link has been dispatched.`,
    });
  } catch (error) {
    return apiError(error);
  }
}
