import { Container } from '@/components/ui/Container';
import { Skeleton, SkeletonText } from '@/components/ui/Skeleton';

export default function AppLoading() {
  return (
    <Container className="space-y-8 py-14">
      <div className="space-y-3 border-b border-[var(--rp-border-subtle)] pb-8">
        <Skeleton className="h-4 w-36" />
        <Skeleton className="h-10 w-3/4 max-w-xl" />
        <Skeleton className="h-4 w-2/3 max-w-lg" />
      </div>

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, idx) => (
          <div
            key={idx}
            className="space-y-4 rounded-[2px] border border-[var(--rp-border-subtle)] bg-[var(--rp-bg-surface)] p-5"
          >
            <div className="flex items-center justify-between">
              <Skeleton className="h-3.5 w-20" />
              <Skeleton className="h-5 w-16" />
            </div>
            <Skeleton className="h-6 w-4/5" />
            <SkeletonText lines={3} />
          </div>
        ))}
      </div>
    </Container>
  );
}
