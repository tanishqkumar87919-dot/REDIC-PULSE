import { BadRequestError, UpstreamError } from '@/lib/api/errors';
import { apiError, apiSuccess } from '@/lib/api/response';
import { requireAuthenticatedUserApi } from '@/lib/auth/user-guard';
import { validateFollowCategoriesInput } from '@/lib/auth/validation';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

async function loadFollowedSlugs(userId: string) {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from('user_category_follows')
    .select('categories(slug, name, short_label, code)')
    .eq('user_id', userId);

  if (error) {
    throw new UpstreamError('Failed to fetch followed categories.', error);
  }

  return (data ?? [])
    .map((row) => {
      const joined = (row as unknown as {
        categories?:
          | { slug: string; name: string; short_label: string; code: string }
          | Array<{ slug: string; name: string; short_label: string; code: string }>
          | null;
      }).categories;
      return Array.isArray(joined) ? joined[0] : joined;
    })
    .filter((c): c is { slug: string; name: string; short_label: string; code: string } => Boolean(c));
}

export async function GET() {
  try {
    const member = await requireAuthenticatedUserApi();
    const followed = await loadFollowedSlugs(member.id);
    return apiSuccess({ followed }, 200, { 'Cache-Control': 'no-store, max-age=0' });
  } catch (error) {
    return apiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const member = await requireAuthenticatedUserApi();
    const body = (await request.json().catch(() => null)) as {
      categorySlug?: string;
      follow?: boolean;
    } | null;

    const cleanSlugs = validateFollowCategoriesInput(body?.categorySlug ? [body.categorySlug] : []);
    if (cleanSlugs.length !== 1) {
      throw new BadRequestError('Valid intelligence vertical categorySlug is required.');
    }
    const targetSlug = cleanSlugs[0]!;

    const supabase = await createSupabaseServerClient();
    const { data: categoryRow } = await supabase
      .from('categories')
      .select('id')
      .eq('slug', targetSlug)
      .maybeSingle();

    if (!categoryRow?.id) {
      throw new BadRequestError(`Category "${targetSlug}" not found.`);
    }

    if (body?.follow === false) {
      const { error } = await supabase
        .from('user_category_follows')
        .delete()
        .eq('user_id', member.id)
        .eq('category_id', categoryRow.id);
      if (error) throw new UpstreamError('Failed to unfollow category.', error);
    } else {
      const { error } = await supabase
        .from('user_category_follows')
        .upsert(
          { user_id: member.id, category_id: categoryRow.id },
          { onConflict: 'user_id,category_id', ignoreDuplicates: true }
        );
      if (error) throw new UpstreamError('Failed to follow category.', error);
    }

    const followed = await loadFollowedSlugs(member.id);
    return apiSuccess({
      following: body?.follow !== false,
      categorySlug: targetSlug,
      followed,
    });
  } catch (error) {
    return apiError(error);
  }
}

export async function PUT(request: Request) {
  try {
    const member = await requireAuthenticatedUserApi();
    const body = (await request.json().catch(() => null)) as { categorySlugs?: string[] } | null;
    const cleanSlugs = validateFollowCategoriesInput(body?.categorySlugs);

    const supabase = await createSupabaseServerClient();
    const { error: delErr } = await supabase
      .from('user_category_follows')
      .delete()
      .eq('user_id', member.id);

    if (delErr) {
      throw new UpstreamError('Failed to reset followed categories.', delErr);
    }

    if (cleanSlugs.length > 0) {
      const { data: categories } = await supabase
        .from('categories')
        .select('id, slug')
        .in('slug', cleanSlugs);

      const inserts = (categories ?? []).map((cat) => ({
        user_id: member.id,
        category_id: cat.id,
      }));

      if (inserts.length > 0) {
        const { error: insErr } = await supabase
          .from('user_category_follows')
          .insert(inserts);
        if (insErr) throw new UpstreamError('Failed to save category follows.', insErr);
      }
    }

    const followed = await loadFollowedSlugs(member.id);
    return apiSuccess({ followed });
  } catch (error) {
    return apiError(error);
  }
}
