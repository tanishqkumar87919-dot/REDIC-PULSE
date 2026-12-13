import { Container } from '@/components/ui/Container';
import { Skeleton, SkeletonText } from '@/components/ui/Skeleton';

export default function ArticleDetailLoading() {
  return (
    <Container className="py-12 sm:py-16">
      <div className="mx-auto max-w-4xl space-y-6">
        <Skeleton className="h-4 w-44" />
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-6 w-3/4" />
        <SkeletonText lines={6} className="pt-4" />
      </div>
    </Container>
  );
}
