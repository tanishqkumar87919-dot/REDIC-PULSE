import { createModuleRouteHandlers } from '@/lib/modules/api-handler';
import {
  validateUpcomingLaunchInput,
  type UpcomingLaunchMutationInput,
} from '@/lib/modules/validation';

export const dynamic = 'force-dynamic';

const handlers = createModuleRouteHandlers<
  UpcomingLaunchMutationInput,
  ReturnType<typeof validateUpcomingLaunchInput>
>({
  section: 'upcoming',
  tableName: 'upcoming_launches',
  categorySlug: 'upcoming-launches',
  publicRoute: '/upcoming',
  entityLabel: 'Upcoming Launch',
  validate: validateUpcomingLaunchInput,
  describeTitle: (row) => row.title,
});

export const GET = handlers.GET;
export const POST = handlers.POST;
export const PATCH = handlers.PATCH;
export const DELETE = handlers.DELETE;
