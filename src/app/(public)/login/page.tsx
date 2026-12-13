import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { PublicAuthClient } from '@/components/auth/PublicAuthClient';
import { Badge } from '@/components/ui/Badge';
import { Container } from '@/components/ui/Container';
import { isSupabasePublicConfigured } from '@/config/env';
import { getAuthenticatedUserSession } from '@/lib/auth/user-guard';
import { normalizeSafeRedirectTarget } from '@/lib/auth/validation';
import { buildPublicPageMetadata } from '@/lib/seo/structured-data';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = buildPublicPageMetadata({
  title: 'Sign In',
  description:
    'Sign in to your REDIC PULSE intelligence account for personalized feeds, bookmarks, alerts, and reading history.',
  path: '/login',
  noIndex: true,
});

const ERROR_MESSAGES: Record<string, string> = {
  verification_failed:
    'Email verification or recovery link expired or was invalid. Please sign in or request a new link.',
  missing_token: 'Missing authentication verification token in callback URL.',
  suspended: 'Your account has been suspended by an administrator.',
  unconfigured: 'Supabase Auth environment variables are not configured yet.',
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string; mode?: string }>;
}) {
  const sp = await searchParams;
  const safeNext = normalizeSafeRedirectTarget(sp.next, '/profile');

  const session = await getAuthenticatedUserSession();
  if (session.status === 'authenticated') {
    redirect(safeNext);
  }

  return (
    <Container className="space-y-8 py-12 sm:py-16">
      <div className="mx-auto max-w-lg space-y-3 text-center">
        <Badge variant="electric">READER &amp; INTELLIGENCE ACCOUNT</Badge>
        <h1 className="font-editorial text-3xl font-bold tracking-tight text-[var(--rp-text-primary)] sm:text-4xl">
          Sign In to REDIC PULSE
        </h1>
        <p className="text-sm text-[var(--rp-text-secondary)]">
          Access saved articles, research reports, category follows, notifications, and your
          personalized intelligence briefing stream.
        </p>
      </div>

      <PublicAuthClient
        initialMode={sp.mode === 'forgot' ? 'forgot' : 'login'}
        supabaseConfigured={isSupabasePublicConfigured()}
        nextPath={safeNext}
        initialError={sp.error ? ERROR_MESSAGES[sp.error] ?? sp.error : undefined}
      />
    </Container>
  );
}
