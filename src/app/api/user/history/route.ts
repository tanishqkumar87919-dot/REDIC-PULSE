import { BadRequestError, UpstreamError } from '@/lib/api/errors';
import { apiError, apiSuccess } from '@/lib/api/response';
import { requireAuthenticatedUserApi } from '@/lib/auth/user-guard';
import { getUserReadingHistory } from '@/lib/auth/user-data';
import { validateBookmarkOrHistoryTarget } from '@/lib/auth/validation';
import { isValidUuid } from '@/lib/cms/validation';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const member = await requireAuthenticatedUserApi();
    const history = await getUserReadingHistory(member.id);
    return apiSuccess({ history }, 200, { 'Cache-Control': 'no-store, max-age=0' });
  } catch (error) {
    return apiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const member = await requireAuthenticatedUserApi();
    const body = (await request.json().catch(() => null)) as {
      articleId?: string | null;
      researchReportId?: string | null;
      progressPercent?: number;
    } | null;

    const target = validateBookmarkOrHistoryTarget(body ?? {});
    const progressPercent = Math.max(
      0,
      Math.min(100, Math.round(Number(body?.progressPercent ?? 100)))
    );

    const supabase = await createSupabaseServerClient();
    const nowIso = new Date().toISOString();

    let existingQuery = supabase
      .from('reading_history')
      .select('id, read_count')
      .eq('user_id', member.id);

    existingQuery = target.articleId
      ? existingQuery.eq('article_id', target.articleId)
      : existingQuery.eq('research_report_id', target.researchReportId!);

    const { data: existing } = await existingQuery.maybeSingle();

    if (existing) {
      const { error } = await supabase
        .from('reading_history')
        .update({
          last_read_at: nowIso,
          read_count: (existing.read_count ?? 1) + 1,
          progress_percent: progressPercent,
        })
        .eq('id', existing.id)
        .eq('user_id', member.id);

      if (error) {
        throw new UpstreamError('Failed to update reading history entry.', error);
      }
    } else {
      const { error } = await supabase.from('reading_history').insert({
        user_id: member.id,
        article_id: target.articleId,
        research_report_id: target.researchReportId,
        progress_percent: progressPercent,
        read_count: 1,
        last_read_at: nowIso,
      });

      if (error) {
        throw new UpstreamError('Failed to create reading history entry.', error);
      }
    }

    return apiSuccess({ recorded: true, ...target }, 201);
  } catch (error) {
    return apiError(error);
  }
}

export async function DELETE(request: Request) {
  try {
    const member = await requireAuthenticatedUserApi();
    const url = new URL(request.url);
    const clearAll = url.searchParams.get('clearAll') === '1';
    const id = url.searchParams.get('id');

    const supabase = await createSupabaseServerClient();

    if (clearAll) {
      const { error } = await supabase
        .from('reading_history')
        .delete()
        .eq('user_id', member.id);
      if (error) throw new UpstreamError('Failed to clear reading history.', error);
      return apiSuccess({ cleared: true });
    }

    if (!isValidUuid(id)) {
      throw new BadRequestError('Provide valid reading history id or clearAll=1.');
    }

    const { error } = await supabase
      .from('reading_history')
      .delete()
      .eq('id', id)
      .eq('user_id', member.id);
    if (error) throw new UpstreamError('Failed to remove reading history entry.', error);
    return apiSuccess({ deleted: true, id });
  } catch (error) {
    return apiError(error);
  }
}
