import { INTELLIGENCE_VERTICALS } from '@/config/verticals';
import { BadRequestError } from '@/lib/api/errors';
import { isValidUuid } from '@/lib/cms/validation';
import type { DigestCadence } from '@/types/database';

const VALID_VERTICAL_SLUGS = new Set<string>(INTELLIGENCE_VERTICALS.map((v) => v.slug));

export function normalizeSafeRedirectTarget(
  rawNext: string | null | undefined,
  fallback = '/profile'
): string {
  const value = rawNext?.trim() ?? '';
  if (!value || !value.startsWith('/') || value.startsWith('//') || value.startsWith('/\\')) {
    return fallback;
  }
  return value;
}

export function validateEmailInput(rawEmail: string | undefined): string {
  const email = rawEmail?.trim().toLowerCase() ?? '';
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
    throw new BadRequestError('Please enter a valid email address.');
  }
  return email;
}

export function validateStrongPassword(rawPassword: string | undefined): string {
  const password = rawPassword ?? '';
  if (password.length < 8) {
    throw new BadRequestError('Password must be at least 8 characters long.');
  }
  if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
    throw new BadRequestError('Password must contain at least one letter and one number.');
  }
  return password;
}

export function validateProfileUpdateInput(input: {
  fullName?: string;
  bio?: string;
  organization?: string;
  jobTitle?: string;
}) {
  const fullName = input.fullName?.trim() ?? '';
  if (fullName.length < 2 || fullName.length > 100) {
    throw new BadRequestError('Full name must be between 2 and 100 characters.');
  }
  const bio = (input.bio ?? '').trim().slice(0, 600);
  const organization = (input.organization ?? '').trim().slice(0, 120);
  const jobTitle = (input.jobTitle ?? '').trim().slice(0, 120);

  return {
    full_name: fullName,
    bio: bio || null,
    organization: organization || null,
    job_title: jobTitle || null,
  };
}

export function validateNewsletterPreferenceInput(input: {
  fullName?: string;
  verticalSlug?: string;
  cadence?: string;
  notes?: string;
  subscribed?: boolean;
}) {
  const fullName = input.fullName?.trim() ?? '';
  if (fullName.length < 2) {
    throw new BadRequestError('Full name (minimum 2 characters) is required for briefings.');
  }

  const verticalSlug = input.verticalSlug?.trim() || 'business-startups';
  if (!VALID_VERTICAL_SLUGS.has(verticalSlug)) {
    throw new BadRequestError(`Unsupported intelligence vertical "${verticalSlug}".`);
  }

  const rawCadence = input.cadence?.trim() || 'daily_morning';
  let cadence: DigestCadence;
  if (rawCadence === 'daily_morning' || rawCadence === 'daily-morning') {
    cadence = 'daily_morning';
  } else if (rawCadence === 'market_close' || rawCadence === 'market-close') {
    cadence = 'market_close';
  } else if (rawCadence === 'weekly_research' || rawCadence === 'weekly-research') {
    cadence = 'weekly_research';
  } else {
    throw new BadRequestError(`Unsupported digest cadence "${rawCadence}".`);
  }

  return {
    fullName,
    verticalSlug,
    cadence,
    notes: (input.notes ?? '').trim().slice(0, 500) || null,
    status: input.subscribed === false ? ('unsubscribed' as const) : ('active' as const),
  };
}

export function validateBookmarkOrHistoryTarget(input: {
  articleId?: string | null;
  researchReportId?: string | null;
}): { articleId: string | null; researchReportId: string | null } {
  const articleId = input.articleId?.trim() || null;
  const researchReportId = input.researchReportId?.trim() || null;

  const count = (articleId ? 1 : 0) + (researchReportId ? 1 : 0);
  if (count !== 1) {
    throw new BadRequestError(
      'Specify exactly one target: either articleId or researchReportId.'
    );
  }

  if (articleId && !isValidUuid(articleId)) {
    throw new BadRequestError(
      'Sample articles cannot be saved to PostgreSQL; publish or seed articles in Supabase first.'
    );
  }
  if (researchReportId && !isValidUuid(researchReportId)) {
    throw new BadRequestError(
      'Sample reports cannot be saved to PostgreSQL; publish or seed reports in Supabase first.'
    );
  }

  return { articleId, researchReportId };
}

export function validateFollowCategoriesInput(slugs: readonly string[] | undefined): string[] {
  const cleaned = Array.from(
    new Set((slugs ?? []).map((s) => s.trim()).filter((s) => VALID_VERTICAL_SLUGS.has(s)))
  );
  return cleaned;
}
