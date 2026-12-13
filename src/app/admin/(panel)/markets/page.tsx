import {
  MarketAdminClient,
  type AdminIpoRow,
  type AdminMarketArticleRow,
  type AdminMarketUpdateRow,
} from '@/components/admin/markets/MarketAdminClient';
import { getMarketDataProviderEnv } from '@/config/env';
import { requireAdminSession } from '@/lib/auth/admin-guard';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export default async function AdminMarketsPage() {
  const actor = await requireAdminSession('markets');
  const { configuredProviderName } = getMarketDataProviderEnv();
  const supabase = await createSupabaseServerClient();

  const [updatesRes, iposRes, marketCatRes] = await Promise.all([
    supabase.from('market_updates').select('*').order('recorded_at', { ascending: false }).limit(100),
    supabase.from('ipo_information').select('*').order('updated_at', { ascending: false }).limit(100),
    supabase.from('categories').select('id').eq('slug', 'stock-markets').maybeSingle(),
  ]);

  let analysisArticles: AdminMarketArticleRow[] = [];
  if (marketCatRes.data?.id) {
    const { data: artRows } = await supabase
      .from('articles')
      .select('id, slug, title, status, updated_at')
      .eq('category_id', marketCatRes.data.id)
      .order('updated_at', { ascending: false })
      .limit(50);

    analysisArticles = (artRows ?? []).map((a) => ({
      id: a.id,
      slug: a.slug,
      title: a.title,
      status: a.status,
      updatedAt: a.updated_at,
    }));
  }

  return (
    <MarketAdminClient
      initialUpdates={(updatesRes.data ?? []) as unknown as AdminMarketUpdateRow[]}
      initialIpos={(iposRes.data ?? []) as unknown as AdminIpoRow[]}
      analysisArticles={analysisArticles}
      configuredProviderName={configuredProviderName}
      actorRole={actor.role}
    />
  );
}
