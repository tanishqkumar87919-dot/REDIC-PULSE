import { ArticleEditorClient } from '@/components/admin/cms/ArticleEditorClient';
import { requireAdminSession } from '@/lib/auth/admin-guard';
import { getCmsTaxonomyData } from '@/lib/cms/service';

export const dynamic = 'force-dynamic';

export default async function NewAdminArticlePage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>;
}) {
  const actor = await requireAdminSession('news');
  const sp = await searchParams;
  const taxonomy = await getCmsTaxonomyData();

  return (
    <ArticleEditorClient
      mode="create"
      taxonomy={taxonomy}
      actorRole={actor.role}
      defaultCategorySlug={sp.category}
    />
  );
}
