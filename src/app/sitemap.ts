import type { MetadataRoute } from 'next';
import { getPublicEnv } from '@/config/env';
import { FUTURE_RESEARCH_CATEGORIES } from '@/config/future-industries';
import {
  getPaginatedArticles,
  getPublicWebsiteVisibilitySettings,
  getResearchReports,
} from '@/lib/data/queries';

export const dynamic = 'force-dynamic';

const STATIC_PUBLIC_PATHS = [
  '/',
  '/news',
  '/business',
  '/markets',
  '/technology',
  '/government',
  '/upcoming',
  '/developers',
  '/future',
  '/research',
  '/search',
  '/about',
  '/contact',
  '/newsletter',
] as const;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { appUrl } = getPublicEnv();
  const base = appUrl.replace(/\/$/, '');

  const [visibility, articlesRes, reportsRes] = await Promise.all([
    getPublicWebsiteVisibilitySettings(),
    getPaginatedArticles({ page: 1, pageSize: 100 }),
    getResearchReports({ page: 1, pageSize: 100 }),
  ]);

  const hidden = new Set(visibility.hiddenSections);
  const now = new Date();
  const entries: MetadataRoute.Sitemap = [];

  for (const path of STATIC_PUBLIC_PATHS) {
    if (hidden.has(path)) continue;
    entries.push({
      url: `${base}${path === '/' ? '' : path}`,
      lastModified: now,
      changeFrequency: path === '/' || path === '/news' || path === '/markets' ? 'hourly' : 'daily',
      priority: path === '/' ? 1 : 0.8,
    });
  }

  if (!hidden.has('/future')) {
    for (const cat of FUTURE_RESEARCH_CATEGORIES) {
      entries.push({
        url: `${base}/future/${cat.slug}`,
        lastModified: now,
        changeFrequency: 'weekly',
        priority: 0.75,
      });
    }
  }

  for (const article of articlesRes.items) {
    entries.push({
      url: `${base}/news/${article.slug}`,
      lastModified: new Date(article.publishedAt || now),
      changeFrequency: 'weekly',
      priority: 0.7,
    });
  }

  if (!hidden.has('/research')) {
    for (const report of reportsRes.items) {
      entries.push({
        url: `${base}/research/${report.slug}`,
        lastModified: new Date(report.publishedAt || now),
        changeFrequency: 'monthly',
        priority: 0.7,
      });
    }
  }

  return entries;
}
