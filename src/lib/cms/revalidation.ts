import { revalidatePath } from 'next/cache';
import { getPublicEnv } from '@/config/env';

const CATEGORY_ROUTE_MAP: Record<string, string> = {
  'business-startups': '/business',
  'stock-markets': '/markets',
  'technology-ai': '/technology',
  'government-policies': '/government',
  'upcoming-launches': '/upcoming',
  'developer-ecosystem': '/developers',
  'future-markets': '/future',
};

export function buildPublicMediaObjectUrl(
  bucketId: string | null | undefined,
  storagePath: string | null | undefined
): string | undefined {
  if (!bucketId || !storagePath) return undefined;
  const { supabaseUrl } = getPublicEnv();
  if (!supabaseUrl) return undefined;
  const encodedPath = storagePath
    .split('/')
    .map((segment) => encodeURIComponent(segment))
    .join('/');
  return `${supabaseUrl}/storage/v1/object/public/${encodeURIComponent(bucketId)}/${encodedPath}`;
}

/**
 * Clears Next.js cache across public listings, category vertical hubs, detail pages,
 * search, and sitemap.xml whenever articles are published, edited, scheduled, or removed.
 */
export function revalidatePublicArticlePaths(options: {
  categorySlug?: string | null;
  previousCategorySlug?: string | null;
  slug?: string | null;
  previousSlug?: string | null;
}): void {
  const paths = new Set<string>([
    '/',
    '/news',
    '/search',
    '/research',
    '/sitemap.xml',
  ]);

  if (options.categorySlug && CATEGORY_ROUTE_MAP[options.categorySlug]) {
    paths.add(CATEGORY_ROUTE_MAP[options.categorySlug]!);
  }
  if (options.previousCategorySlug && CATEGORY_ROUTE_MAP[options.previousCategorySlug]) {
    paths.add(CATEGORY_ROUTE_MAP[options.previousCategorySlug]!);
  }
  if (options.slug) {
    paths.add(`/news/${options.slug}`);
  }
  if (options.previousSlug) {
    paths.add(`/news/${options.previousSlug}`);
  }

  for (const path of paths) {
    try {
      revalidatePath(path);
    } catch {
      // Safe no-op outside Next runtime
    }
  }
}

export function revalidateModulePaths(extraPaths: readonly string[]): void {
  const targets = new Set<string>(['/', '/search', '/sitemap.xml', ...extraPaths]);
  for (const route of targets) {
    try {
      revalidatePath(route);
    } catch {
      // Safe no-op
    }
  }
}

export function revalidateVisibilityPaths(): void {
  try {
    revalidatePath('/', 'layout');
  } catch {
    // Safe no-op
  }
  revalidateModulePaths([
    '/news',
    '/business',
    '/markets',
    '/technology',
    '/government',
    '/upcoming',
    '/developers',
    '/future',
    '/research',
  ]);
}
