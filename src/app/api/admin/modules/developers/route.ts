import { createModuleRouteHandlers } from '@/lib/modules/api-handler';
import {
  validateDeveloperProjectInput,
  type DeveloperProjectMutationInput,
} from '@/lib/modules/validation';

export const dynamic = 'force-dynamic';

const handlers = createModuleRouteHandlers<
  DeveloperProjectMutationInput,
  ReturnType<typeof validateDeveloperProjectInput>
>({
  section: 'developers',
  tableName: 'developer_projects',
  categorySlug: 'developer-ecosystem',
  publicRoute: '/developers',
  entityLabel: 'Developer Hub Entry',
  validate: validateDeveloperProjectInput,
  describeTitle: (row) => row.name,
});

export const GET = handlers.GET;
export const POST = handlers.POST;
export const PATCH = handlers.PATCH;
export const DELETE = handlers.DELETE;
