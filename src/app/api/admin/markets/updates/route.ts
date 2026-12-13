import { revalidatePath } from 'next/cache';
import { BadRequestError, ForbiddenError, NotFoundError, UpstreamError } from '@/lib/api/errors';
import { apiError, apiSuccess } from '@/lib/api/response';
import { requireAdminApiSession } from '@/lib/auth/admin-guard';
import { canPublishContent } from '@/lib/auth/rbac';
import { isValidUuid } from '@/lib/cms/validation';
import {
  validateMarketUpdateInput,
  type MarketUpdateMutationInput,
} from '@/lib/markets/validation';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

function revalidateMarketRoutes() {
  for (const route of ['/markets', '/', '/search']) {
    try {
      revalidatePath(route);
    } catch {
      // Safe no-op outside Next runtime
    }
  }
}

export async function GET() {
  try {
    await requireAdminApiSession('markets');
    const supabase = await createSupabaseServerClient();

    const { data, error } = await supabase
      .from('market_updates')
      .select('*')
      .order('recorded_at', { ascending: false })
      .limit(100);

    if (error) {
      throw new UpstreamError('Failed to fetch market updates.', error);
    }

    return apiSuccess({ updates: data ?? [] }, 200, { 'Cache-Control': 'no-store, max-age=0' });
  } catch (error) {
    return apiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const actor = await requireAdminApiSession('markets');
    const body = (await request.json().catch(() => null)) as MarketUpdateMutationInput | null;
    if (!body) {
      throw new BadRequestError('Request body must be valid JSON.');
    }

    const validated = validateMarketUpdateInput(body, { actorRole: actor.role });
    const supabase = await createSupabaseServerClient();

    const { data: cat } = await supabase
      .from('categories')
      .select('id')
      .eq('slug', 'stock-markets')
      .maybeSingle();

    if (!cat?.id) {
      throw new BadRequestError('Category "stock-markets" not found in database.');
    }

    const { data: created, error } = await supabase
      .from('market_updates')
      .insert({
        category_id: cat.id,
        ...validated,
        created_by: actor.id,
      })
      .select('*')
      .single();

    if (error || !created) {
      throw new UpstreamError('Failed to save market update.', error);
    }

    await supabase.from('admin_activity_logs').insert({
      actor_user_id: actor.id,
      action: validated.is_daily_summary ? 'CREATE_DAILY_MARKET_SUMMARY' : 'CREATE_MARKET_UPDATE',
      target_table: 'market_updates',
      target_id: created.id,
      summary: `Created ${validated.symbol} market entry (${validated.data_status}, ${validated.status}).`,
    });

    revalidateMarketRoutes();
    return apiSuccess({ update: created }, 201);
  } catch (error) {
    return apiError(error);
  }
}

export async function PATCH(request: Request) {
  try {
    const actor = await requireAdminApiSession('markets');
    const body = (await request.json().catch(() => null)) as MarketUpdateMutationInput | null;
    if (!body?.id || !isValidUuid(body.id)) {
      throw new BadRequestError('Valid market update id is required.');
    }

    const supabase = await createSupabaseServerClient();
    const { data: existing } = await supabase
      .from('market_updates')
      .select('id, published_at, symbol')
      .eq('id', body.id)
      .maybeSingle();

    if (!existing) {
      throw new NotFoundError('Market update record not found.');
    }

    const validated = validateMarketUpdateInput(body, {
      actorRole: actor.role,
      existingPublishedAt: existing.published_at,
    });

    const { data: updated, error } = await supabase
      .from('market_updates')
      .update(validated)
      .eq('id', body.id)
      .select('*')
      .single();

    if (error || !updated) {
      throw new UpstreamError('Failed to update market record.', error);
    }

    await supabase.from('admin_activity_logs').insert({
      actor_user_id: actor.id,
      action: 'UPDATE_MARKET_RECORD',
      target_table: 'market_updates',
      target_id: body.id,
      summary: `Updated ${validated.symbol} (${validated.data_status}, ${validated.status}).`,
    });

    revalidateMarketRoutes();
    return apiSuccess({ update: updated });
  } catch (error) {
    return apiError(error);
  }
}

export async function DELETE(request: Request) {
  try {
    const actor = await requireAdminApiSession('markets');
    if (!canPublishContent(actor.role)) {
      throw new ForbiddenError('Only editors and admins may delete market updates.');
    }

    const url = new URL(request.url);
    const id = url.searchParams.get('id');
    if (!isValidUuid(id)) {
      throw new BadRequestError('Valid market update id is required.');
    }

    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.from('market_updates').delete().eq('id', id);
    if (error) {
      throw new UpstreamError('Failed to delete market update.', error);
    }

    await supabase.from('admin_activity_logs').insert({
      actor_user_id: actor.id,
      action: 'DELETE_MARKET_RECORD',
      target_table: 'market_updates',
      target_id: id,
      summary: `Deleted market update ${id}.`,
    });

    revalidateMarketRoutes();
    return apiSuccess({ deleted: true, id });
  } catch (error) {
    return apiError(error);
  }
}
