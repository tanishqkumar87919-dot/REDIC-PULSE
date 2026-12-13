import { BadRequestError, ForbiddenError, UpstreamError } from '@/lib/api/errors';
import { apiError, apiSuccess } from '@/lib/api/response';
import { requireAdminApiSession } from '@/lib/auth/admin-guard';
import {
  ADMIN_NAV_ITEMS,
  canAssignRole,
  canPublishContent,
  isAdminRole,
  parseRawPlatformRole,
  type AdminSectionKey,
  type PlatformRoleSlug,
} from '@/lib/auth/rbac';
import { revalidatePublicArticlePaths } from '@/lib/cms/revalidation';
import { getAdminSectionRows } from '@/lib/data/admin-queries';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import type { Json, PublishStatus, SubscriptionStatus } from '@/types/database';

export const dynamic = 'force-dynamic';

const VALID_SECTIONS = new Set<string>(ADMIN_NAV_ITEMS.map((item) => item.key));

function parseSection(value: string | null | undefined): AdminSectionKey {
  if (!value || !VALID_SECTIONS.has(value)) {
    throw new BadRequestError('Invalid or missing admin section identifier.');
  }
  return value as AdminSectionKey;
}

const SECTION_TABLE_MAP: Partial<Record<AdminSectionKey, string>> = {
  news: 'articles',
  business: 'articles',
  technology: 'articles',
  seo: 'articles',
  government: 'government_schemes',
  upcoming: 'upcoming_launches',
  developers: 'developer_projects',
  future: 'industry_research',
  research: 'research_reports',
  newsletter: 'newsletter_subscribers',
  users: 'users',
  settings: 'website_settings',
};

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const section = parseSection(url.searchParams.get('section'));
    await requireAdminApiSession(section);

    const q = url.searchParams.get('q') ?? undefined;
    const status = url.searchParams.get('status') ?? undefined;
    const rows = await getAdminSectionRows(section, { q, status });

    return apiSuccess({ section, rows }, 200, { 'Cache-Control': 'no-store, max-age=0' });
  } catch (error) {
    return apiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => null)) as {
      section?: string;
      title?: string;
      slug?: string;
      summary?: string;
      contentMarkdown?: string;
      categorySlug?: string;
      status?: PublishStatus;
      key?: string;
      value?: Json;
      description?: string;
      isPublic?: boolean;
    } | null;

    if (!body) {
      throw new BadRequestError('Request body must be valid JSON.');
    }

    const section = parseSection(body.section);
    const actor = await requireAdminApiSession(section);
    const supabase = await createSupabaseServerClient();

    if (section === 'settings') {
      const key = body.key?.trim() ?? '';
      if (!/^[a-z][a-z0-9_]{1,63}$/.test(key)) {
        throw new BadRequestError('Setting key must be lowercase snake_case.');
      }

      const { error } = await supabase.from('website_settings').upsert({
        key,
        value: body.value ?? null,
        description: body.description?.trim() ?? '',
        is_public: Boolean(body.isPublic),
        updated_by: actor.id,
      });

      if (error) throw new UpstreamError('Failed to save website setting.', error);

      await supabase.from('admin_activity_logs').insert({
        actor_user_id: actor.id,
        action: 'UPSERT_SETTING',
        target_table: 'website_settings',
        target_id: key,
        summary: `Updated website setting "${key}".`,
      });

      return apiSuccess({ saved: true, id: key }, 201);
    }

    if (section === 'news' || section === 'business' || section === 'technology') {
      const title = body.title?.trim() ?? '';
      const summary = body.summary?.trim() ?? '';
      const rawSlug =
        body.slug?.trim() ||
        title
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '');

      if (title.length < 4 || summary.length < 10 || !rawSlug) {
        throw new BadRequestError('Title (min 4 chars), summary (min 10 chars), and slug are required.');
      }

      const requestedStatus: PublishStatus = body.status ?? 'draft';
      if (requestedStatus === 'published' && !canPublishContent(actor.role)) {
        throw new ForbiddenError('Only editors and admins may publish directly.');
      }

      const categorySlug =
        body.categorySlug ||
        (section === 'business'
          ? 'business-startups'
          : section === 'technology'
            ? 'technology-ai'
            : 'business-startups');

      const { data: categoryRow, error: catErr } = await supabase
        .from('categories')
        .select('id')
        .eq('slug', categorySlug)
        .maybeSingle();

      if (catErr || !categoryRow) {
        throw new BadRequestError(`Category "${categorySlug}" was not found in database.`);
      }

      const { data: inserted, error: insertErr } = await supabase
        .from('articles')
        .insert({
          category_id: categoryRow.id,
          slug: rawSlug,
          title,
          summary,
          content_markdown: body.contentMarkdown?.trim() || summary,
          status: requestedStatus,
          published_at: requestedStatus === 'published' ? new Date().toISOString() : null,
          created_by: actor.id,
        })
        .select('id, slug')
        .single();

      if (insertErr || !inserted) {
        throw new UpstreamError('Unable to create article record.', insertErr);
      }

      await supabase.from('admin_activity_logs').insert({
        actor_user_id: actor.id,
        action: 'CREATE_ARTICLE',
        target_table: 'articles',
        target_id: inserted.id,
        summary: `Created article "${title}" (${requestedStatus}).`,
      });

      return apiSuccess({ created: true, id: inserted.id, slug: inserted.slug }, 201);
    }

    throw new BadRequestError(`Creation via /api/admin/records is not enabled for "${section}".`);
  } catch (error) {
    return apiError(error);
  }
}

export async function PATCH(request: Request) {
  try {
    const body = (await request.json().catch(() => null)) as {
      section?: string;
      id?: string;
      status?: string;
      scheduledAt?: string;
      seoTitle?: string;
      seoDescription?: string;
      roleSlug?: string;
      isActive?: boolean;
    } | null;

    if (!body?.id) {
      throw new BadRequestError('Target record id is required.');
    }

    const section = parseSection(body.section);
    const actor = await requireAdminApiSession(section);
    const supabase = await createSupabaseServerClient();

    if (section === 'seo') {
      if (!canPublishContent(actor.role)) {
        throw new ForbiddenError('Only editors and admins may update SEO metadata.');
      }

      const { error } = await supabase
        .from('articles')
        .update({
          seo_title: body.seoTitle?.trim() || null,
          seo_description: body.seoDescription?.trim() || null,
        })
        .eq('id', body.id);

      if (error) throw new UpstreamError('Failed to update article SEO fields.', error);

      await supabase.from('admin_activity_logs').insert({
        actor_user_id: actor.id,
        action: 'UPDATE_SEO',
        target_table: 'articles',
        target_id: body.id,
        summary: `Updated SEO metadata for article ${body.id}.`,
      });

      return apiSuccess({ updated: true, id: body.id });
    }

    if (section === 'users') {
      if (!isAdminRole(actor.role)) {
        throw new ForbiddenError('Only Admins and Super Admins may modify user roles or status.');
      }

      const { data: targetUser } = await supabase
        .from('users')
        .select('id, user_roles(slug)')
        .eq('id', body.id)
        .maybeSingle();

      if (!targetUser) {
        throw new BadRequestError('Target user record not found.');
      }

      const targetJoined = (targetUser as unknown as {
        user_roles?: { slug?: string } | Array<{ slug?: string }> | null;
      }).user_roles;
      const existingRoleSlug = parseRawPlatformRole(
        Array.isArray(targetJoined) ? targetJoined[0]?.slug : targetJoined?.slug
      );

      const updates: { role_id?: string; is_active?: boolean } = {};
      if (body.roleSlug) {
        const nextRole: PlatformRoleSlug = parseRawPlatformRole(body.roleSlug);
        if (!canAssignRole(actor.role, nextRole, existingRoleSlug)) {
          throw new ForbiddenError(
            'Only Super Admin may assign or modify Admin or Super Admin privileges.'
          );
        }

        const { data: roleRow } = await supabase
          .from('user_roles')
          .select('id')
          .eq('slug', nextRole)
          .maybeSingle();
        if (!roleRow) {
          throw new BadRequestError(
            `Role "${body.roleSlug}" not seeded in public.user_roles. Run migration 0010 / seed.sql.`
          );
        }
        updates.role_id = roleRow.id;
      }
      if (typeof body.isActive === 'boolean') {
        if (!canAssignRole(actor.role, existingRoleSlug, existingRoleSlug)) {
          throw new ForbiddenError(
            'Only Super Admin may suspend or reactivate Admin/Super Admin accounts.'
          );
        }
        updates.is_active = body.isActive;
      }

      const { error } = await supabase.from('users').update(updates).eq('id', body.id);
      if (error) throw new UpstreamError('Failed to update user record.', error);

      await supabase.from('admin_activity_logs').insert({
        actor_user_id: actor.id,
        action: 'UPDATE_USER_RBAC',
        target_table: 'users',
        target_id: body.id,
        summary: `Updated user ${body.id} role/status.`,
      });

      return apiSuccess({ updated: true, id: body.id });
    }

    if (section === 'newsletter') {
      const subStatus = body.status as SubscriptionStatus | undefined;
      if (subStatus !== 'pending' && subStatus !== 'active' && subStatus !== 'unsubscribed') {
        throw new BadRequestError('Invalid newsletter subscription status.');
      }

      const { error } = await supabase
        .from('newsletter_subscribers')
        .update({
          status: subStatus,
          ...(subStatus === 'active'
            ? { verified_at: new Date().toISOString(), unsubscribed_at: null }
            : {}),
          ...(subStatus === 'unsubscribed'
            ? { unsubscribed_at: new Date().toISOString() }
            : {}),
        })
        .eq('id', body.id);

      if (error) throw new UpstreamError('Failed to update newsletter subscriber.', error);

      await supabase.from('admin_activity_logs').insert({
        actor_user_id: actor.id,
        action: 'UPDATE_SUBSCRIBER_STATUS',
        target_table: 'newsletter_subscribers',
        target_id: body.id,
        summary: `Changed newsletter subscriber (${body.id}) status to ${subStatus}.`,
      });

      return apiSuccess({ updated: true, id: body.id, status: subStatus });
    }

    const tableName = SECTION_TABLE_MAP[section];
    if (!tableName || !body.status) {
      throw new BadRequestError('Missing update status or unsupported section.');
    }

    const nextStatus = body.status as PublishStatus;
    if (
      nextStatus !== 'draft' &&
      nextStatus !== 'in_review' &&
      nextStatus !== 'scheduled' &&
      nextStatus !== 'published' &&
      nextStatus !== 'archived'
    ) {
      throw new BadRequestError(`Unsupported publish status "${body.status}".`);
    }

    if (
      (nextStatus === 'scheduled' || nextStatus === 'published' || nextStatus === 'archived') &&
      !canPublishContent(actor.role)
    ) {
      throw new ForbiddenError('Only editors and admins may schedule, publish, or archive content.');
    }

    const hasScheduleColumn =
      tableName === 'articles' ||
      tableName === 'government_schemes' ||
      tableName === 'developer_projects' ||
      tableName === 'upcoming_launches' ||
      tableName === 'industry_research' ||
      tableName === 'research_reports';

    const requiresVerification =
      tableName === 'government_schemes' ||
      tableName === 'developer_projects' ||
      tableName === 'upcoming_launches' ||
      tableName === 'industry_research' ||
      tableName === 'research_reports';

    if (
      requiresVerification &&
      (nextStatus === 'published' || nextStatus === 'scheduled')
    ) {
      const { data: targetRow } = await supabase
        .from(tableName as 'government_schemes')
        .select('id, is_verified')
        .eq('id', body.id)
        .maybeSingle();
      if (!targetRow?.is_verified) {
        throw new BadRequestError(
          'Unverified information cannot be published or scheduled as a confirmed announcement.'
        );
      }
    }

    const publishUpdate: {
      status: PublishStatus;
      published_at?: string | null;
      scheduled_at?: string | null;
    } = {
      status: nextStatus,
    };
    if (nextStatus === 'published') {
      publishUpdate.published_at = new Date().toISOString();
      if (hasScheduleColumn) publishUpdate.scheduled_at = null;
    } else if (nextStatus === 'scheduled') {
      if (!hasScheduleColumn) {
        throw new BadRequestError('Scheduled status is not supported for this module table.');
      }
      if (!body.scheduledAt) {
        throw new BadRequestError('scheduledAt timestamp is required when scheduling.');
      }
      const parsedDate = new Date(body.scheduledAt);
      if (Number.isNaN(parsedDate.getTime())) {
        throw new BadRequestError('Invalid scheduledAt timestamp.');
      }
      publishUpdate.scheduled_at = parsedDate.toISOString();
      publishUpdate.published_at = null;
    } else {
      publishUpdate.published_at = null;
      if (hasScheduleColumn) publishUpdate.scheduled_at = null;
    }

    const { error } = await supabase
      .from(tableName as 'articles')
      .update(publishUpdate)
      .eq('id', body.id);

    if (error) throw new UpstreamError(`Failed to update ${tableName}.`, error);

    if (tableName === 'articles') {
      revalidatePublicArticlePaths({});
    }

    await supabase.from('admin_activity_logs').insert({
      actor_user_id: actor.id,
      action: 'UPDATE_STATUS',
      target_table: tableName,
      target_id: body.id,
      summary: `Changed ${tableName} (${body.id}) status to ${nextStatus}.`,
    });

    return apiSuccess({ updated: true, id: body.id, status: nextStatus });
  } catch (error) {
    return apiError(error);
  }
}

export async function DELETE(request: Request) {
  try {
    const url = new URL(request.url);
    const section = parseSection(url.searchParams.get('section'));
    const id = url.searchParams.get('id');

    if (!id) {
      throw new BadRequestError('Target record id is required.');
    }

    const actor = await requireAdminApiSession(section);
    if (!canPublishContent(actor.role)) {
      throw new ForbiddenError('Only editors and admins may delete records.');
    }

    const tableName = SECTION_TABLE_MAP[section];
    if (!tableName || tableName === 'users') {
      throw new BadRequestError('Deletion is not permitted for this table.');
    }

    const supabase = await createSupabaseServerClient();
    const { error } =
      tableName === 'website_settings'
        ? await supabase.from('website_settings').delete().eq('key', id)
        : await supabase
            .from(tableName as 'articles')
            .delete()
            .eq('id', id);

    if (error) throw new UpstreamError(`Failed to delete from ${tableName}.`, error);

    if (tableName === 'articles') {
      revalidatePublicArticlePaths({});
    }

    await supabase.from('admin_activity_logs').insert({
      actor_user_id: actor.id,
      action: 'DELETE_RECORD',
      target_table: tableName,
      target_id: id,
      summary: `Deleted record ${id} from ${tableName}.`,
    });

    return apiSuccess({ deleted: true, id });
  } catch (error) {
    return apiError(error);
  }
}
