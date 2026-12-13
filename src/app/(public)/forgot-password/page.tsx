import type { Metadata } from 'next';
import { PublicAuthClient } from '@/components/auth/PublicAuthClient';
import { Badge } from '@/components/ui/Badge';
import { Container } from '@/components/ui/Container';
import { isSupabasePublicConfigured } from '@/config/env';
import { buildPublicPageMetadata } from '@/lib/seo/structured-data';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = buildPublicPageMetadata({
  title: 'Forgot Password',
  description: 'Request a Supabase password recovery link for your REDIC PULSE account.',
  path: '/forgot-password',
  noIndex: true,
});

export default function ForgotPasswordPage() {
  return (
    <Container className="space-y-8 py-12 sm:py-16">
      <div className="mx-auto max-w-lg space-y-3 text-center">
        <Badge variant="electric">PASSWORD RECOVERY</Badge>
        <h1 className="font-editorial text-3xl font-bold tracking-tight text-[var(--rp-text-primary)] sm:text-4xl">
          Reset Your Password
        </h1>
        <p className="text-sm text-[var(--rp-text-secondary)]">
          Enter your registered email address to receive a secure time-limited recovery link.
        </p>
      </div>

      <PublicAuthClient
        initialMode="forgot"
        supabaseConfigured={isSupabasePublicConfigured()}
      />
    </Container>
  );
}
