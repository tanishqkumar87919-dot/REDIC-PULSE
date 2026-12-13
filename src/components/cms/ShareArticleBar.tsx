'use client';

import { useState } from 'react';

export function ShareArticleBar({
  title,
  path,
}: {
  title: string;
  path: string;
}) {
  const [copied, setCopied] = useState(false);

  const resolveShareUrl = () => {
    if (typeof window !== 'undefined') {
      return `${window.location.origin}${path}`;
    }
    return path;
  };

  const handleCopy = async () => {
    try {
      const url = resolveShareUrl();
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const openSharePopup = (network: 'x' | 'linkedin') => {
    const shareUrl = encodeURIComponent(resolveShareUrl());
    const encodedTitle = encodeURIComponent(title);
    const target =
      network === 'x'
        ? `https://twitter.com/intent/tweet?text=${encodedTitle}&url=${shareUrl}`
        : `https://www.linkedin.com/sharing/share-offsite/?url=${shareUrl}`;
    window.open(target, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="flex flex-wrap items-center gap-1.5" aria-label="Share dispatch">
      <button
        type="button"
        onClick={() => void handleCopy()}
        className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-[2px] border border-[var(--rp-border-strong)] bg-[var(--rp-bg-surface)] px-2.5 font-mono text-[10px] font-medium tracking-[0.06em] text-[var(--rp-text-secondary)] uppercase transition-colors hover:border-[var(--rp-text-primary)] hover:text-[var(--rp-text-primary)]"
      >
        {copied ? 'Link Copied ✓' : 'Copy Link'}
      </button>
      <button
        type="button"
        onClick={() => openSharePopup('x')}
        aria-label="Share on X"
        className="inline-flex h-8 cursor-pointer items-center rounded-[2px] border border-[var(--rp-border-strong)] bg-[var(--rp-bg-surface)] px-2.5 font-mono text-[10px] font-medium tracking-[0.06em] text-[var(--rp-text-secondary)] uppercase transition-colors hover:border-[var(--rp-text-primary)] hover:text-[var(--rp-text-primary)]"
      >
        Share · X
      </button>
      <button
        type="button"
        onClick={() => openSharePopup('linkedin')}
        aria-label="Share on LinkedIn"
        className="inline-flex h-8 cursor-pointer items-center rounded-[2px] border border-[var(--rp-border-strong)] bg-[var(--rp-bg-surface)] px-2.5 font-mono text-[10px] font-medium tracking-[0.06em] text-[var(--rp-text-secondary)] uppercase transition-colors hover:border-[var(--rp-text-primary)] hover:text-[var(--rp-text-primary)]"
      >
        LinkedIn
      </button>
    </div>
  );
}
