'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { apiRequest } from '@/lib/api/client';

export function SaveBookmarkButton({
  targetType,
  targetId,
  isSample = false,
  signedIn = false,
  initialSaved = false,
}: {
  targetType: 'article' | 'report';
  targetId: string;
  isSample?: boolean;
  signedIn?: boolean;
  initialSaved?: boolean;
}) {
  const [saved, setSaved] = useState(initialSaved);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const handleToggle = async () => {
    setNotice(null);

    if (isSample) {
      setNotice(
        'Sample preview entry — connect Supabase and publish this record to save to /bookmarks.'
      );
      return;
    }

    if (!signedIn) {
      setNotice('auth');
      return;
    }

    setBusy(true);
    try {
      if (saved) {
        const param =
          targetType === 'article'
            ? `articleId=${encodeURIComponent(targetId)}`
            : `researchReportId=${encodeURIComponent(targetId)}`;
        await apiRequest(`/api/user/bookmarks?${param}`, { method: 'DELETE' });
        setSaved(false);
      } else {
        await apiRequest('/api/user/bookmarks', {
          method: 'POST',
          body:
            targetType === 'article'
              ? { articleId: targetId }
              : { researchReportId: targetId },
        });
        setSaved(true);
      }
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Unable to update bookmark.';
      if (msg.toLowerCase().includes('sign in') || msg.toLowerCase().includes('authentication')) {
        setNotice('auth');
      } else {
        setNotice(msg);
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="inline-flex flex-col items-start gap-1.5">
      <Button
        type="button"
        variant={saved ? 'primary' : 'outline'}
        size="sm"
        loading={busy}
        onClick={() => void handleToggle()}
      >
        {saved
          ? targetType === 'article'
            ? '✓ Article Saved'
            : '✓ Report Saved'
          : targetType === 'article'
            ? 'Save Article'
            : 'Save Research Report'}
      </Button>

      {notice === 'auth' ? (
        <p className="font-mono text-[11px] text-[var(--rp-text-muted)]">
          <Link href="/login" className="text-[var(--rp-accent-ink)] underline">
            Sign in
          </Link>{' '}
          to save to your{' '}
          <Link href="/bookmarks" className="text-[var(--rp-accent-ink)] underline">
            bookmarks
          </Link>
          .
        </p>
      ) : notice ? (
        <p className="font-mono text-[11px] text-[var(--rp-warning)]">{notice}</p>
      ) : null}
    </div>
  );
}
