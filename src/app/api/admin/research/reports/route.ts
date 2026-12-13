import { createResearchRouteHandlers } from '@/lib/research/api-handler';
import {
  validateResearchReportInput,
  type ResearchReportMutationInput,
} from '@/lib/research/validation';

export const dynamic = 'force-dynamic';

const handlers = createResearchRouteHandlers<
  ResearchReportMutationInput,
  ReturnType<typeof validateResearchReportInput>
>({
  section: 'research',
  tableName: 'research_reports',
  entityLabel: 'Research Report',
  validate: validateResearchReportInput,
  resolveRevalidatePaths: (row) => [
    '/',
    '/research',
    `/research/${row.slug}`,
    '/future',
    `/future/${row.research_category}`,
    '/search',
  ],
});

export const GET = handlers.GET;
export const POST = handlers.POST;
export const PATCH = handlers.PATCH;
export const DELETE = handlers.DELETE;
