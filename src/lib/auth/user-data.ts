import { getSupabaseConfigStatus } from '@/config/env';
import { getFutureIndustryBySlug } from '@/config/future-industries';
import { INTELLIGENCE_VERTICALS } from '@/config/verticals';
import { getRoleDisplayLabel, isStaffRole } from '@/lib/auth/rbac';
import {
  getAuthenticatedUserSession,
  type AuthenticatedMember,
} from '@/lib/auth/user-guard';
import { isValidUuid } from '@/lib/cms/validation';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { getPaginatedArticles } from '@/lib/data/queries';
import type { ArticleItem } from '@/types/content';
import type { DigestCadence, NotificationType, SubscriptionStatus } from '@/types/database';

export interface FollowedCategorySummary {
  id: string;
  slug: string;
  code: string;
  name: string;
  shortLabel: string;
}

export interface UserNewsletterPreference {
  id: string;
  cadence: DigestCadence;
  preferredCategorySlug: string | null;
  notes: string;
  status: SubscriptionStatus;
}

export interface SavedArticleBookmark {
  bookmarkId: string;
  savedAt: string;
  articleId: string;
  slug: string;
  title: string;
  summary: string;
  publishedAt: string;
  categorySlug: string;
  categoryLabel: string;
}

export interface SavedReportBookmark {
  bookmarkId: string;
  savedAt: string;
  reportId: string;
  slug: string;
  title: string;
  summary: string;
  sectorLabel: string;
  researchCategory: string;
  hasPdfAsset: boolean;
  publishedAt: string;
}

export interface ReadingHistoryEntry {
  id: string;
  kind: 'article' | 'report';
  targetId: string;
  slug: string;
  title: string;
  summary: string;
  badgeLabel: string;
  href: string;
  lastReadAt: string;
  readCount: number;
  progressPercent: number;
}

export interface UserNotificationItem {
  id: string;
  notificationType: NotificationType;
  title: string;
  body: string;
  actionUrl: string | null;
  isRead: boolean;
  readAt: string | null;
  createdAt: string;
}

export async function getUserAccountBundle(member: AuthenticatedMember) {
  const supabase = await createSupabaseServerClient();

  if (member.emailVerified && getSupabaseConfigStatus().adminConfigured) {
    try {
      const admin = createSupabaseAdminClient();
      await admin
        .from('newsletter_subscribers')
        .update({ user_id: member.id })
        .eq('email', member.email.toLowerCase())
        .is('user_id', null);
    } catch {
      // Non-critical linking
    }
  }

  const [followsRes, subRes, bookmarksCountRes, unreadCountRes, historyCountRes] =
    await Promise.all([
      supabase
        .from('user_category_follows')
        .select('category_id, categories(id, slug, code, name, short_label)')
        .eq('user_id', member.id)
        .order('created_at', { ascending: true }),
      supabase
        .from('newsletter_subscribers')
        .select('id, cadence, notes, status, categories(slug)')
        .eq('user_id', member.id)
        .maybeSingle(),
      supabase
        .from('bookmarks')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', member.id),
      supabase
        .from('notifications')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', member.id)
        .eq('is_read', false),
      supabase
        .from('reading_history')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', member.id),
    ]);

  const followedCategories: FollowedCategorySummary[] = [];
  for (const row of followsRes.data ?? []) {
    const joined = (row as unknown as {
      categories?:
        | { id: string; slug: string; code: string; name: string; short_label: string }
        | Array<{ id: string; slug: string; code: string; name: string; short_label: string }>
        | null;
    }).categories;
    const cat = Array.isArray(joined) ? joined[0] : joined;
    if (cat) {
      followedCategories.push({
        id: cat.id,
        slug: cat.slug,
        code: cat.code,
        name: cat.name,
        shortLabel: cat.short_label,
      });
    }
  }

  let newsletter: UserNewsletterPreference | null = null;
  const typedSub = subRes.data as unknown as {
    id: string;
    cadence: DigestCadence;
    notes: string | null;
    status: SubscriptionStatus;
    categories?: { slug?: string } | Array<{ slug?: string }> | null;
  } | null;
  if (typedSub) {
    const joinedCat = typedSub.categories;
    const prefSlug = Array.isArray(joinedCat) ? joinedCat[0]?.slug : joinedCat?.slug;
    newsletter = {
      id: typedSub.id,
      cadence: typedSub.cadence,
      preferredCategorySlug: prefSlug ?? null,
      notes: typedSub.notes ?? '',
      status: typedSub.status,
    };
  }

  return {
    profile: {
      id: member.id,
      email: member.email,
      emailVerified: member.emailVerified,
      emailVerifiedAt: member.emailVerifiedAt,
      fullName: member.fullName ?? '',
      bio: member.bio ?? '',
      organization: member.organization ?? '',
      jobTitle: member.jobTitle ?? '',
      role: member.canonicalRole,
      roleLabel: getRoleDisplayLabel(member.role),
      isStaff: isStaffRole(member.role),
      createdAt: member.createdAt,
    },
    followedCategories,
    newsletter,
    counts: {
      bookmarks: bookmarksCountRes.count ?? 0,
      unreadNotifications: unreadCountRes.count ?? 0,
      readingHistory: historyCountRes.count ?? 0,
      followedCategories: followedCategories.length,
    },
  };
}

export async function getUserBookmarks(userId: string): Promise<{
  articles: SavedArticleBookmark[];
  reports: SavedReportBookmark[];
}> {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from('bookmarks')
    .select(
      'id, created_at, article_id, research_report_id, articles(id, slug, title, summary, published_at, created_at, status, categories(slug, short_label)), research_reports(id, slug, title, summary, research_category, published_at, created_at, status, report_media_id)'
    )
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(100);

  const articles: SavedArticleBookmark[] = [];
  const reports: SavedReportBookmark[] = [];

  for (const row of data ?? []) {
    const typed = row as unknown as {
      id: string;
      created_at: string;
      article_id: string | null;
      research_report_id: string | null;
      articles?: {
        id: string;
        slug: string;
        title: string;
        summary: string;
        published_at: string | null;
        created_at: string;
        categories?: { slug?: string; short_label?: string } | null;
      } | null;
      research_reports?: {
        id: string;
        slug: string;
        title: string;
        summary: string;
        research_category: string;
        published_at: string | null;
        created_at: string;
        report_media_id: string | null;
      } | null;
    };

    if (typed.article_id && typed.articles) {
      articles.push({
        bookmarkId: typed.id,
        savedAt: typed.created_at,
        articleId: typed.articles.id,
        slug: typed.articles.slug,
        title: typed.articles.title,
        summary: typed.articles.summary,
        publishedAt: typed.articles.published_at ?? typed.articles.created_at,
        categorySlug: typed.articles.categories?.slug ?? 'business-startups',
        categoryLabel: typed.articles.categories?.short_label ?? 'News',
      });
    } else if (typed.research_report_id && typed.research_reports) {
      const catMeta = getFutureIndustryBySlug(typed.research_reports.research_category);
      reports.push({
        bookmarkId: typed.id,
        savedAt: typed.created_at,
        reportId: typed.research_reports.id,
        slug: typed.research_reports.slug,
        title: typed.research_reports.title,
        summary: typed.research_reports.summary,
        sectorLabel: catMeta?.name ?? 'Research Report',
        researchCategory: typed.research_reports.research_category,
        hasPdfAsset: Boolean(typed.research_reports.report_media_id),
        publishedAt: typed.research_reports.published_at ?? typed.research_reports.created_at,
      });
    }
  }

  return { articles, reports };
}

export async function getUserReadingHistory(userId: string): Promise<ReadingHistoryEntry[]> {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from('reading_history')
    .select(
      'id, article_id, research_report_id, progress_percent, read_count, last_read_at, articles(id, slug, title, summary, categories(short_label)), research_reports(id, slug, title, summary, research_category)'
    )
    .eq('user_id', userId)
    .order('last_read_at', { ascending: false })
    .limit(30);

  const items: ReadingHistoryEntry[] = [];
  for (const row of data ?? []) {
    const typed = row as unknown as {
      id: string;
      article_id: string | null;
      research_report_id: string | null;
      progress_percent: number;
      read_count: number;
      last_read_at: string;
      articles?: {
        id: string;
        slug: string;
        title: string;
        summary: string;
        categories?: { short_label?: string } | null;
      } | null;
      research_reports?: {
        id: string;
        slug: string;
        title: string;
        summary: string;
        research_category: string;
      } | null;
    };

    if (typed.article_id && typed.articles) {
      items.push({
        id: typed.id,
        kind: 'article',
        targetId: typed.articles.id,
        slug: typed.articles.slug,
        title: typed.articles.title,
        summary: typed.articles.summary,
        badgeLabel: typed.articles.categories?.short_label ?? 'Article',
        href: `/news/${typed.articles.slug}`,
        lastReadAt: typed.last_read_at,
        readCount: typed.read_count,
        progressPercent: typed.progress_percent,
      });
    } else if (typed.research_report_id && typed.research_reports) {
      const cat = getFutureIndustryBySlug(typed.research_reports.research_category);
      items.push({
        id: typed.id,
        kind: 'report',
        targetId: typed.research_reports.id,
        slug: typed.research_reports.slug,
        title: typed.research_reports.title,
        summary: typed.research_reports.summary,
        badgeLabel: cat?.shortLabel ?? 'Research',
        href: `/research/${typed.research_reports.slug}`,
        lastReadAt: typed.last_read_at,
        readCount: typed.read_count,
        progressPercent: typed.progress_percent,
      });
    }
  }

  return items;
}

export async function getUserNotifications(userId: string): Promise<{
  notifications: UserNotificationItem[];
  unreadCount: number;
}> {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from('notifications')
    .select('id, notification_type, title, body, action_url, is_read, read_at, created_at')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(50);

  const notifications: UserNotificationItem[] = (data ?? []).map((n) => ({
    id: n.id,
    notificationType: n.notification_type,
    title: n.title,
    body: n.body,
    actionUrl: n.action_url,
    isRead: n.is_read,
    readAt: n.read_at,
    createdAt: n.created_at,
  }));

  return {
    notifications,
    unreadCount: notifications.filter((n) => !n.isRead).length,
  };
}

export async function getPersonalizedFeedForUser(
  followedCategories: readonly FollowedCategorySummary[]
): Promise<{
  items: ArticleItem[];
  isFollowingAny: boolean;
}> {
  const followedSlugs = new Set(followedCategories.map((c) => c.slug));
  const latestRes = await getPaginatedArticles({ page: 1, pageSize: 24 });

  if (followedSlugs.size === 0) {
    return { items: latestRes.items.slice(0, 6), isFollowingAny: false };
  }

  const matched = latestRes.items.filter((article) => followedSlugs.has(article.categorySlug));
  return {
    items: (matched.length > 0 ? matched : latestRes.items).slice(0, 8),
    isFollowingAny: true,
  };
}

export function listFollowableVerticals() {
  return INTELLIGENCE_VERTICALS.map((v) => ({
    code: v.code,
    slug: v.slug,
    name: v.name,
    shortLabel: v.shortLabel,
  }));
}

export async function getViewerEngagementState(options: {
  articleId?: string;
  researchReportId?: string;
  categorySlug?: string;
}): Promise<{
  signedIn: boolean;
  saved: boolean;
  followingCategory: boolean;
  followedCategorySlugs: string[];
}> {
  const session = await getAuthenticatedUserSession();
  if (session.status !== 'authenticated' || !session.user) {
    return {
      signedIn: false,
      saved: false,
      followingCategory: false,
      followedCategorySlugs: [],
    };
  }

  try {
    const supabase = await createSupabaseServerClient();
    let saved = false;

    if (options.articleId && isValidUuid(options.articleId)) {
      const { data } = await supabase
        .from('bookmarks')
        .select('id')
        .eq('user_id', session.user.id)
        .eq('article_id', options.articleId)
        .maybeSingle();
      saved = Boolean(data);
    } else if (options.researchReportId && isValidUuid(options.researchReportId)) {
      const { data } = await supabase
        .from('bookmarks')
        .select('id')
        .eq('user_id', session.user.id)
        .eq('research_report_id', options.researchReportId)
        .maybeSingle();
      saved = Boolean(data);
    }

    const { data: followRows } = await supabase
      .from('user_category_follows')
      .select('categories(slug)')
      .eq('user_id', session.user.id);

    const followedCategorySlugs: string[] = [];
    for (const row of followRows ?? []) {
      const joined = (row as unknown as {
        categories?: { slug?: string } | Array<{ slug?: string }> | null;
      }).categories;
      const slug = Array.isArray(joined) ? joined[0]?.slug : joined?.slug;
      if (slug) followedCategorySlugs.push(slug);
    }

    return {
      signedIn: true,
      saved,
      followingCategory: Boolean(
        options.categorySlug && followedCategorySlugs.includes(options.categorySlug)
      ),
      followedCategorySlugs,
    };
  } catch {
    return {
      signedIn: true,
      saved: false,
      followingCategory: false,
      followedCategorySlugs: [],
    };
  }
}
