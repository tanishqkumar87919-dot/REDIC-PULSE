import { BadRequestError, ForbiddenError, NotFoundError, UpstreamError } from '@/lib/api/errors';
import { apiError, apiSuccess } from '@/lib/api/response';
import { requireAdminApiSession } from '@/lib/auth/admin-guard';
import { canPublishContent, type PlatformRoleSlug } from '@/lib/auth/rbac';
import { revalidateModulePaths } from '@/lib/cms/revalidation';
import { isValidUuid } from '@/lib/cms/validation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import type { PublishStatus } from '@/types/database';

export type ManagedModuleKey = 'government' | 'developers' | 'upcoming';

interface ModuleTableSpec<TInput, TRow extends Record<string, unknown>> {
  section: ManagedModuleKey;
  tableName: 'government_schemes' | 'developer_projects' | 'upcoming_launches';
  categorySlug: string;
  publicRoute: string;
  entityLabel: string;
  validate: (
    input: TInput,
    options: { actorRole: PlatformRoleSlug; existingPublishedAt?: string | null }
  ) => TRow & { slug: string; status: PublishStatus };
  describeTitle: (row: TRow) => string;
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

export function createModuleRouteHandlers<
  TInput extends { id?: string },
  TRow extends Record<string, unknown>,
>(spec: ModuleTableSpec<TInput, TRow>) {
  const auditEntity = spec.entityLabel.toUpperCase().replace(/[^A-Z0-9]+/g, '_');

  async function GET() {
    try {
      await requireAdminApiSession(spec.section);
      const supabase = await createSupabaseServerClient();
      const { data, error } = await supabase
        .from(spec.tableName)
        .select('*')
        .order('updated_at', { ascending: false })
        .limit(120);

      if (error) {
        throw new UpstreamError(`Failed to load ${spec.entityLabel} records.`, error);
      }

      return apiSuccess({ rows: data ?? [] }, 200, { 'Cache-Control': 'no-store, max-age=0' });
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
        .eq('slug', spec.categorySlug)
        .maybeSingle();

      if (!cat?.id) {
        throw new BadRequestError(`Category "${spec.categorySlug}" not found in database.`);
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
        summary: `Created ${spec.entityLabel} "${spec.describeTitle(validated)}" (${validated.status}).`,
      });

      revalidateModulePaths([spec.publicRoute]);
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
        .select('id, status, published_at')
        .eq('id', body.id)
        .maybeSingle();

      const typedExisting = existing as {
        id: string;
        status: PublishStatus;
        published_at: string | null;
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
        summary: `Updated ${spec.entityLabel} "${spec.describeTitle(validated)}" (${typedExisting.status} -> ${validated.status}).`,
      });

      revalidateModulePaths([spec.publicRoute]);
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

      revalidateModulePaths([spec.publicRoute]);
      return apiSuccess({ deleted: true, id });
    } catch (error) {
      return apiError(error);
    }
  }

  return { GET, POST, PATCH, DELETE };
}
