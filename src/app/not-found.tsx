import { Button } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';

export default function NotFoundPage() {
  return (
    <Container className="flex min-h-[65vh] flex-col items-start justify-center gap-4 py-16">
      <span className="font-mono text-xs tracking-widest text-[var(--rp-accent-ink)] uppercase">
        HTTP 404
      </span>
      <h1 className="font-editorial text-3xl font-semibold text-[var(--rp-text-primary)]">
        Route Not Found
      </h1>
      <p className="max-w-lg text-sm text-[var(--rp-text-secondary)]">
        The requested intelligence vertical or resource does not exist on REDIC PULSE.
      </p>
      <Button href="/" variant="secondary">
        Back to REDIC PULSE Overview
      </Button>
    </Container>
  );
}
