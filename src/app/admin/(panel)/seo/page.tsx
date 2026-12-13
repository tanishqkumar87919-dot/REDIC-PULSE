import { SeoAdminClient } from '@/components/admin/seo/SeoAdminClient';
import { requireAdminSession } from '@/lib/auth/admin-guard';
import { getAdminSectionRows } from '@/lib/data/admin-queries';

export const dynamic = 'force-dynamic';

export default async function AdminSeoPage() {
  const actor = await requireAdminSession('seo');
  const initialRows = await getAdminSectionRows('seo');
  return <SeoAdminClient initialRows={initialRows} actorRole={actor.role} />;
}
