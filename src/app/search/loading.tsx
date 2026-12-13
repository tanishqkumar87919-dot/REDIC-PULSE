import { Container } from '@/components/ui/Container';
import { Skeleton } from '@/components/ui/Skeleton';

export default function SearchLoading() {
  return (
    <Container className="space-y-8 py-12 sm:py-16">
      <Skeleton className="h-10 w-64" />
      <Skeleton className="h-16 w-full" rounded="md" />
      <div className="grid gap-4 md:grid-cols-2">
        {Array.from({ length: 4 }).map((_, idx) => (
          <Skeleton key={idx} className="h-44 w-full" rounded="md" />
        ))}
      </div>
    </Container>
  );
}
