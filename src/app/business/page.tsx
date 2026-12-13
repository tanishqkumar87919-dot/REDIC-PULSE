import type { Metadata } from 'next';
import { VerticalDeskPage } from '@/components/sections/VerticalDeskPage';
import { getVerticalBySlug } from '@/config/verticals';
import { getPaginatedArticles } from '@/lib/data/queries';

export const dynamic = 'force-dynamic';

const vertical = getVerticalBySlug('business-startups')!;

export const metadata: Metadata = {
  title: vertical.name,
  description: vertical.summary,
};

export default async function BusinessPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string }>;
}) {
  const sp = await searchParams;
  const query = sp.q?.trim() ?? '';
  const page = Math.max(1, Number(sp.page) || 1);

  const articles = await getPaginatedArticles({
    categorySlug: 'business-startups',
    query: query || undefined,
    page,
    pageSize: 6,
  });

  return (
    <VerticalDeskPage
      vertical={vertical}
      basePath="/business"
      articles={articles}
      query={query}
    />
  );
}
