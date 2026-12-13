import { revalidatePath } from 'next/cache';
import { ForbiddenError, UpstreamError } from '@/lib/api/errors';
import { apiError, apiSuccess } from '@/lib/api/response';
import { requireAdminApiSession } from '@/lib/auth/admin-guard';
import { canPublishContent } from '@/lib/auth/rbac';
import { fetchLicensedProviderQuotes } from '@/lib/markets/provider';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

/**
 * Syncs verified market quotes from a licensed market-data provider
 * (TWELVE_DATA_API_KEY or ALPHA_VANTAGE_API_KEY) into public.market_updates.
 * Never fabricates numeric values when keys or symbols are unavailable.
 */
export async function POST() {
  try {
    const actor = await requireAdminApiSession('markets');
    if (!canPublishContent(actor.role)) {
      throw new ForbiddenError('Only editors and admins may sync external market feeds.');
    }

    const { quotes, configuredProviderName, checkedAtIso } = await fetchLicensedProviderQuotes();
    const supabase = await createSupabaseServerClient();

    const { data: cat, error: catErr } = await supabase
      .from('categories')
      .select('id')
      .eq('slug', 'stock-markets')
      .maybeSingle();

    if (catErr || !cat?.id) {
      throw new UpstreamError('Category "stock-markets" was not found.', catErr);
    }

    const syncedSymbols: string[] = [];
    const unavailableSymbols: Array<{ symbol: string; reason: string }> = [];

    for (const quote of quotes) {
      if (quote.currentValue === null || quote.dataStatus === 'unavailable') {
        unavailableSymbols.push({ symbol: quote.symbol, reason: quote.sourceName });
        continue;
      }

      const direction =
        quote.direction === 'up' || quote.direction === 'down' ? quote.direction : 'flat';

      const { error: insErr } = await supabase.from('market_updates').insert({
        category_id: cat.id,
        symbol: quote.symbol,
        name: quote.name,
        exchange: quote.exchange,
        asset_class: quote.assetClass,
        current_value: quote.currentValue,
        change_value: quote.changeValue,
        change_percent: quote.changePercent,
        direction,
        currency: quote.currency,
        summary: `Synced from licensed provider ${quote.providerName}.`,
        source_name: quote.sourceName,
        provider_name: quote.providerName,
        data_status: quote.dataStatus,
        delay_minutes: quote.delayMinutes,
        is_daily_summary: false,
        recorded_at: quote.recordedAt,
        status: 'published',
        published_at: checkedAtIso,
        created_by: actor.id,
      });

      if (!insErr) {
        syncedSymbols.push(quote.symbol);
      }
    }

    await supabase.from('admin_activity_logs').insert({
      actor_user_id: actor.id,
      action: 'SYNC_MARKET_FEED',
      target_table: 'market_updates',
      summary: `Market provider sync (${configuredProviderName ?? 'unconfigured'}): ${syncedSymbols.length} updated, ${unavailableSymbols.length} unavailable.`,
    });

    try {
      revalidatePath('/markets');
      revalidatePath('/');
    } catch {
      // Safe no-op
    }

    return apiSuccess({
      configuredProviderName,
      checkedAtIso,
      syncedCount: syncedSymbols.length,
      syncedSymbols,
      unavailableCount: unavailableSymbols.length,
      unavailableSymbols,
    });
  } catch (error) {
    return apiError(error);
  }
}
