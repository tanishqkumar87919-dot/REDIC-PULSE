import { BadRequestError, ForbiddenError } from '@/lib/api/errors';
import { canPublishContent, type PlatformRoleSlug } from '@/lib/auth/rbac';
import { estimateReadTimeMinutes, isSafeMediaSrc } from '@/lib/cms/rich-text';
import { BUSINESS_BEATS, TECHNOLOGY_BEATS } from '@/config/module-beats';
import type { Json, PublishStatus } from '@/types/database';

export const VALID_PUBLISH_STATUSES: readonly PublishStatus[] = [
  'draft',
  'in_review',
  'scheduled',
  'published',
  'archived',
];

export const ARTICLE_STATUS_LABELS: Record<PublishStatus, string> = {
  draft: 'Draft',
  in_review: 'Pending Review',
  scheduled: 'Scheduled',
  published: 'Published',
  archived: 'Archived',
};

export interface ArticleSourceInput {
  sourceName: string;
  sourceUrl: string;
  sourceType?: string;
  publishedLabel?: string;
  isPrimary?: boolean;
}

export interface ArticleMutationInput {
  title?: string;
  slug?: string;
  subtitle?: string | null;
  summary?: string;
  contentMarkdown?: string;
  categoryId?: string;
  authorId?: string | null;
  coverMediaId?: string | null;
  status?: string;
  scheduledAt?: string | null;
  isBreaking?: boolean;
  isFeatured?: boolean;
  seoTitle?: string | null;
  seoDescription?: string | null;
  moduleBeat?: string | null;
  moduleMeta?: {
    companyOrOrg?: string | null;
    highlightLabel?: string | null;
  } | null;
  tags?: string[];
  sources?: ArticleSourceInput[];
}

export interface ValidatedArticlePayload {
  title: string;
  slug: string;
  subtitle: string | null;
  summary: string;
  contentMarkdown: string;
  categoryId: string;
  authorId: string | null;
  coverMediaId: string | null;
  status: PublishStatus;
  scheduledAt: string | null;
  publishedAt: string | null;
  readTimeMinutes: number;
  isBreaking: boolean;
  isFeatured: boolean;
  seoTitle: string | null;
  seoDescription: string | null;
  metadata: Json;
  tags: Array<{ name: string; slug: string }>;
  sources: Array<{
    source_name: string;
    source_url: string;
    source_type: string;
    published_label: string | null;
    is_primary: boolean;
  }>;
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function slugifyText(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/['’"]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120);
}

export function isValidUuid(value: string | null | undefined): value is string {
  return Boolean(value && UUID_RE.test(value.trim()));
}

export function isValidExternalHttpUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function normalizeTags(rawTags: readonly string[] | undefined): Array<{ name: string; slug: string }> {
  const seen = new Set<string>();
  const normalized: Array<{ name: string; slug: string }> = [];

  for (const raw of rawTags ?? []) {
    const cleanName = raw.trim().replace(/\s+/g, ' ');
    if (!cleanName) continue;
    const slug = slugifyText(cleanName);
    if (!slug || seen.has(slug)) continue;
    seen.add(slug);
    normalized.push({ name: cleanName.slice(0, 60), slug });
  }

  return normalized.slice(0, 15);
}

export function normalizeSources(
  rawSources: readonly ArticleSourceInput[] | undefined
): ValidatedArticlePayload['sources'] {
  const cleaned: ValidatedArticlePayload['sources'] = [];
  const seenUrls = new Set<string>();

  for (const src of rawSources ?? []) {
    const name = src.sourceName?.trim() ?? '';
    const url = src.sourceUrl?.trim() ?? '';
    if (!name && !url) continue;

    if (!name) {
      throw new BadRequestError(`Source label is required for URL "${url}".`);
    }
    if (!isValidExternalHttpUrl(url)) {
      throw new BadRequestError(
        `Source URL "${url}" must be a valid http:// or https:// web address.`
      );
    }
    if (seenUrls.has(url)) continue;
    seenUrls.add(url);

    cleaned.push({
      source_name: name.slice(0, 120),
      source_url: url,
      source_type: src.sourceType?.trim() || 'official_filing',
      published_label: src.publishedLabel?.trim() || null,
      is_primary: Boolean(src.isPrimary),
    });
  }

  return cleaned;
}

export function resolveLifecycleTimestamps(options: {
  status: PublishStatus;
  scheduledAt?: string | null;
  existingPublishedAt?: string | null;
}): { scheduledAt: string | null; publishedAt: string | null } {
  const { status, scheduledAt, existingPublishedAt } = options;

  if (status === 'scheduled') {
    if (!scheduledAt?.trim()) {
      throw new BadRequestError('A valid scheduled date and time is required when status is Scheduled.');
    }
    const parsedDate = new Date(scheduledAt);
    if (Number.isNaN(parsedDate.getTime())) {
      throw new BadRequestError('Invalid scheduled date/time format.');
    }
    return {
      scheduledAt: parsedDate.toISOString(),
      publishedAt: null,
    };
  }

  if (status === 'published') {
    return {
      scheduledAt: null,
      publishedAt: existingPublishedAt || new Date().toISOString(),
    };
  }

  // Draft, Pending Review, and Archived must NEVER retain active public visibility
  return {
    scheduledAt: null,
    publishedAt: null,
  };
}

export function validateArticleMutationInput(
  input: ArticleMutationInput,
  options: {
    actorRole: PlatformRoleSlug;
    existingPublishedAt?: string | null;
  }
): ValidatedArticlePayload {
  const title = input.title?.trim() ?? '';
  if (title.length < 4 || title.length > 220) {
    throw new BadRequestError('Article headline must be between 4 and 220 characters.');
  }

  const slug = slugifyText(input.slug?.trim() || title);
  if (!slug || !SLUG_RE.test(slug)) {
    throw new BadRequestError('URL slug must contain lowercase letters, numbers, and hyphens only.');
  }

  const categoryId = input.categoryId?.trim() ?? '';
  if (!isValidUuid(categoryId)) {
    throw new BadRequestError('A valid intelligence vertical category must be selected.');
  }

  const authorId = input.authorId?.trim() ? input.authorId.trim() : null;
  if (authorId && !isValidUuid(authorId)) {
    throw new BadRequestError('Invalid author identifier.');
  }

  const coverMediaId = input.coverMediaId?.trim() ? input.coverMediaId.trim() : null;
  if (coverMediaId && !isValidUuid(coverMediaId)) {
    throw new BadRequestError('Invalid featured cover media identifier.');
  }

  const status = (input.status?.trim() || 'draft') as PublishStatus;
  if (!VALID_PUBLISH_STATUSES.includes(status)) {
    throw new BadRequestError(`Unsupported article status "${input.status}".`);
  }

  if (
    (status === 'scheduled' || status === 'published' || status === 'archived') &&
    !canPublishContent(options.actorRole)
  ) {
    throw new ForbiddenError(
      `Role "${options.actorRole}" can create drafts and submit for review, but only editors and admins may schedule, publish, or archive articles.`
    );
  }

  const summary = input.summary?.trim() ?? '';
  if (summary.length < 10) {
    throw new BadRequestError('Article summary/description must be at least 10 characters.');
  }

  const contentMarkdown = input.contentMarkdown?.trim() ?? '';
  if (status !== 'draft' && contentMarkdown.length < 20) {
    throw new BadRequestError(
      'Full article body content (minimum 20 characters) is required before submitting, scheduling, or publishing.'
    );
  }
  if (status === 'draft' && contentMarkdown.length === 0) {
    throw new BadRequestError('Article body cannot be completely empty.');
  }

  // Validate any embedded markdown image URLs
  const imageMatches = contentMarkdown.matchAll(/!\[[^\]]*\]\(([^)\s]+)/g);
  for (const m of imageMatches) {
    if (m[1] && !isSafeMediaSrc(m[1])) {
      throw new BadRequestError(`Embedded image URL "${m[1]}" uses an unsupported protocol.`);
    }
  }

  const { scheduledAt, publishedAt } = resolveLifecycleTimestamps({
    status,
    scheduledAt: input.scheduledAt,
    existingPublishedAt: options.existingPublishedAt,
  });

  const cleanBeat = input.moduleBeat?.trim() || null;
  const knownBeat = [...BUSINESS_BEATS, ...TECHNOLOGY_BEATS].find((b) => b.slug === cleanBeat);
  const companyOrOrg = input.moduleMeta?.companyOrOrg?.trim() || null;
  const highlightLabel = input.moduleMeta?.highlightLabel?.trim() || null;

  const mergedTagInputs = [...(input.tags ?? [])];
  if (knownBeat) {
    mergedTagInputs.push(knownBeat.label);
  }

  return {
    title,
    slug,
    subtitle: input.subtitle?.trim() || null,
    summary,
    contentMarkdown,
    categoryId,
    authorId,
    coverMediaId,
    status,
    scheduledAt,
    publishedAt,
    readTimeMinutes: estimateReadTimeMinutes(contentMarkdown),
    isBreaking: Boolean(input.isBreaking),
    isFeatured: Boolean(input.isFeatured),
    seoTitle: input.seoTitle?.trim() || null,
    seoDescription: input.seoDescription?.trim() || null,
    metadata: {
      ...(cleanBeat ? { moduleBeat: cleanBeat } : {}),
      ...(companyOrOrg || highlightLabel
        ? {
            moduleMeta: {
              ...(companyOrOrg ? { companyOrOrg } : {}),
              ...(highlightLabel ? { highlightLabel } : {}),
            },
          }
        : {}),
    },
    tags: normalizeTags(mergedTagInputs),
    sources: normalizeSources(input.sources),
  };
}

export function validateAuthorInput(input: {
  displayName?: string;
  roleTitle?: string;
  bio?: string;
  beatCategoryId?: string | null;
}) {
  const displayName = input.displayName?.trim() ?? '';
  if (displayName.length < 2 || displayName.length > 100) {
    throw new BadRequestError('Author display name must be between 2 and 100 characters.');
  }

  const slug = slugifyText(displayName);
  if (!slug || !SLUG_RE.test(slug)) {
    throw new BadRequestError('Author name could not produce a valid URL slug.');
  }

  const beatCategoryId = input.beatCategoryId?.trim() || null;
  if (beatCategoryId && !isValidUuid(beatCategoryId)) {
    throw new BadRequestError('Invalid beat category identifier.');
  }

  return {
    displayName,
    slug,
    roleTitle: input.roleTitle?.trim() || 'Editorial Analyst',
    bio: input.bio?.trim() || '',
    beatCategoryId,
  };
}

export const ALLOWED_MEDIA_MIME_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
]);

export const MAX_IMAGE_BYTES = 10 * 1024 * 1024; // 10 MiB matching public-media bucket

export function validateImageUploadFile(file: File | null): File {
  if (!file) {
    throw new BadRequestError('An image file must be selected for upload.');
  }
  if (!ALLOWED_MEDIA_MIME_TYPES.has(file.type)) {
    throw new BadRequestError('Only PNG, JPEG, and WebP images are supported.');
  }
  if (file.size <= 0 || file.size > MAX_IMAGE_BYTES) {
    throw new BadRequestError('Image file size must be between 1 byte and 10 MB.');
  }
  return file;
}
