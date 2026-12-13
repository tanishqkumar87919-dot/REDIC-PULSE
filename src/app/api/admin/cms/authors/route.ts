import { BadRequestError, UpstreamError } from '@/lib/api/errors';
import { apiError, apiSuccess } from '@/lib/api/response';
import { requireAdminApiSession } from '@/lib/auth/admin-guard';
import { validateAuthorInput } from '@/lib/cms/validation';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    await requireAdminApiSession('news');
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from('authors')
      .select('id, slug, display_name, role_title, bio, beat_category_id, is_active')
      .eq('is_active', true)
      .order('display_name', { ascending: true });

    if (error) {
      throw new UpstreamError('Failed to fetch editorial authors.', error);
    }

    return apiSuccess({
      authors: (data ?? []).map((a) => ({
        id: a.id,
        slug: a.slug,
        displayName: a.display_name,
        roleTitle: a.role_title,
        bio: a.bio,
        beatCategoryId: a.beat_category_id,
      })),
    });
  } catch (error) {
    return apiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const actor = await requireAdminApiSession('news');
    const body = (await request.json().catch(() => null)) as {
      displayName?: string;
      roleTitle?: string;
      bio?: string;
      beatCategoryId?: string | null;
    } | null;

    if (!body) {
      throw new BadRequestError('Request body must be valid JSON.');
    }

    const validated = validateAuthorInput(body);
    const supabase = await createSupabaseServerClient();

    const { data: existingSlug } = await supabase
      .from('authors')
      .select('id')
      .eq('slug', validated.slug)
      .maybeSingle();

    const uniqueSlug = existingSlug
      ? `${validated.slug}-${Math.random().toString(36).slice(2, 6)}`
      : validated.slug;

    const { data: created, error } = await supabase
      .from('authors')
      .insert({
        slug: uniqueSlug,
        display_name: validated.displayName,
        role_title: validated.roleTitle,
        bio: validated.bio,
        beat_category_id: validated.beatCategoryId,
        is_active: true,
      })
      .select('id, slug, display_name, role_title, bio, beat_category_id')
      .single();

    if (error || !created) {
      throw new UpstreamError('Failed to create author profile.', error);
    }

    await supabase.from('admin_activity_logs').insert({
      actor_user_id: actor.id,
      action: 'CREATE_AUTHOR',
      target_table: 'authors',
      target_id: created.id,
      summary: `Added editorial author "${created.display_name}" (${created.role_title}).`,
    });

    return apiSuccess(
      {
        author: {
          id: created.id,
          slug: created.slug,
          displayName: created.display_name,
          roleTitle: created.role_title,
          bio: created.bio,
          beatCategoryId: created.beat_category_id,
        },
      },
      201
    );
  } catch (error) {
    return apiError(error);
  }
}
