import { NextResponse } from 'next/server';
import type { EmailOtpType } from '@supabase/supabase-js';
import { isSupabasePublicConfigured } from '@/config/env';
import { normalizeSafeRedirectTarget } from '@/lib/auth/validation';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get('code');
  const tokenHash = url.searchParams.get('token_hash');
  const typeParam = url.searchParams.get('type');
  const safeNext = normalizeSafeRedirectTarget(
    typeParam === 'recovery' ? '/reset-password' : url.searchParams.get('next'),
    '/profile'
  );

  if (!isSupabasePublicConfigured()) {
    return NextResponse.redirect(new URL('/login?error=unconfigured', url.origin));
  }

  try {
    const supabase = await createSupabaseServerClient();

    if (code) {
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      if (error) {
        return NextResponse.redirect(new URL('/login?error=verification_failed', url.origin));
      }
    } else if (tokenHash && typeParam) {
      const { error } = await supabase.auth.verifyOtp({
        token_hash: tokenHash,
        type: typeParam as EmailOtpType,
      });
      if (error) {
        return NextResponse.redirect(new URL('/login?error=verification_failed', url.origin));
      }
    } else {
      return NextResponse.redirect(new URL('/login?error=missing_token', url.origin));
    }

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (user?.email_confirmed_at) {
      await supabase
        .from('users')
        .update({ email_verified_at: user.email_confirmed_at })
        .eq('id', user.id);
    }

    return NextResponse.redirect(new URL(safeNext, url.origin));
  } catch {
    return NextResponse.redirect(new URL('/login?error=verification_failed', url.origin));
  }
}
