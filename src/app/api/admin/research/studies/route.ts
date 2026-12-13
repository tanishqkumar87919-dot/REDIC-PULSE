import { createResearchRouteHandlers } from '@/lib/research/api-handler';
import {
  validateIndustryStudyInput,
  type IndustryStudyMutationInput,
} from '@/lib/research/validation';

export const dynamic = 'force-dynamic';

const handlers = createResearchRouteHandlers<
  IndustryStudyMutationInput,
  ReturnType<typeof validateIndustryStudyInput>
>({
  section: 'future',
  tableName: 'industry_research',
  entityLabel: 'Industry Study',
  validate: validateIndustryStudyInput,
  resolveRevalidatePaths: (row) => [
    '/',
    '/future',
    `/future/${row.research_category}`,
    '/research',
    '/search',
  ],
});

export const GET = handlers.GET;
export const POST = handlers.POST;
export const PATCH = handlers.PATCH;
export const DELETE = handlers.DELETE;
