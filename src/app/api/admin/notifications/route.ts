import { BadRequestError, UpstreamError } from '@/lib/api/errors';
import { apiError, apiSuccess } from '@/lib/api/response';
import { requireAdminApiSession } from '@/lib/auth/admin-guard';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const actor = await requireAdminApiSession('overview');
    const supabase = await createSupabaseServerClient();

    const { data, error } = await supabase
      .from('notifications')
      .select('id, notification_type, title, body, action_url, is_read, created_at')
      .eq('user_id', actor.id)
      .order('created_at', { ascending: false })
      .limit(15);

    if (error) {
      throw new UpstreamError('Failed to fetch notifications.', error);
    }

    return apiSuccess({ notifications: data ?? [] }, 200, {
      'Cache-Control': 'no-store, max-age=0',
    });
  } catch (error) {
    return apiError(error);
  }
}

export async function PATCH(request: Request) {
  try {
    const actor = await requireAdminApiSession('overview');
    const body = (await request.json().catch(() => null)) as {
      id?: string;
      markAllRead?: boolean;
    } | null;

    if (!body?.id && !body?.markAllRead) {
      throw new BadRequestError('Provide notification id or markAllRead: true.');
    }

    const supabase = await createSupabaseServerClient();
    const now = new Date().toISOString();

    let query = supabase
      .from('notifications')
      .update({ is_read: true, read_at: now })
      .eq('user_id', actor.id);

    if (body.id) {
      query = query.eq('id', body.id);
    } else {
      query = query.eq('is_read', false);
    }

    const { error } = await query;
    if (error) {
      throw new UpstreamError('Failed to update notification read status.', error);
    }

    return apiSuccess({ updated: true });
  } catch (error) {
    return apiError(error);
  }
}
