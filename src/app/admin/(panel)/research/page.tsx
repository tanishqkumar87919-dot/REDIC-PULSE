import { ResearchAdminClient } from '@/components/admin/research/ResearchAdminClient';
import { requireAdminSession } from '@/lib/auth/admin-guard';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export default async function AdminResearchPage() {
  const actor = await requireAdminSession('research');
  const supabase = await createSupabaseServerClient();

  const [{ data: reports }, { data: studies }] = await Promise.all([
    supabase
      .from('research_reports')
      .select('*')
      .order('updated_at', { ascending: false })
      .limit(120),
    supabase
      .from('industry_research')
      .select('id, title, research_category')
      .order('updated_at', { ascending: false })
      .limit(120),
  ]);

  return (
    <ResearchAdminClient
      mode="reports"
      initialRows={(reports ?? []) as never[]}
      studiesList={(studies ?? []) as Array<{ id: string; title: string; research_category: string }>}
      actorRole={actor.role}
    />
  );
}
