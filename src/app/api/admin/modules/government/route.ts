import { createModuleRouteHandlers } from '@/lib/modules/api-handler';
import {
  validateGovernmentSchemeInput,
  type GovernmentSchemeMutationInput,
} from '@/lib/modules/validation';

export const dynamic = 'force-dynamic';

const handlers = createModuleRouteHandlers<
  GovernmentSchemeMutationInput,
  ReturnType<typeof validateGovernmentSchemeInput>
>({
  section: 'government',
  tableName: 'government_schemes',
  categorySlug: 'government-policies',
  publicRoute: '/government',
  entityLabel: 'Government Scheme',
  validate: validateGovernmentSchemeInput,
  describeTitle: (row) => row.title,
});

export const GET = handlers.GET;
export const POST = handlers.POST;
export const PATCH = handlers.PATCH;
export const DELETE = handlers.DELETE;
