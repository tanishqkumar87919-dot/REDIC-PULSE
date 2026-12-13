import { Phase8ModuleAdminClient } from '@/components/admin/modules/Phase8ModuleAdminClient';
import { requireAdminSession } from '@/lib/auth/admin-guard';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export default async function AdminDevelopersPage() {
  const actor = await requireAdminSession('developers');
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from('developer_projects')
    .select('*')
    .order('updated_at', { ascending: false })
    .limit(120);

  return (
    <Phase8ModuleAdminClient
      mode="developers"
      initialRows={(data ?? []) as never[]}
      actorRole={actor.role}
    />
  );
}
