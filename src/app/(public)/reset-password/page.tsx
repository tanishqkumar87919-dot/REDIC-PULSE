import type { Metadata } from 'next';
import { PublicAuthClient } from '@/components/auth/PublicAuthClient';
import { Badge } from '@/components/ui/Badge';
import { Container } from '@/components/ui/Container';
import { isSupabasePublicConfigured } from '@/config/env';
import { buildPublicPageMetadata } from '@/lib/seo/structured-data';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = buildPublicPageMetadata({
  title: 'Set New Password',
  description: 'Complete password recovery for your REDIC PULSE account.',
  path: '/reset-password',
  noIndex: true,
});

export default function ResetPasswordPage() {
  return (
    <Container className="space-y-8 py-12 sm:py-16">
      <div className="mx-auto max-w-lg space-y-3 text-center">
        <Badge variant="electric">SUPABASE AUTH RECOVERY</Badge>
        <h1 className="font-editorial text-3xl font-bold tracking-tight text-[var(--rp-text-primary)] sm:text-4xl">
          Choose a New Password
        </h1>
        <p className="text-sm text-[var(--rp-text-secondary)]">
          Set a strong replacement password after opening your email verification recovery link.
        </p>
      </div>

      <PublicAuthClient
        initialMode="reset"
        supabaseConfigured={isSupabasePublicConfigured()}
      />
    </Container>
  );
}
