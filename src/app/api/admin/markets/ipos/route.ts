import { revalidatePath } from 'next/cache';
import { BadRequestError, ForbiddenError, NotFoundError, UpstreamError } from '@/lib/api/errors';
import { apiError, apiSuccess } from '@/lib/api/response';
import { requireAdminApiSession } from '@/lib/auth/admin-guard';
import { canPublishContent } from '@/lib/auth/rbac';
import { isValidUuid } from '@/lib/cms/validation';
import { validateIpoAnnouncementInput, type IpoMutationInput } from '@/lib/markets/validation';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

function revalidateIpoRoutes() {
  for (const route of ['/markets', '/search']) {
    try {
      revalidatePath(route);
    } catch {
      // No-op outside request context
    }
  }
}

export async function GET() {
  try {
    await requireAdminApiSession('markets');
    const supabase = await createSupabaseServerClient();

    const { data, error } = await supabase
      .from('ipo_information')
      .select('*')
      .order('updated_at', { ascending: false })
      .limit(100);

    if (error) {
      throw new UpstreamError('Failed to fetch IPO announcements.', error);
    }

    return apiSuccess({ ipos: data ?? [] }, 200, { 'Cache-Control': 'no-store, max-age=0' });
  } catch (error) {
    return apiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const actor = await requireAdminApiSession('markets');
    const body = (await request.json().catch(() => null)) as IpoMutationInput | null;
    if (!body) {
      throw new BadRequestError('Request body must be valid JSON.');
    }

    const validated = validateIpoAnnouncementInput(body, { actorRole: actor.role });
    const supabase = await createSupabaseServerClient();

    const { data: cat } = await supabase
      .from('categories')
      .select('id')
      .eq('slug', 'stock-markets')
      .maybeSingle();

    if (!cat?.id) {
      throw new BadRequestError('Category "stock-markets" not found in database.');
    }

    const { data: slugTaken } = await supabase
      .from('ipo_information')
      .select('id')
      .eq('slug', validated.slug)
      .maybeSingle();

    if (slugTaken) {
      throw new BadRequestError(`IPO slug "${validated.slug}" already exists.`);
    }

    const { data: created, error } = await supabase
      .from('ipo_information')
      .insert({
        category_id: cat.id,
        ...validated,
        created_by: actor.id,
      })
      .select('*')
      .single();

    if (error || !created) {
      throw new UpstreamError('Failed to create IPO announcement.', error);
    }

    await supabase.from('admin_activity_logs').insert({
      actor_user_id: actor.id,
      action: 'CREATE_IPO_ANNOUNCEMENT',
      target_table: 'ipo_information',
      target_id: created.id,
      summary: `Created IPO announcement "${validated.company_name}" (${validated.status}).`,
    });

    revalidateIpoRoutes();
    return apiSuccess({ ipo: created }, 201);
  } catch (error) {
    return apiError(error);
  }
}

export async function PATCH(request: Request) {
  try {
    const actor = await requireAdminApiSession('markets');
    const body = (await request.json().catch(() => null)) as IpoMutationInput | null;
    if (!body?.id || !isValidUuid(body.id)) {
      throw new BadRequestError('Valid IPO record id is required.');
    }

    const supabase = await createSupabaseServerClient();
    const { data: existing } = await supabase
      .from('ipo_information')
      .select('id, published_at')
      .eq('id', body.id)
      .maybeSingle();

    if (!existing) {
      throw new NotFoundError('IPO announcement record not found.');
    }

    const validated = validateIpoAnnouncementInput(body, {
      actorRole: actor.role,
      existingPublishedAt: existing.published_at,
    });

    const { data: updated, error } = await supabase
      .from('ipo_information')
      .update(validated)
      .eq('id', body.id)
      .select('*')
      .single();

    if (error || !updated) {
      throw new UpstreamError('Failed to update IPO announcement.', error);
    }

    await supabase.from('admin_activity_logs').insert({
      actor_user_id: actor.id,
      action: 'UPDATE_IPO_ANNOUNCEMENT',
      target_table: 'ipo_information',
      target_id: body.id,
      summary: `Updated IPO announcement "${validated.company_name}" (${validated.ipo_status}, ${validated.status}).`,
    });

    revalidateIpoRoutes();
    return apiSuccess({ ipo: updated });
  } catch (error) {
    return apiError(error);
  }
}

export async function DELETE(request: Request) {
  try {
    const actor = await requireAdminApiSession('markets');
    if (!canPublishContent(actor.role)) {
      throw new ForbiddenError('Only editors and admins may delete IPO announcements.');
    }

    const url = new URL(request.url);
    const id = url.searchParams.get('id');
    if (!isValidUuid(id)) {
      throw new BadRequestError('Valid IPO id is required.');
    }

    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.from('ipo_information').delete().eq('id', id);
    if (error) {
      throw new UpstreamError('Failed to delete IPO record.', error);
    }

    await supabase.from('admin_activity_logs').insert({
      actor_user_id: actor.id,
      action: 'DELETE_IPO_ANNOUNCEMENT',
      target_table: 'ipo_information',
      target_id: id,
      summary: `Deleted IPO announcement ${id}.`,
    });

    revalidateIpoRoutes();
    return apiSuccess({ deleted: true, id });
  } catch (error) {
    return apiError(error);
  }
}
