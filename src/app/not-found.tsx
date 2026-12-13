import { Button } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';

export default function NotFoundPage() {
  return (
    <Container className="flex min-h-[65vh] flex-col items-start justify-center gap-4 py-16">
      <span className="font-mono text-xs tracking-widest text-sky-400 uppercase">HTTP 404</span>
      <h1 className="font-display text-3xl font-semibold text-white">Route Not Found</h1>
      <p className="max-w-lg text-sm text-slate-400">
        The requested intelligence vertical or resource does not exist on this platform foundation.
      </p>
      <Button href="/" variant="secondary">
        Back to REDIC PULSE Overview
      </Button>
    </Container>
  );
}
