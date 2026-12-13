import { BadRequestError, ForbiddenError } from '@/lib/api/errors';
import {
  canPublishContent,
  type AdminSectionKey,
  type PlatformRoleSlug,
} from '@/lib/auth/rbac';
import { isValidUuid } from '@/lib/cms/validation';

export type BulkSectionKey =
  | 'news'
  | 'business'
  | 'technology'
  | 'seo'
  | 'government'
  | 'upcoming'
  | 'developers'
  | 'future'
  | 'research'
  | 'newsletter';

export type BulkActionType =
  | 'approve_publish'
  | 'submit_review'
  | 'draft'
  | 'archive'
  | 'delete';

export interface BulkTableSpec {
  tableName:
    | 'articles'
    | 'government_schemes'
    | 'upcoming_launches'
    | 'developer_projects'
    | 'industry_research'
    | 'research_reports'
    | 'newsletter_subscribers';
  requiresVerification: boolean;
  hasScheduleColumn: boolean;
  revalidateRoutes: readonly string[];
}

export const SECTION_BULK_SPECS: Record<BulkSectionKey, BulkTableSpec> = {
  news: {
    tableName: 'articles',
    requiresVerification: false,
    hasScheduleColumn: true,
    revalidateRoutes: ['/news', '/search', '/sitemap.xml'],
  },
  business: {
    tableName: 'articles',
    requiresVerification: false,
    hasScheduleColumn: true,
    revalidateRoutes: ['/business', '/news', '/search', '/sitemap.xml'],
  },
  technology: {
    tableName: 'articles',
    requiresVerification: false,
    hasScheduleColumn: true,
    revalidateRoutes: ['/technology', '/news', '/search', '/sitemap.xml'],
  },
  seo: {
    tableName: 'articles',
    requiresVerification: false,
    hasScheduleColumn: true,
    revalidateRoutes: ['/news', '/search', '/sitemap.xml'],
  },
  government: {
    tableName: 'government_schemes',
    requiresVerification: true,
    hasScheduleColumn: true,
    revalidateRoutes: ['/government', '/search', '/sitemap.xml'],
  },
  upcoming: {
    tableName: 'upcoming_launches',
    requiresVerification: true,
    hasScheduleColumn: true,
    revalidateRoutes: ['/upcoming', '/search', '/sitemap.xml'],
  },
  developers: {
    tableName: 'developer_projects',
    requiresVerification: true,
    hasScheduleColumn: true,
    revalidateRoutes: ['/developers', '/search', '/sitemap.xml'],
  },
  future: {
    tableName: 'industry_research',
    requiresVerification: true,
    hasScheduleColumn: true,
    revalidateRoutes: ['/future', '/research', '/search', '/sitemap.xml'],
  },
  research: {
    tableName: 'research_reports',
    requiresVerification: true,
    hasScheduleColumn: true,
    revalidateRoutes: ['/research', '/future', '/search', '/sitemap.xml'],
  },
  newsletter: {
    tableName: 'newsletter_subscribers',
    requiresVerification: false,
    hasScheduleColumn: false,
    revalidateRoutes: [],
  },
};

export function isValidBulkSection(value: string | undefined): value is BulkSectionKey {
  return Boolean(value && value in SECTION_BULK_SPECS);
}

const VALID_ACTIONS = new Set<BulkActionType>([
  'approve_publish',
  'submit_review',
  'draft',
  'archive',
  'delete',
]);

export function validateBulkActionRequest(input: {
  section?: string;
  action?: string;
  ids?: unknown;
  actorRole: PlatformRoleSlug;
}): {
  section: BulkSectionKey;
  spec: BulkTableSpec;
  action: BulkActionType;
  ids: string[];
} {
  if (!isValidBulkSection(input.section)) {
    throw new BadRequestError('Unsupported bulk operations section.');
  }

  const action = input.action as BulkActionType;
  if (!VALID_ACTIONS.has(action)) {
    throw new BadRequestError('Unsupported bulk action type.');
  }

  const rawIds = Array.isArray(input.ids) ? input.ids : [];
  const ids = Array.from(
    new Set(rawIds.filter((id): id is string => typeof id === 'string' && isValidUuid(id)))
  );
  if (ids.length === 0) {
    throw new BadRequestError('Select at least one valid record UUID for bulk action.');
  }
  if (ids.length > 50) {
    throw new BadRequestError('Bulk operations are limited to 50 records per request.');
  }

  if (
    (action === 'approve_publish' || action === 'archive' || action === 'delete') &&
    !canPublishContent(input.actorRole)
  ) {
    throw new ForbiddenError(
      `Role "${input.actorRole}" may draft or submit for review, but only Editors and Admins may approve/publish, archive, or bulk delete.`
    );
  }

  if (input.section === 'newsletter' && (action === 'submit_review' || action === 'draft')) {
    throw new BadRequestError('Subscribers only support approve_publish (active), archive (unsubscribed), or delete.');
  }

  return {
    section: input.section,
    spec: SECTION_BULK_SPECS[input.section],
    action,
    ids,
  };
}

export function getBulkSectionAsAdminKey(section: BulkSectionKey): AdminSectionKey {
  return section;
}
