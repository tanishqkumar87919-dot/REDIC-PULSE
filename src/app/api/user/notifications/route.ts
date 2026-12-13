import { BadRequestError, UpstreamError } from '@/lib/api/errors';
import { apiError, apiSuccess } from '@/lib/api/response';
import { requireAuthenticatedUserApi } from '@/lib/auth/user-guard';
import { getUserNotifications } from '@/lib/auth/user-data';
import { isValidUuid } from '@/lib/cms/validation';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const member = await requireAuthenticatedUserApi();
    const result = await getUserNotifications(member.id);
    return apiSuccess(result, 200, { 'Cache-Control': 'no-store, max-age=0' });
  } catch (error) {
    return apiError(error);
  }
}

export async function PATCH(request: Request) {
  try {
    const member = await requireAuthenticatedUserApi();
    const body = (await request.json().catch(() => null)) as {
      id?: string;
      markAllRead?: boolean;
    } | null;

    if (!body?.id && !body?.markAllRead) {
      throw new BadRequestError('Provide notification id or markAllRead: true.');
    }

    const supabase = await createSupabaseServerClient();
    const nowIso = new Date().toISOString();

    let query = supabase
      .from('notifications')
      .update({ is_read: true, read_at: nowIso })
      .eq('user_id', member.id);

    if (body.id) {
      if (!isValidUuid(body.id)) throw new BadRequestError('Invalid notification ID.');
      query = query.eq('id', body.id);
    } else {
      query = query.eq('is_read', false);
    }

    const { error } = await query;
    if (error) {
      throw new UpstreamError('Failed to mark notification(s) as read.', error);
    }

    return apiSuccess({ updated: true });
  } catch (error) {
    return apiError(error);
  }
}

export async function DELETE(request: Request) {
  try {
    const member = await requireAuthenticatedUserApi();
    const url = new URL(request.url);
    const id = url.searchParams.get('id');
    if (!isValidUuid(id)) {
      throw new BadRequestError('Valid notification id is required.');
    }

    const supabase = await createSupabaseServerClient();
    const { error } = await supabase
      .from('notifications')
      .delete()
      .eq('id', id)
      .eq('user_id', member.id);

    if (error) {
      throw new UpstreamError('Failed to delete notification.', error);
    }

    return apiSuccess({ deleted: true, id });
  } catch (error) {
    return apiError(error);
  }
}
