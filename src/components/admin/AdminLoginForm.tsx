'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { apiRequest } from '@/lib/api/client';

export function AdminLoginForm({
  supabaseConfigured,
  initialError,
}: {
  supabaseConfigured: boolean;
  initialError?: string;
}) {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(initialError ?? null);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setErrorMsg('Please enter a valid staff email address.');
      return;
    }
    if (password.length < 6) {
      setErrorMsg('Please enter your password (minimum 6 characters).');
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiRequest<{ authenticated: boolean; redirectTo: string }>(
        '/api/admin/auth/login',
        {
          method: 'POST',
          body: { email, password },
        }
      );
      router.push(res.redirectTo || '/admin');
      router.refresh();
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : 'Unable to sign in.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card>
      <CardHeader className="flex items-center justify-between gap-2">
        <span className="font-mono text-xs text-[var(--rp-text-muted)] uppercase">
          Staff Authentication Gate
        </span>
        <span className="font-mono text-[11px] text-[var(--rp-accent-ink)]">
          RBAC: Author · Editor · Admin · Super Admin
        </span>
      </CardHeader>
      <CardBody className="space-y-4">
        {!supabaseConfigured ? (
          <div
            role="note"
            className="rounded-[2px] border border-[var(--rp-border-strong)] border-l-4 border-l-[var(--rp-warning)] bg-[var(--rp-warning-soft)] px-3.5 py-2.5 text-xs text-[var(--rp-text-primary)]"
          >
            Supabase Auth keys (<code className="font-mono">NEXT_PUBLIC_SUPABASE_URL</code> and{' '}
            <code className="font-mono">NEXT_PUBLIC_SUPABASE_ANON_KEY</code>) are not configured in{' '}
            <code className="font-mono">.env.local</code> yet. Protected admin views remain locked.
          </div>
        ) : null}

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <FormField id="admin-email" label="Staff Email" required>
            <Input
              id="admin-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="editor@redicpulse.in"
              required
            />
          </FormField>

          <FormField id="admin-password" label="Password" required>
            <Input
              id="admin-password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              required
            />
          </FormField>

          {errorMsg ? (
            <p
              role="alert"
              className="rounded-md border border-[var(--rp-negative)]/35 bg-[var(--rp-negative-soft)] px-3 py-2 font-mono text-xs text-[var(--rp-negative)]"
            >
              {errorMsg}
            </p>
          ) : null}

          <Button type="submit" variant="primary" size="lg" loading={submitting} className="w-full">
            {submitting ? 'Verifying Credentials…' : 'Sign In to Admin Panel'}
          </Button>
        </form>
      </CardBody>
    </Card>
  );
}
