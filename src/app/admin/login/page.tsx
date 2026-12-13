import Link from 'next/link';
import { redirect } from 'next/navigation';
import { AdminLoginForm } from '@/components/admin/AdminLoginForm';
import { BrandLogo } from '@/components/brand/BrandLogo';
import { ThemeToggle } from '@/components/theme/ThemeToggle';
import { Badge } from '@/components/ui/Badge';
import { isSupabasePublicConfigured } from '@/config/env';
import { getAdminSession } from '@/lib/auth/admin-guard';

export const dynamic = 'force-dynamic';

export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const session = await getAdminSession();
  if (session.status === 'authenticated') {
    redirect('/admin');
  }

  const sp = await searchParams;
  const supabaseConfigured = isSupabasePublicConfigured();

  const initialError =
    sp.error === 'forbidden' || session.status === 'forbidden'
      ? session.reason
      : undefined;

  return (
    <div className="flex min-h-screen flex-col justify-between bg-[var(--rp-bg-canvas)] px-4 py-8 text-[var(--rp-text-primary)]">
      <div className="mx-auto flex w-full max-w-md items-center justify-between">
        <Link href="/" className="font-mono text-xs text-[var(--rp-text-muted)] hover:underline">
          ← Public Site
        </Link>
        <ThemeToggle />
      </div>

      <div className="mx-auto my-8 w-full max-w-md space-y-6">
        <div className="flex flex-col items-start gap-3">
          <Badge variant="electric">RESTRICTED ACCESS · /ADMIN</Badge>
          <BrandLogo variant="horizontal" size="lg" showTagline />
          <h1 className="font-display text-2xl font-bold tracking-[-0.02em] text-[var(--rp-text-primary)] sm:text-3xl">
            Admin Control Panel Sign In
          </h1>
          <p className="text-sm text-[var(--rp-text-secondary)]">
            Protected by Supabase Auth, server-side proxy enforcement, and PostgreSQL RBAC roles.
          </p>
        </div>

        <AdminLoginForm
          supabaseConfigured={supabaseConfigured}
          initialError={initialError}
        />
      </div>

      <p className="mx-auto font-mono text-[11px] text-[var(--rp-text-muted)]">
        REDIC PULSE Governance · Public users cannot access /admin routes.
      </p>
    </div>
  );
}
