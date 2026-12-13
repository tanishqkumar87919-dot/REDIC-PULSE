import type { MetadataRoute } from 'next';
import { getPublicEnv } from '@/config/env';

export default function robots(): MetadataRoute.Robots {
  const { appUrl } = getPublicEnv();
  const base = appUrl.replace(/\/$/, '');

  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/admin/', '/api/', '/profile', '/bookmarks', '/notifications', '/auth/'],
      },
    ],
    sitemap: `${base}/sitemap.xml`,
  };
}
