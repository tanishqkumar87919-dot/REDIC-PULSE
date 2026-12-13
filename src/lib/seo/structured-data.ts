import type { Metadata } from 'next';
import { getPublicEnv } from '@/config/env';
import { SITE_CONFIG } from '@/config/site';
import type {
  ArticleItem,
  IndustryResearchItem,
  ResearchReportItem,
} from '@/types/content';

export function resolveBaseUrl(): string {
  return getPublicEnv().appUrl.replace(/\/$/, '');
}

export function resolveAbsoluteUrl(path: string): string {
  if (/^https?:\/\//i.test(path)) {
    return path;
  }
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return `${resolveBaseUrl()}${normalizedPath}`;
}

/**
 * Serializes JSON-LD safely for inline `<script type="application/ld+json">` injection
 * by neutralizing `<`, `>`, `&`, and line separators against XSS script-tag breakouts.
 */
export function serializeJsonLd(payload: unknown): string {
  return JSON.stringify(payload)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

export interface PublicMetadataOptions {
  title: string;
  description: string;
  path: string;
  type?: 'website' | 'article';
  publishedTime?: string;
  authors?: string[];
  imageUrl?: string | null;
  noIndex?: boolean;
}

export function buildPublicPageMetadata(options: PublicMetadataOptions): Metadata {
  const {
    title,
    description,
    path,
    type = 'website',
    publishedTime,
    authors,
    imageUrl,
    noIndex = false,
  } = options;

  const fullTitle = title.includes(SITE_CONFIG.name)
    ? title
    : `${title} | ${SITE_CONFIG.name}`;

  const images = imageUrl ? [{ url: imageUrl, alt: title }] : undefined;

  return {
    title,
    description,
    alternates: {
      canonical: path,
    },
    ...(noIndex
      ? {
          robots: {
            index: false,
            follow: false,
          },
        }
      : {}),
    openGraph: {
      title: fullTitle,
      description,
      url: path,
      siteName: SITE_CONFIG.name,
      locale: 'en_IN',
      type,
      ...(publishedTime && type === 'article' ? { publishedTime } : {}),
      ...(authors && authors.length > 0 && type === 'article' ? { authors } : {}),
      ...(images ? { images } : {}),
    },
    twitter: {
      card: images ? 'summary_large_image' : 'summary',
      title: fullTitle,
      description,
      ...(imageUrl ? { images: [imageUrl] } : {}),
    },
  };
}

export function buildOrganizationJsonLd() {
  const baseUrl = resolveBaseUrl();
  return {
    '@context': 'https://schema.org',
    '@type': 'NewsMediaOrganization',
    name: SITE_CONFIG.name,
    url: baseUrl,
    slogan: SITE_CONFIG.tagline,
    description: SITE_CONFIG.description,
    areaServed: 'IN',
  };
}

export function buildWebsiteJsonLd() {
  const baseUrl = resolveBaseUrl();
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: SITE_CONFIG.name,
    url: baseUrl,
    potentialAction: {
      '@type': 'SearchAction',
      target: `${baseUrl}/search?q={search_term_string}`,
      'query-input': 'required name=search_term_string',
    },
  };
}

export function buildBreadcrumbJsonLd(items: Array<{ name: string; path: string }>) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      item: resolveAbsoluteUrl(item.path),
    })),
  };
}

export function buildNewsArticleJsonLd(article: ArticleItem) {
  const canonicalUrl = resolveAbsoluteUrl(`/news/${article.slug}`);
  return {
    '@context': 'https://schema.org',
    '@type': 'NewsArticle',
    headline: article.seoTitle || article.title,
    description: article.seoDescription || article.summary,
    datePublished: article.publishedAt,
    mainEntityOfPage: canonicalUrl,
    url: canonicalUrl,
    articleSection: article.categoryName,
    keywords: article.tags.join(', '),
    author: {
      '@type': 'Person',
      name: article.authorName,
      ...(article.authorTitle ? { jobTitle: article.authorTitle } : {}),
    },
    publisher: {
      '@type': 'NewsMediaOrganization',
      name: SITE_CONFIG.name,
      url: resolveBaseUrl(),
    },
    ...(article.coverImageUrl ? { image: [article.coverImageUrl] } : {}),
  };
}

export function buildResearchReportJsonLd(report: ResearchReportItem) {
  const canonicalUrl = resolveAbsoluteUrl(`/research/${report.slug}`);
  return {
    '@context': 'https://schema.org',
    '@type': 'Report',
    name: report.title,
    headline: report.title,
    description: report.summary,
    datePublished: report.publishedAt,
    url: canonicalUrl,
    mainEntityOfPage: canonicalUrl,
    about: report.sectorLabel,
    publisher: {
      '@type': 'NewsMediaOrganization',
      name: SITE_CONFIG.name,
      url: resolveBaseUrl(),
    },
  };
}

export function buildIndustryDossierJsonLd(study: IndustryResearchItem, slug: string) {
  const canonicalUrl = resolveAbsoluteUrl(`/future/${slug}`);
  return {
    '@context': 'https://schema.org',
    '@type': 'TechArticle',
    headline: study.title,
    description: study.summary,
    datePublished: study.publishedAt,
    url: canonicalUrl,
    mainEntityOfPage: canonicalUrl,
    about: study.sector,
    publisher: {
      '@type': 'NewsMediaOrganization',
      name: SITE_CONFIG.name,
      url: resolveBaseUrl(),
    },
  };
}
