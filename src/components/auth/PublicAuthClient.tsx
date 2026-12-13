'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardBody, CardFooter, CardHeader } from '@/components/ui/Card';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { apiRequest } from '@/lib/api/client';

export type PublicAuthMode = 'login' | 'register' | 'forgot' | 'reset';

export function PublicAuthClient({
  initialMode,
  supabaseConfigured,
  nextPath = '/profile',
  initialError,
}: {
  initialMode: PublicAuthMode;
  supabaseConfigured: boolean;
  nextPath?: string;
  initialError?: string;
}) {
  const router = useRouter();
  const [mode, setMode] = useState<PublicAuthMode>(initialMode);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(initialError ?? null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [awaitingVerificationEmail, setAwaitingVerificationEmail] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (mode !== 'reset' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }

    if (mode === 'register') {
      if (fullName.trim().length < 2) {
        setErrorMsg('Please enter your full name (at least 2 characters).');
        return;
      }
      if (password.length < 8 || !/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
        setErrorMsg('Password must be at least 8 characters and include a letter and a number.');
        return;
      }
      if (password !== confirmPassword) {
        setErrorMsg('Passwords do not match.');
        return;
      }
    }

    if (mode === 'reset') {
      if (password.length < 8 || !/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
        setErrorMsg('New password must be at least 8 characters and include a letter and a number.');
        return;
      }
      if (password !== confirmPassword) {
        setErrorMsg('Passwords do not match.');
        return;
      }
    }

    if (mode === 'login' && password.length < 6) {
      setErrorMsg('Please enter your password.');
      return;
    }

    setLoading(true);
    try {
      if (mode === 'login') {
        const res = await apiRequest<{ authenticated: boolean; redirectTo: string }>(
          '/api/auth/login',
          {
            method: 'POST',
            body: { email, password, next: nextPath },
          }
        );
        router.push(res.redirectTo || nextPath || '/profile');
        router.refresh();
        return;
      }

      if (mode === 'register') {
        const res = await apiRequest<{
          registered: boolean;
          requiresEmailVerification: boolean;
          email: string;
          redirectTo: string | null;
          message: string;
        }>('/api/auth/register', {
          method: 'POST',
          body: { fullName, email, password, confirmPassword },
        });
        if (res.requiresEmailVerification) {
          setAwaitingVerificationEmail(res.email);
          setSuccessMsg(res.message);
        } else {
          router.push(res.redirectTo || '/profile');
          router.refresh();
        }
        return;
      }

      if (mode === 'forgot') {
        const res = await apiRequest<{ sent: boolean; message: string }>(
          '/api/auth/forgot-password',
          {
            method: 'POST',
            body: { email },
          }
        );
        setSuccessMsg(res.message);
        return;
      }

      if (mode === 'reset') {
        const res = await apiRequest<{ updated: boolean; redirectTo: string; message: string }>(
          '/api/auth/reset-password',
          {
            method: 'POST',
            body: { password, confirmPassword },
          }
        );
        setSuccessMsg(res.message);
        router.push(res.redirectTo || '/profile');
        router.refresh();
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Authentication request failed.';
      setErrorMsg(message);
      if (message.toLowerCase().includes('not verified')) {
        setAwaitingVerificationEmail(email.trim().toLowerCase());
      }
    } finally {
      setLoading(false);
    }
  };

  const handleResendVerification = async () => {
    const targetEmail = awaitingVerificationEmail || email.trim().toLowerCase();
    if (!targetEmail) return;
    setResending(true);
    setErrorMsg(null);
    try {
      const res = await apiRequest<{ message: string }>('/api/auth/resend-verification', {
        method: 'POST',
        body: { email: targetEmail },
      });
      setSuccessMsg(res.message);
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : 'Unable to resend verification email.');
    } finally {
      setResending(false);
    }
  };

  const headingByMode: Record<PublicAuthMode, { title: string; badge: string; submit: string }> = {
    login: {
      title: 'Member Sign In',
      badge: 'SUPABASE AUTH · SESSION',
      submit: 'Sign In to REDIC PULSE',
    },
    register: {
      title: 'Create Member Account',
      badge: 'EMAIL VERIFICATION REQUIRED',
      submit: 'Register Account',
    },
    forgot: {
      title: 'Recover Password',
      badge: 'PASSWORD RECOVERY',
      submit: 'Send Recovery Link',
    },
    reset: {
      title: 'Set New Password',
      badge: 'RECOVERY SESSION ACTIVE',
      submit: 'Update Password',
    },
  };

  const meta = headingByMode[mode];

  return (
    <Card className="mx-auto w-full max-w-lg">
      <CardHeader className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-mono text-xs font-medium text-[var(--rp-text-primary)]">
          {meta.title}
        </span>
        <Badge variant="electric">{meta.badge}</Badge>
      </CardHeader>

      <CardBody className="space-y-5">
        {!supabaseConfigured ? (
          <div
            role="note"
            className="rounded-[2px] border border-[var(--rp-border-strong)] border-l-4 border-l-[var(--rp-warning)] bg-[var(--rp-warning-soft)] px-3.5 py-2.5 text-xs text-[var(--rp-text-primary)]"
          >
            Supabase Auth keys (<code className="font-mono">NEXT_PUBLIC_SUPABASE_URL</code> and{' '}
            <code className="font-mono">NEXT_PUBLIC_SUPABASE_ANON_KEY</code>) are not configured in{' '}
            <code className="font-mono">.env.local</code> yet. Protected routes remain safely locked
            until Supabase credentials are supplied.
          </div>
        ) : null}

        {errorMsg ? (
          <div
            role="alert"
            className="rounded-[2px] border border-[var(--rp-negative)]/40 bg-[var(--rp-negative-soft)] px-3.5 py-2.5 text-xs text-[var(--rp-negative)]"
          >
            {errorMsg}
          </div>
        ) : null}

        {successMsg ? (
          <div
            role="status"
            className="rounded-[2px] border border-[var(--rp-positive)]/40 bg-[var(--rp-positive-soft)] px-3.5 py-2.5 text-xs text-[var(--rp-positive)]"
          >
            {successMsg}
          </div>
        ) : null}

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {mode === 'register' ? (
            <FormField id="auth-fullname" label="Full Name" required>
              <Input
                id="auth-fullname"
                type="text"
                autoComplete="name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Aarav Mehta"
                required
              />
            </FormField>
          ) : null}

          {mode !== 'reset' ? (
            <FormField id="auth-email" label="Email Address" required>
              <Input
                id="auth-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="reader@company.in"
                required
              />
            </FormField>
          ) : null}

          {mode === 'login' || mode === 'register' || mode === 'reset' ? (
            <FormField
              id="auth-password"
              label={mode === 'reset' ? 'New Password' : 'Password'}
              hint={
                mode === 'register' || mode === 'reset'
                  ? 'Minimum 8 characters with at least one letter and one number.'
                  : undefined
              }
              required
            >
              <Input
                id="auth-password"
                type="password"
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                required
              />
            </FormField>
          ) : null}

          {mode === 'register' || mode === 'reset' ? (
            <FormField id="auth-confirm-password" label="Confirm Password" required>
              <Input
                id="auth-confirm-password"
                type="password"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter password"
                required
              />
            </FormField>
          ) : null}

          <Button type="submit" variant="primary" size="md" loading={loading} className="w-full">
            {meta.submit}
          </Button>
        </form>

        {awaitingVerificationEmail ? (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[var(--rp-border-subtle)] bg-[var(--rp-bg-canvas)] px-3 py-2 text-xs">
            <span className="text-[var(--rp-text-secondary)]">
              Didn&apos;t receive the verification link for{' '}
              <strong className="text-[var(--rp-text-primary)]">{awaitingVerificationEmail}</strong>?
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              loading={resending}
              onClick={() => void handleResendVerification()}
            >
              Resend Verification
            </Button>
          </div>
        ) : null}
      </CardBody>

      <CardFooter className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--rp-text-secondary)]">
        {mode === 'login' ? (
          <>
            <button
              type="button"
              onClick={() => {
                setMode('forgot');
                setErrorMsg(null);
                setSuccessMsg(null);
              }}
              className="cursor-pointer font-mono text-[var(--rp-accent-ink)] hover:underline"
            >
              Forgot password?
            </button>
            <span>
              New reader?{' '}
              <Link href="/register" className="font-medium text-[var(--rp-accent-ink)] hover:underline">
                Create account →
              </Link>
            </span>
          </>
        ) : mode === 'register' ? (
          <>
            <Link href="/forgot-password" className="font-mono text-[var(--rp-text-muted)] hover:underline">
              Recover password
            </Link>
            <span>
              Already registered?{' '}
              <Link href="/login" className="font-medium text-[var(--rp-accent-ink)] hover:underline">
                Sign in →
              </Link>
            </span>
          </>
        ) : (
          <>
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setErrorMsg(null);
                setSuccessMsg(null);
              }}
              className="cursor-pointer font-mono text-[var(--rp-accent-ink)] hover:underline"
            >
              ← Back to Sign In
            </button>
            <Link href="/register" className="font-medium text-[var(--rp-accent-ink)] hover:underline">
              Create account →
            </Link>
          </>
        )}
      </CardFooter>
    </Card>
  );
}
