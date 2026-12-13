import { BadRequestError, UpstreamError } from '@/lib/api/errors';
import { apiError, apiSuccess } from '@/lib/api/response';
import { requireAuthenticatedUserApi } from '@/lib/auth/user-guard';
import { getUserBookmarks } from '@/lib/auth/user-data';
import { validateBookmarkOrHistoryTarget } from '@/lib/auth/validation';
import { isValidUuid } from '@/lib/cms/validation';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const member = await requireAuthenticatedUserApi();
    const bookmarks = await getUserBookmarks(member.id);
    return apiSuccess(bookmarks, 200, { 'Cache-Control': 'no-store, max-age=0' });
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
    } | null;

    const target = validateBookmarkOrHistoryTarget(body ?? {});
    const supabase = await createSupabaseServerClient();

    if (target.articleId) {
      const { data: existing } = await supabase
        .from('bookmarks')
        .select('id')
        .eq('user_id', member.id)
        .eq('article_id', target.articleId)
        .maybeSingle();

      if (!existing) {
        const { error } = await supabase.from('bookmarks').insert({
          user_id: member.id,
          article_id: target.articleId,
          research_report_id: null,
        });
        if (error) throw new UpstreamError('Unable to save article bookmark.', error);
      }
    } else if (target.researchReportId) {
      const { data: existing } = await supabase
        .from('bookmarks')
        .select('id')
        .eq('user_id', member.id)
        .eq('research_report_id', target.researchReportId)
        .maybeSingle();

      if (!existing) {
        const { error } = await supabase.from('bookmarks').insert({
          user_id: member.id,
          article_id: null,
          research_report_id: target.researchReportId,
        });
        if (error) throw new UpstreamError('Unable to save research report bookmark.', error);
      }
    }

    return apiSuccess({ saved: true, ...target }, 201);
  } catch (error) {
    return apiError(error);
  }
}

export async function DELETE(request: Request) {
  try {
    const member = await requireAuthenticatedUserApi();
    const url = new URL(request.url);
    const id = url.searchParams.get('id');
    const articleId = url.searchParams.get('articleId');
    const researchReportId = url.searchParams.get('researchReportId');

    const supabase = await createSupabaseServerClient();

    if (id) {
      if (!isValidUuid(id)) throw new BadRequestError('Invalid bookmark ID.');
      const { error } = await supabase
        .from('bookmarks')
        .delete()
        .eq('id', id)
        .eq('user_id', member.id);
      if (error) throw new UpstreamError('Failed to remove bookmark.', error);
      return apiSuccess({ removed: true, id });
    }

    const target = validateBookmarkOrHistoryTarget({ articleId, researchReportId });
    let delQuery = supabase.from('bookmarks').delete().eq('user_id', member.id);
    if (target.articleId) {
      delQuery = delQuery.eq('article_id', target.articleId);
    } else if (target.researchReportId) {
      delQuery = delQuery.eq('research_report_id', target.researchReportId);
    }

    const { error } = await delQuery;
    if (error) throw new UpstreamError('Failed to remove bookmark.', error);
    return apiSuccess({ removed: true, ...target });
  } catch (error) {
    return apiError(error);
  }
}
