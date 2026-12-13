'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { apiRequest } from '@/lib/api/client';

export function FollowCategoryButton({
  categorySlug,
  categoryLabel,
  signedIn = false,
  initialFollowing = false,
}: {
  categorySlug: string;
  categoryLabel: string;
  signedIn?: boolean;
  initialFollowing?: boolean;
}) {
  const [following, setFollowing] = useState(initialFollowing);
  const [busy, setBusy] = useState(false);
  const [hint, setHint] = useState<string | null>(null);

  const handleToggle = async () => {
    setHint(null);
    if (!signedIn) {
      setHint('auth');
      return;
    }

    setBusy(true);
    try {
      const nextFollow = !following;
      await apiRequest('/api/user/follows', {
        method: 'POST',
        body: { categorySlug, follow: nextFollow },
      });
      setFollowing(nextFollow);
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Unable to update follow status.';
      if (msg.toLowerCase().includes('sign in') || msg.toLowerCase().includes('authentication')) {
        setHint('auth');
      } else {
        setHint(msg);
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="inline-flex flex-col items-start gap-1">
      <Button
        type="button"
        variant={following ? 'primary' : 'outline'}
        size="sm"
        loading={busy}
        onClick={() => void handleToggle()}
      >
        {following ? `✓ Following ${categoryLabel}` : `+ Follow ${categoryLabel}`}
      </Button>
      {hint === 'auth' ? (
        <span className="font-mono text-[11px] text-[var(--rp-text-muted)]">
          <Link href="/login" className="text-[var(--rp-accent-ink)] underline">
            Sign in
          </Link>{' '}
          to follow categories in your personalized feed.
        </span>
      ) : hint ? (
        <span className="font-mono text-[11px] text-[var(--rp-warning)]">{hint}</span>
      ) : null}
    </div>
  );
}
