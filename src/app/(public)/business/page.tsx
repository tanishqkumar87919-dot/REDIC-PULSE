import type { Metadata } from 'next';
import { VerticalDeskPage } from '@/components/sections/VerticalDeskPage';
import { BUSINESS_BEATS } from '@/config/module-beats';
import { getVerticalBySlug } from '@/config/verticals';
import { getPaginatedArticles } from '@/lib/data/queries';
import { buildPublicPageMetadata } from '@/lib/seo/structured-data';

export const dynamic = 'force-dynamic';

const vertical = getVerticalBySlug('business-startups')!;

export const metadata: Metadata = buildPublicPageMetadata({
  title: vertical.name,
  description: vertical.summary,
  path: '/business',
});

export default async function BusinessPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string; beat?: string }>;
}) {
  const sp = await searchParams;
  const query = sp.q?.trim() ?? '';
  const beat = sp.beat?.trim() ?? '';
  const page = Math.max(1, Number(sp.page) || 1);

  const articles = await getPaginatedArticles({
    categorySlug: 'business-startups',
    query: query || undefined,
    moduleBeat: beat || undefined,
    page,
    pageSize: 6,
  });

  return (
    <VerticalDeskPage
      vertical={vertical}
      basePath="/business"
      articles={articles}
      query={query}
      beat={beat}
      beats={BUSINESS_BEATS}
    />
  );
}
