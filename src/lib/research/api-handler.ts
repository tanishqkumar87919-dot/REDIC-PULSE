import { BadRequestError, ForbiddenError, NotFoundError, UpstreamError } from '@/lib/api/errors';
import { apiError, apiSuccess } from '@/lib/api/response';
import { requireAdminApiSession } from '@/lib/auth/admin-guard';
import { canPublishContent, type PlatformRoleSlug } from '@/lib/auth/rbac';
import { revalidateModulePaths } from '@/lib/cms/revalidation';
import { isValidUuid } from '@/lib/cms/validation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import type { PublishStatus } from '@/types/database';

type ResearchTableName = 'industry_research' | 'research_reports';

interface ResearchRouteSpec<TInput extends { id?: string }, TRow extends Record<string, unknown>> {
  section: 'future' | 'research';
  tableName: ResearchTableName;
  entityLabel: string;
  validate: (
    input: TInput,
    options: { actorRole: PlatformRoleSlug; existingPublishedAt?: string | null }
  ) => TRow & { slug: string; status: PublishStatus; research_category: string; title: string };
  resolveRevalidatePaths: (row: { slug: string; research_category: string }) => string[];
}

function lifecycleAuditAction(
  prefix: string,
  prevStatus: PublishStatus | null,
  nextStatus: PublishStatus
): string {
  if (nextStatus === 'published' && prevStatus !== 'published') return `PUBLISH_${prefix}`;
  if (nextStatus === 'scheduled') return `SCHEDULE_${prefix}`;
  if (nextStatus === 'in_review') return `REVIEW_${prefix}`;
  if (nextStatus === 'archived') return `ARCHIVE_${prefix}`;
  return prevStatus ? `UPDATE_${prefix}` : `CREATE_${prefix}`;
}

/**
 * Shared CRUD + RBAC + audit-log route handlers for `industry_research` and `research_reports`.
 */
export function createResearchRouteHandlers<
  TInput extends { id?: string },
  TRow extends Record<string, unknown>,
>(spec: ResearchRouteSpec<TInput, TRow>) {
  const auditEntity = spec.entityLabel.toUpperCase().replace(/[^A-Z0-9]+/g, '_');

  async function GET(request: Request) {
    try {
      await requireAdminApiSession(spec.section);
      const url = new URL(request.url);
      const categoryFilter = url.searchParams.get('category')?.trim() || '';
      const supabase = await createSupabaseServerClient();

      let query = supabase
        .from(spec.tableName)
        .select('*')
        .order('updated_at', { ascending: false })
        .limit(120);

      if (categoryFilter) {
        query = query.eq('research_category', categoryFilter);
      }

      const { data, error } = await query;
      if (error) {
        throw new UpstreamError(`Failed to load ${spec.entityLabel} records.`, error);
      }

      const rows = (data ?? []) as Array<Record<string, unknown>>;

      if (spec.tableName === 'research_reports') {
        const mediaIds = Array.from(
          new Set(
            rows
              .map((row) => row.report_media_id)
              .filter((id): id is string => typeof id === 'string' && id.length > 0)
          )
        );
        const mediaMap = new Map<
          string,
          { id: string; storage_path: string; byte_size: number | null; alt_text: string }
        >();
        if (mediaIds.length > 0) {
          const { data: mediaRows } = await supabase
            .from('media_library')
            .select('id, storage_path, byte_size, alt_text')
            .in('id', mediaIds);
          for (const m of mediaRows ?? []) {
            mediaMap.set(m.id, m);
          }
        }
        return apiSuccess(
          {
            rows: rows.map((row) => {
              const media =
                typeof row.report_media_id === 'string'
                  ? mediaMap.get(row.report_media_id) ?? null
                  : null;
              return {
                ...row,
                pdf_media: media
                  ? {
                      id: media.id,
                      storagePath: media.storage_path,
                      byteSize: media.byte_size,
                      title: media.alt_text,
                    }
                  : null,
              };
            }),
          },
          200,
          { 'Cache-Control': 'no-store, max-age=0' }
        );
      }

      return apiSuccess({ rows }, 200, { 'Cache-Control': 'no-store, max-age=0' });
    } catch (error) {
      return apiError(error);
    }
  }

  async function POST(request: Request) {
    try {
      const actor = await requireAdminApiSession(spec.section);
      const body = (await request.json().catch(() => null)) as TInput | null;
      if (!body) throw new BadRequestError('Request body must be valid JSON.');

      const validated = spec.validate(body, { actorRole: actor.role });
      const supabase = await createSupabaseServerClient();

      const { data: cat } = await supabase
        .from('categories')
        .select('id')
        .eq('slug', 'future-markets')
        .maybeSingle();

      if (!cat?.id) {
        throw new BadRequestError('Primary category "future-markets" not found in database.');
      }

      const { data: slugTaken } = await supabase
        .from(spec.tableName)
        .select('id')
        .eq('slug', validated.slug)
        .maybeSingle();

      if (slugTaken) {
        throw new BadRequestError(`URL slug "${validated.slug}" is already assigned.`);
      }

      const { data: inserted, error } = await supabase
        .from(spec.tableName)
        .insert({
          category_id: cat.id,
          ...validated,
          created_by: actor.id,
        } as never)
        .select('*')
        .single();

      if (error || !inserted) {
        throw new UpstreamError(`Failed to create ${spec.entityLabel}.`, error);
      }

      const insertedId = (inserted as { id: string }).id;
      await supabase.from('admin_activity_logs').insert({
        actor_user_id: actor.id,
        action: lifecycleAuditAction(auditEntity, null, validated.status),
        target_table: spec.tableName,
        target_id: insertedId,
        summary: `Created ${spec.entityLabel} "${validated.title}" (${validated.status}).`,
      });

      revalidateModulePaths(spec.resolveRevalidatePaths(validated));
      return apiSuccess({ row: inserted }, 201);
    } catch (error) {
      return apiError(error);
    }
  }

  async function PATCH(request: Request) {
    try {
      const actor = await requireAdminApiSession(spec.section);
      const body = (await request.json().catch(() => null)) as TInput | null;
      if (!body?.id || !isValidUuid(body.id)) {
        throw new BadRequestError(`Valid ${spec.entityLabel} id is required.`);
      }

      const supabase = await createSupabaseServerClient();
      const { data: existing } = await supabase
        .from(spec.tableName)
        .select('id, status, published_at, slug, research_category')
        .eq('id', body.id)
        .maybeSingle();

      const typedExisting = existing as {
        id: string;
        status: PublishStatus;
        published_at: string | null;
        slug: string;
        research_category: string;
      } | null;

      if (!typedExisting) {
        throw new NotFoundError(`${spec.entityLabel} record not found.`);
      }

      const validated = spec.validate(body, {
        actorRole: actor.role,
        existingPublishedAt: typedExisting.published_at,
      });

      const { data: conflictingSlug } = await supabase
        .from(spec.tableName)
        .select('id')
        .eq('slug', validated.slug)
        .neq('id', body.id)
        .maybeSingle();

      if (conflictingSlug) {
        throw new BadRequestError(`URL slug "${validated.slug}" belongs to another record.`);
      }

      const { data: updated, error } = await supabase
        .from(spec.tableName)
        .update(validated as never)
        .eq('id', body.id)
        .select('*')
        .single();

      if (error || !updated) {
        throw new UpstreamError(`Failed to update ${spec.entityLabel}.`, error);
      }

      await supabase.from('admin_activity_logs').insert({
        actor_user_id: actor.id,
        action: lifecycleAuditAction(auditEntity, typedExisting.status, validated.status),
        target_table: spec.tableName,
        target_id: body.id,
        summary: `Updated ${spec.entityLabel} "${validated.title}" (${typedExisting.status} -> ${validated.status}).`,
      });

      const paths = new Set([
        ...spec.resolveRevalidatePaths(typedExisting),
        ...spec.resolveRevalidatePaths(validated),
      ]);
      revalidateModulePaths(Array.from(paths));

      return apiSuccess({ row: updated });
    } catch (error) {
      return apiError(error);
    }
  }

  async function DELETE(request: Request) {
    try {
      const actor = await requireAdminApiSession(spec.section);
      if (!canPublishContent(actor.role)) {
        throw new ForbiddenError(
          `Only editors and admins may delete ${spec.entityLabel} entries permanently.`
        );
      }

      const url = new URL(request.url);
      const id = url.searchParams.get('id');
      if (!isValidUuid(id)) {
        throw new BadRequestError(`Valid ${spec.entityLabel} id is required.`);
      }

      const supabase = await createSupabaseServerClient();
      const { data: existing } = await supabase
        .from(spec.tableName)
        .select('slug, research_category')
        .eq('id', id)
        .maybeSingle();

      const { error } = await supabase.from(spec.tableName).delete().eq('id', id);
      if (error) {
        throw new UpstreamError(`Failed to delete ${spec.entityLabel}.`, error);
      }

      await supabase.from('admin_activity_logs').insert({
        actor_user_id: actor.id,
        action: `DELETE_${auditEntity}`,
        target_table: spec.tableName,
        target_id: id,
        summary: `Deleted ${spec.entityLabel} ${id}.`,
      });

      if (existing) {
        const typed = existing as { slug: string; research_category: string };
        revalidateModulePaths(spec.resolveRevalidatePaths(typed));
      } else {
        revalidateModulePaths(['/', '/future', '/research']);
      }

      return apiSuccess({ deleted: true, id });
    } catch (error) {
      return apiError(error);
    }
  }

  return { GET, POST, PATCH, DELETE };
}
