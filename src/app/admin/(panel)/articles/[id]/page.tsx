import { notFound } from 'next/navigation';
import { ArticleEditorClient } from '@/components/admin/cms/ArticleEditorClient';
import { requireAdminSession } from '@/lib/auth/admin-guard';
import { getAdminArticleById, getCmsTaxonomyData } from '@/lib/cms/service';

export const dynamic = 'force-dynamic';

export default async function EditAdminArticlePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const actor = await requireAdminSession('news');
  const { id } = await params;

  const [taxonomy, article] = await Promise.all([
    getCmsTaxonomyData(),
    getAdminArticleById(id),
  ]);

  if (!article) {
    notFound();
  }

  return (
    <ArticleEditorClient
      mode="edit"
      initialArticle={article}
      taxonomy={taxonomy}
      actorRole={actor.role}
    />
  );
}
