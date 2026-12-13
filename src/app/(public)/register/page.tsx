import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { PublicAuthClient } from '@/components/auth/PublicAuthClient';
import { Badge } from '@/components/ui/Badge';
import { Container } from '@/components/ui/Container';
import { isSupabasePublicConfigured } from '@/config/env';
import { getAuthenticatedUserSession } from '@/lib/auth/user-guard';
import { buildPublicPageMetadata } from '@/lib/seo/structured-data';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = buildPublicPageMetadata({
  title: 'Register',
  description:
    'Create a verified REDIC PULSE member account to bookmark intelligence briefs, follow sectors, and personalize your news feed.',
  path: '/register',
  noIndex: true,
});

export default async function RegisterPage() {
  const session = await getAuthenticatedUserSession();
  if (session.status === 'authenticated') {
    redirect('/profile');
  }

  return (
    <Container className="space-y-8 py-12 sm:py-16">
      <div className="mx-auto max-w-lg space-y-3 text-center">
        <Badge variant="electric">MEMBERSHIP · REGISTERED USER</Badge>
        <h1 className="font-editorial text-3xl font-bold tracking-tight text-[var(--rp-text-primary)] sm:text-4xl">
          Create Your REDIC PULSE Account
        </h1>
        <p className="text-sm text-[var(--rp-text-secondary)]">
          New registrations receive the <strong className="text-[var(--rp-text-primary)]">Registered User</strong>{' '}
          role via PostgreSQL triggers with strict email verification and read-personalization controls.
        </p>
      </div>

      <PublicAuthClient
        initialMode="register"
        supabaseConfigured={isSupabasePublicConfigured()}
      />
    </Container>
  );
}
