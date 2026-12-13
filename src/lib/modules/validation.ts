import { BadRequestError, ForbiddenError } from '@/lib/api/errors';
import { canPublishContent, type PlatformRoleSlug } from '@/lib/auth/rbac';
import {
  DEVELOPER_ENTRY_TYPES,
  GOVERNMENT_SCHEME_CATEGORIES,
  UPCOMING_LAUNCH_TYPES,
} from '@/config/module-beats';
import {
  isValidExternalHttpUrl,
  resolveLifecycleTimestamps,
  slugifyText,
  VALID_PUBLISH_STATUSES,
} from '@/lib/cms/validation';
import type { LaunchStatus, PublishStatus } from '@/types/database';

const VALID_GOV_CATEGORIES = new Set(GOVERNMENT_SCHEME_CATEGORIES.map((c) => c.slug));
const VALID_DEV_TYPES = new Set(DEVELOPER_ENTRY_TYPES.map((c) => c.slug));
const VALID_LAUNCH_TYPES = new Set(UPCOMING_LAUNCH_TYPES.map((c) => c.slug));
const VALID_LAUNCH_STATUS = new Set<LaunchStatus>([
  'announced',
  'in_progress',
  'launched',
  'delayed',
]);

function assertVerifiedPublicationGate(options: {
  status: PublishStatus;
  isVerified: boolean;
  sourceUrl: string | null;
  sourceLabel?: string;
  actorRole: PlatformRoleSlug;
  scheduledAt?: string | null;
  existingPublishedAt?: string | null;
}): { scheduledAt: string | null; publishedAt: string | null } {
  if (!VALID_PUBLISH_STATUSES.includes(options.status)) {
    throw new BadRequestError(`Unsupported lifecycle status "${options.status}".`);
  }

  if (
    (options.status === 'scheduled' ||
      options.status === 'published' ||
      options.status === 'archived') &&
    !canPublishContent(options.actorRole)
  ) {
    throw new ForbiddenError(
      `Role "${options.actorRole}" can author drafts and submit for review, but only editors and admins may schedule, publish, or archive entries.`
    );
  }

  // Policy: NEVER publish or schedule unverified information as confirmed public announcements.
  if (options.status === 'published' || options.status === 'scheduled') {
    if (!options.isVerified) {
      throw new BadRequestError(
        'Unverified information cannot be published or scheduled as a confirmed announcement. Complete editorial verification first.'
      );
    }
    if (!options.sourceUrl || !isValidExternalHttpUrl(options.sourceUrl)) {
      throw new BadRequestError(
        'A valid verified http:// or https:// official source URL is required before scheduling or publishing.'
      );
    }
    if (options.sourceLabel !== undefined && options.sourceLabel.trim().length < 2) {
      throw new BadRequestError(
        'Source attribution name is required before scheduling or publishing.'
      );
    }
  }

  return resolveLifecycleTimestamps({
    status: options.status,
    scheduledAt: options.scheduledAt,
    existingPublishedAt: options.existingPublishedAt,
  });
}

export interface GovernmentSchemeMutationInput {
  id?: string;
  title?: string;
  slug?: string;
  schemeCategory?: string;
  ministry?: string;
  jurisdiction?: string;
  sectorFocus?: string;
  description?: string;
  eligibilitySummary?: string;
  benefitsSummary?: string;
  applicationProcedure?: string;
  outlayCrores?: string | number | null;
  officialUrl?: string | null;
  publishedAt?: string | null;
  scheduledAt?: string | null;
  isVerified?: boolean;
  status?: string;
}

export function validateGovernmentSchemeInput(
  input: GovernmentSchemeMutationInput,
  options: { actorRole: PlatformRoleSlug; existingPublishedAt?: string | null }
) {
  const title = input.title?.trim() ?? '';
  const slug = slugifyText(input.slug?.trim() || title);
  const schemeCategory = input.schemeCategory?.trim() || 'central-scheme';
  const ministry = input.ministry?.trim() ?? '';
  const jurisdiction = input.jurisdiction?.trim() || 'Union Government';
  const sectorFocus = input.sectorFocus?.trim() || 'Public Policy';
  const description = input.description?.trim() ?? '';
  const eligibilitySummary = input.eligibilitySummary?.trim() ?? '';
  const benefitsSummary = input.benefitsSummary?.trim() ?? '';
  const applicationProcedure = input.applicationProcedure?.trim() ?? '';
  const officialUrl = input.officialUrl?.trim() || null;
  const isVerified = Boolean(input.isVerified);
  const status = (input.status?.trim() || 'draft') as PublishStatus;

  if (title.length < 4 || !slug) {
    throw new BadRequestError('Scheme name (min 4 chars) and valid URL slug are required.');
  }
  if (!VALID_GOV_CATEGORIES.has(schemeCategory)) {
    throw new BadRequestError(`Invalid government update category "${schemeCategory}".`);
  }
  if (ministry.length < 2) {
    throw new BadRequestError('Issuing department / ministry is required.');
  }
  if (
    description.length < 10 ||
    eligibilitySummary.length < 6 ||
    benefitsSummary.length < 6 ||
    applicationProcedure.length < 6
  ) {
    throw new BadRequestError(
      'Description, eligibility, benefits, and application procedure are all required.'
    );
  }
  if (officialUrl && !isValidExternalHttpUrl(officialUrl)) {
    throw new BadRequestError('Official source must be a valid http:// or https:// URL.');
  }

  let outlayCrores: number | null = null;
  if (input.outlayCrores !== '' && input.outlayCrores !== null && input.outlayCrores !== undefined) {
    const parsedOutlay = Number(input.outlayCrores);
    if (!Number.isFinite(parsedOutlay) || parsedOutlay < 0) {
      throw new BadRequestError('Outlay amount (Crores) must be a non-negative number.');
    }
    outlayCrores = parsedOutlay;
  }

  const requestedPublishedAt =
    input.publishedAt?.trim() && !Number.isNaN(Date.parse(input.publishedAt))
      ? new Date(input.publishedAt).toISOString()
      : options.existingPublishedAt ?? null;

  const { scheduledAt, publishedAt } = assertVerifiedPublicationGate({
    status,
    isVerified,
    sourceUrl: officialUrl,
    actorRole: options.actorRole,
    scheduledAt: input.scheduledAt,
    existingPublishedAt: requestedPublishedAt,
  });

  return {
    title,
    slug,
    scheme_category: schemeCategory,
    ministry,
    jurisdiction,
    sector_focus: sectorFocus,
    description,
    eligibility_summary: eligibilitySummary,
    benefits_summary: benefitsSummary,
    application_procedure: applicationProcedure,
    outlay_crores: outlayCrores,
    official_url: officialUrl,
    is_verified: isVerified,
    status,
    scheduled_at: scheduledAt,
    published_at: publishedAt,
  };
}

export interface DeveloperProjectMutationInput {
  id?: string;
  name?: string;
  slug?: string;
  entryType?: string;
  maintainer?: string;
  repoUrl?: string | null;
  homepageUrl?: string | null;
  primaryLanguage?: string;
  license?: string;
  ecosystemTag?: string;
  releaseOrEventLabel?: string | null;
  starsSnapshot?: string | number | null;
  summary?: string;
  isVerified?: boolean;
  scheduledAt?: string | null;
  status?: string;
}

export function validateDeveloperProjectInput(
  input: DeveloperProjectMutationInput,
  options: { actorRole: PlatformRoleSlug; existingPublishedAt?: string | null }
) {
  const name = input.name?.trim() ?? '';
  const slug = slugifyText(input.slug?.trim() || name);
  const entryType = input.entryType?.trim() || 'github-project';
  const maintainer = input.maintainer?.trim() ?? '';
  const primaryLanguage = input.primaryLanguage?.trim() || 'Multi-language';
  const license = input.license?.trim() || 'MIT / Open';
  const ecosystemTag = input.ecosystemTag?.trim() || 'Open Source';
  const releaseOrEventLabel = input.releaseOrEventLabel?.trim() || null;
  const repoUrl = input.repoUrl?.trim() || null;
  const homepageUrl = input.homepageUrl?.trim() || null;
  const summary = input.summary?.trim() ?? '';
  const isVerified = Boolean(input.isVerified);
  const status = (input.status?.trim() || 'draft') as PublishStatus;

  if (name.length < 2 || !slug) {
    throw new BadRequestError('Developer Hub entry title and valid URL slug are required.');
  }
  if (!VALID_DEV_TYPES.has(entryType)) {
    throw new BadRequestError(`Invalid Developer Hub entry type "${entryType}".`);
  }
  if (maintainer.length < 2 || summary.length < 10) {
    throw new BadRequestError('Maintainer/organizer and summary (min 10 chars) are required.');
  }
  if (repoUrl && !isValidExternalHttpUrl(repoUrl)) {
    throw new BadRequestError('Repository URL must use http:// or https://.');
  }
  if (homepageUrl && !isValidExternalHttpUrl(homepageUrl)) {
    throw new BadRequestError('Official URL / Homepage must use http:// or https://.');
  }

  const verificationSourceUrl = repoUrl || homepageUrl;
  const starsRaw = Number(input.starsSnapshot ?? 0);
  if (!Number.isFinite(starsRaw) || starsRaw < 0) {
    throw new BadRequestError('Stars / metric count must be a non-negative integer.');
  }

  const { scheduledAt, publishedAt } = assertVerifiedPublicationGate({
    status,
    isVerified,
    sourceUrl: verificationSourceUrl,
    actorRole: options.actorRole,
    scheduledAt: input.scheduledAt,
    existingPublishedAt: options.existingPublishedAt,
  });

  return {
    name,
    slug,
    entry_type: entryType,
    maintainer,
    repo_url: repoUrl,
    homepage_url: homepageUrl,
    primary_language: primaryLanguage,
    license,
    ecosystem_tag: ecosystemTag,
    release_or_event_label: releaseOrEventLabel,
    stars_snapshot: Math.round(starsRaw),
    summary,
    is_verified: isVerified,
    status,
    scheduled_at: scheduledAt,
    published_at: publishedAt,
  };
}

export interface UpcomingLaunchMutationInput {
  id?: string;
  title?: string;
  slug?: string;
  organization?: string;
  launchType?: string;
  region?: string;
  expectedDate?: string | null;
  expectedWindow?: string | null;
  launchStatus?: LaunchStatus;
  summary?: string;
  sourceName?: string;
  referenceUrl?: string | null;
  isVerified?: boolean;
  scheduledAt?: string | null;
  status?: string;
}

export function validateUpcomingLaunchInput(
  input: UpcomingLaunchMutationInput,
  options: { actorRole: PlatformRoleSlug; existingPublishedAt?: string | null }
) {
  const title = input.title?.trim() ?? '';
  const slug = slugifyText(input.slug?.trim() || title);
  const organization = input.organization?.trim() ?? '';
  const launchType = input.launchType?.trim() || 'technology-announcements';
  const region = input.region?.trim() || 'India / Global';
  const expectedDate = input.expectedDate?.trim() || null;
  const expectedWindow = input.expectedWindow?.trim() || expectedDate || 'Official Schedule Pending';
  const launchStatus = (input.launchStatus ?? 'announced') as LaunchStatus;
  const summary = input.summary?.trim() ?? '';
  const sourceName = input.sourceName?.trim() ?? '';
  const referenceUrl = input.referenceUrl?.trim() || null;
  const isVerified = Boolean(input.isVerified);
  const status = (input.status?.trim() || 'draft') as PublishStatus;

  if (title.length < 4 || !slug) {
    throw new BadRequestError('Launch announcement title (min 4 chars) and slug are required.');
  }
  if (!VALID_LAUNCH_TYPES.has(launchType)) {
    throw new BadRequestError(`Invalid launch category "${launchType}".`);
  }
  if (!VALID_LAUNCH_STATUS.has(launchStatus)) {
    throw new BadRequestError(`Invalid launch status "${launchStatus}".`);
  }
  if (organization.length < 2 || summary.length < 10) {
    throw new BadRequestError('Organization and summary (min 10 chars) are required.');
  }
  if (!sourceName) {
    throw new BadRequestError('Source name is required for every launch announcement.');
  }
  if (referenceUrl && !isValidExternalHttpUrl(referenceUrl)) {
    throw new BadRequestError('Source URL must be a valid http:// or https:// address.');
  }

  const { scheduledAt, publishedAt } = assertVerifiedPublicationGate({
    status,
    isVerified,
    sourceUrl: referenceUrl,
    sourceLabel: sourceName,
    actorRole: options.actorRole,
    scheduledAt: input.scheduledAt,
    existingPublishedAt: options.existingPublishedAt,
  });

  return {
    title,
    slug,
    organization,
    launch_type: launchType,
    region,
    expected_date: expectedDate,
    expected_window: expectedWindow,
    launch_status: launchStatus,
    summary,
    source_name: sourceName,
    reference_url: referenceUrl,
    is_verified: isVerified,
    status,
    scheduled_at: scheduledAt,
    published_at: publishedAt,
  };
}
