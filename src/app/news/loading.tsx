import { NewsCardSkeleton } from '@/components/cards/NewsCard';
import { Container } from '@/components/ui/Container';
import { Skeleton } from '@/components/ui/Skeleton';

export default function NewsLoading() {
  return (
    <Container className="space-y-8 py-12 sm:py-16">
      <div className="space-y-3 border-b border-[var(--rp-border-subtle)] pb-8">
        <Skeleton className="h-5 w-32" />
        <Skeleton className="h-10 w-80" />
        <Skeleton className="h-4 w-2/3 max-w-xl" />
      </div>
      <Skeleton className="h-16 w-full" rounded="md" />
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, idx) => (
          <NewsCardSkeleton key={idx} />
        ))}
      </div>
    </Container>
  );
}
