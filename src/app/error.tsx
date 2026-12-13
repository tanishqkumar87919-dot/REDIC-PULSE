'use client';

import { useEffect } from 'react';
import { Button } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('[REDIC PULSE Route Error]', {
      message: error.message,
      digest: error.digest,
    });
  }, [error]);

  return (
    <Container className="flex min-h-[65vh] flex-col items-start justify-center gap-4 py-16">
      <span className="font-mono text-xs tracking-widest text-[var(--rp-negative)] uppercase">
        RUNTIME ERROR BOUNDARY
      </span>
      <h1 className="font-editorial text-3xl font-semibold text-[var(--rp-text-primary)]">
        Unable to render this intelligence view
      </h1>
      <p className="max-w-xl text-sm text-[var(--rp-text-secondary)]">
        An unexpected error occurred while loading this route. No sensitive credentials were exposed.
      </p>
      {error.digest ? (
        <p className="font-mono text-xs text-[var(--rp-text-muted)]">Reference ID: {error.digest}</p>
      ) : null}
      <div className="flex items-center gap-3 pt-2">
        <Button type="button" onClick={() => reset()}>
          Retry View
        </Button>
        <Button href="/" variant="secondary">
          Return to Overview
        </Button>
      </div>
    </Container>
  );
}
