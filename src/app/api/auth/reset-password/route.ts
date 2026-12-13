import { isSupabasePublicConfigured } from '@/config/env';
import { BadRequestError, ConfigurationError, UnauthorizedError } from '@/lib/api/errors';
import { apiError, apiSuccess } from '@/lib/api/response';
import { validateStrongPassword } from '@/lib/auth/validation';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export async function POST(request: Request) {
  try {
    if (!isSupabasePublicConfigured()) {
      throw new ConfigurationError('Supabase Auth is not configured.');
    }

    const body = (await request.json().catch(() => null)) as {
      password?: string;
      confirmPassword?: string;
    } | null;

    const password = validateStrongPassword(body?.password);
    if (body?.confirmPassword !== password) {
      throw new BadRequestError('Passwords do not match.');
    }

    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
      error: sessionErr,
    } = await supabase.auth.getUser();

    if (sessionErr || !user) {
      throw new UnauthorizedError(
        'Your recovery session has expired or is invalid. Request a new password reset email.'
      );
    }

    const { error: updateErr } = await supabase.auth.updateUser({ password });
    if (updateErr) {
      throw new BadRequestError(updateErr.message || 'Unable to update password.');
    }

    return apiSuccess({
      updated: true,
      redirectTo: '/profile',
      message: 'Password updated successfully.',
    });
  } catch (error) {
    return apiError(error);
  }
}
