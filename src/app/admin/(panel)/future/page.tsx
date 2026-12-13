import { ResearchAdminClient } from '@/components/admin/research/ResearchAdminClient';
import { requireAdminSession } from '@/lib/auth/admin-guard';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export default async function AdminFuturePage() {
  const actor = await requireAdminSession('future');
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from('industry_research')
    .select('*')
    .order('updated_at', { ascending: false })
    .limit(120);

  return (
    <ResearchAdminClient
      mode="studies"
      initialRows={(data ?? []) as never[]}
      actorRole={actor.role}
    />
  );
}
