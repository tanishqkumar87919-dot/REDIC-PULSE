import { createSupabaseServerClient } from '@/lib/supabase/server';
import {
  canAccessAdminSection,
  type AdminSectionKey,
  type PlatformRoleSlug,
} from '@/lib/auth/rbac';
import type { PublishStatus } from '@/types/database';

interface RawActivityLogJoinRow {
  id: string;
  action: string;
  target_table: string;
  target_id: string | null;
  summary: string;
  created_at: string;
  users?: { email?: string } | Array<{ email?: string }> | null;
}

interface RawAdminArticleJoinRow {
  id: string;
  slug: string;
  title: string;
  subtitle: string | null;
  seo_title: string | null;
  seo_description: string | null;
  status: PublishStatus;
  scheduled_at: string | null;
  is_breaking: boolean;
  is_featured: boolean;
  updated_at: string;
  categories?: { slug?: string; short_label?: string } | null;
}

interface RawAdminUserJoinRow {
  id: string;
  email: string;
  full_name: string | null;
  is_active: boolean;
  updated_at: string;
  user_roles?: { slug?: string; name?: string } | Array<{ slug?: string; name?: string }> | null;
}

export interface AdminOverviewStats {
  publishedArticles: number;
  draftArticles: number;
  scheduledOrReviewArticles: number;
  totalUsers: number;
  newsletterSubscribers: number;
  categoryDistribution: Array<{
    slug: string;
    label: string;
    count: number;
  }>;
  moduleBreakdown: Array<{
    module: string;
    count: number;
  }>;
  recentActivities: Array<{
    id: string;
    action: string;
    targetTable: string;
    targetId: string | null;
    summary: string;
    actorEmail: string;
    createdAt: string;
  }>;
}

export interface AdminTableRow {
  id: string;
  title: string;
  subtitle: string;
  slugOrKey: string;
  status: string;
  categoryOrScope: string;
  updatedAt: string;
  rawMeta?: Record<string, unknown>;
}

export async function getAdminOverviewStats(): Promise<AdminOverviewStats> {
  const supabase = await createSupabaseServerClient();

  const [
    publishedRes,
    draftRes,
    reviewRes,
    usersRes,
    subscribersRes,
    categoriesRes,
    articlesAllRes,
    marketsCountRes,
    ipoCountRes,
    schemesCountRes,
    launchesCountRes,
    devCountRes,
    researchCountRes,
    reportsCountRes,
    logsRes,
  ] = await Promise.all([
    supabase
      .from('articles')
      .select('id', { count: 'exact', head: true })
      .eq('status', 'published'),
    supabase
      .from('articles')
      .select('id', { count: 'exact', head: true })
      .eq('status', 'draft'),
    supabase
      .from('articles')
      .select('id', { count: 'exact', head: true })
      .in('status', ['in_review', 'scheduled']),
    supabase.from('users').select('id', { count: 'exact', head: true }),
    supabase.from('newsletter_subscribers').select('id', { count: 'exact', head: true }),
    supabase
      .from('categories')
      .select('id, slug, short_label')
      .order('sort_order', { ascending: true }),
    supabase.from('articles').select('category_id, status'),
    supabase.from('market_updates').select('id', { count: 'exact', head: true }),
    supabase.from('ipo_information').select('id', { count: 'exact', head: true }),
    supabase.from('government_schemes').select('id', { count: 'exact', head: true }),
    supabase.from('upcoming_launches').select('id', { count: 'exact', head: true }),
    supabase.from('developer_projects').select('id', { count: 'exact', head: true }),
    supabase.from('industry_research').select('id', { count: 'exact', head: true }),
    supabase.from('research_reports').select('id', { count: 'exact', head: true }),
    supabase
      .from('admin_activity_logs')
      .select('id, action, target_table, target_id, summary, created_at, users(email)')
      .order('created_at', { ascending: false })
      .limit(8),
  ]);

  const countByCat = new Map<string, number>();
  for (const row of articlesAllRes.data ?? []) {
    countByCat.set(row.category_id, (countByCat.get(row.category_id) ?? 0) + 1);
  }

  const categoryDistribution = (categoriesRes.data ?? []).map((cat) => ({
    slug: cat.slug,
    label: cat.short_label,
    count: countByCat.get(cat.id) ?? 0,
  }));

  const moduleBreakdown = [
    { module: 'Articles', count: (articlesAllRes.data ?? []).length },
    { module: 'Markets & IPOs', count: (marketsCountRes.count ?? 0) + (ipoCountRes.count ?? 0) },
    { module: 'Gov Schemes', count: schemesCountRes.count ?? 0 },
    { module: 'Launches', count: launchesCountRes.count ?? 0 },
    { module: 'Dev Projects', count: devCountRes.count ?? 0 },
    { module: 'Research', count: (researchCountRes.count ?? 0) + (reportsCountRes.count ?? 0) },
  ];

  const recentActivities = ((logsRes.data ?? []) as unknown as RawActivityLogJoinRow[]).map(
    (log) => {
      const joined = log.users;
      const actorEmail = Array.isArray(joined) ? joined[0]?.email : joined?.email;
      return {
        id: log.id,
        action: log.action,
        targetTable: log.target_table,
        targetId: log.target_id,
        summary: log.summary,
        actorEmail: actorEmail ?? 'System',
        createdAt: log.created_at,
      };
    }
  );

  return {
    publishedArticles: publishedRes.count ?? 0,
    draftArticles: draftRes.count ?? 0,
    scheduledOrReviewArticles: reviewRes.count ?? 0,
    totalUsers: usersRes.count ?? 0,
    newsletterSubscribers: subscribersRes.count ?? 0,
    categoryDistribution,
    moduleBreakdown,
    recentActivities,
  };
}

const SECTION_CATEGORY_SLUG: Partial<Record<AdminSectionKey, string>> = {
  business: 'business-startups',
  technology: 'technology-ai',
};

export async function getAdminSectionRows(
  section: AdminSectionKey,
  filters: { q?: string; status?: string } = {}
): Promise<AdminTableRow[]> {
  const supabase = await createSupabaseServerClient();
  const q = filters.q?.trim().toLowerCase() ?? '';
  const statusFilter = filters.status && filters.status !== 'all' ? filters.status : undefined;

  const filterRows = (rows: AdminTableRow[]): AdminTableRow[] =>
    rows.filter((row) => {
      if (statusFilter && row.status !== statusFilter) return false;
      if (q) {
        return `${row.title} ${row.subtitle} ${row.slugOrKey} ${row.categoryOrScope}`
          .toLowerCase()
          .includes(q);
      }
      return true;
    });

  if (section === 'news' || section === 'business' || section === 'technology' || section === 'seo') {
    let query = supabase
      .from('articles')
      .select(
        'id, slug, title, subtitle, seo_title, seo_description, status, scheduled_at, is_breaking, is_featured, updated_at, categories(slug, short_label)'
      )
      .order('updated_at', { ascending: false })
      .limit(100);

    if (statusFilter) {
      query = query.eq('status', statusFilter as PublishStatus);
    }

    const categorySlug = SECTION_CATEGORY_SLUG[section];
    if (categorySlug) {
      const { data: cat } = await supabase
        .from('categories')
        .select('id')
        .eq('slug', categorySlug)
        .maybeSingle();
      if (cat?.id) {
        query = query.eq('category_id', cat.id);
      }
    }

    const { data } = await query;
    const mapped: AdminTableRow[] = ((data ?? []) as unknown as RawAdminArticleJoinRow[]).map(
      (row) => {
        const cat = row.categories;
        return {
          id: row.id,
          title: section === 'seo' ? row.seo_title || row.title : row.title,
          subtitle:
            section === 'seo'
              ? row.seo_description || 'No custom SEO description set'
              : row.subtitle || 'Editorial article',
          slugOrKey: row.slug,
          status: row.status,
          categoryOrScope: cat?.short_label ?? 'Article',
          updatedAt: row.updated_at,
          rawMeta: {
            seoTitle: row.seo_title ?? '',
            seoDescription: row.seo_description ?? '',
            scheduledAt: row.scheduled_at ?? null,
            categorySlug: cat?.slug ?? '',
            isBreaking: row.is_breaking,
            isFeatured: row.is_featured,
          },
        };
      }
    );
    return filterRows(mapped);
  }

  if (section === 'markets') {
    const [mktRes, ipoRes] = await Promise.all([
      supabase.from('market_updates').select('*').order('recorded_at', { ascending: false }).limit(50),
      supabase.from('ipo_information').select('*').order('updated_at', { ascending: false }).limit(50),
    ]);

    const rows: AdminTableRow[] = [
      ...(mktRes.data ?? []).map((m) => ({
        id: m.id,
        title: `${m.symbol} · ${m.name}`,
        subtitle: `${m.exchange} · ${m.current_value} (${m.change_percent}%)`,
        slugOrKey: m.symbol,
        status: m.status,
        categoryOrScope: 'Market Snapshot',
        updatedAt: m.updated_at,
      })),
      ...(ipoRes.data ?? []).map((ipo) => ({
        id: ipo.id,
        title: ipo.company_name,
        subtitle: `${ipo.sector} · ${ipo.ipo_status}`,
        slugOrKey: ipo.slug,
        status: ipo.status,
        categoryOrScope: 'IPO Filing',
        updatedAt: ipo.updated_at,
      })),
    ];
    return filterRows(rows);
  }

  if (section === 'government') {
    const { data } = await supabase
      .from('government_schemes')
      .select('*')
      .order('updated_at', { ascending: false })
      .limit(100);
    return filterRows(
      (data ?? []).map((s) => ({
        id: s.id,
        title: s.title,
        subtitle: `${s.ministry} · ${s.sector_focus}`,
        slugOrKey: s.slug,
        status: s.status,
        categoryOrScope: s.jurisdiction,
        updatedAt: s.updated_at,
      }))
    );
  }

  if (section === 'upcoming') {
    const { data } = await supabase
      .from('upcoming_launches')
      .select('*')
      .order('updated_at', { ascending: false })
      .limit(100);
    return filterRows(
      (data ?? []).map((l) => ({
        id: l.id,
        title: l.title,
        subtitle: `${l.organization} · ${l.expected_window ?? l.expected_date ?? 'TBD'}`,
        slugOrKey: l.slug,
        status: l.status,
        categoryOrScope: l.launch_type,
        updatedAt: l.updated_at,
      }))
    );
  }

  if (section === 'developers') {
    const { data } = await supabase
      .from('developer_projects')
      .select('*')
      .order('updated_at', { ascending: false })
      .limit(100);
    return filterRows(
      (data ?? []).map((p) => ({
        id: p.id,
        title: p.name,
        subtitle: `${p.maintainer} · ${p.primary_language} (${p.license})`,
        slugOrKey: p.slug,
        status: p.status,
        categoryOrScope: p.ecosystem_tag,
        updatedAt: p.updated_at,
      }))
    );
  }

  if (section === 'future') {
    const { data } = await supabase
      .from('industry_research')
      .select('*')
      .order('updated_at', { ascending: false })
      .limit(100);
    return filterRows(
      (data ?? []).map((r) => ({
        id: r.id,
        title: r.title,
        subtitle: `${r.sector} · ${r.horizon_years}Y Horizon`,
        slugOrKey: r.slug,
        status: r.status,
        categoryOrScope: 'Industry Study',
        updatedAt: r.updated_at,
      }))
    );
  }

  if (section === 'research') {
    const { data } = await supabase
      .from('research_reports')
      .select('*')
      .order('updated_at', { ascending: false })
      .limit(100);
    return filterRows(
      (data ?? []).map((r) => ({
        id: r.id,
        title: r.title,
        subtitle: `${r.page_count ?? 0} pages · ${r.download_count} downloads`,
        slugOrKey: r.slug,
        status: r.status,
        categoryOrScope: r.is_subscriber_only ? 'Subscriber Only' : 'Open Access',
        updatedAt: r.updated_at,
      }))
    );
  }

  if (section === 'media') {
    const { data } = await supabase
      .from('media_library')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(100);
    return filterRows(
      (data ?? []).map((m) => ({
        id: m.id,
        title: m.storage_path,
        subtitle: `${m.mime_type} · ${Math.round(m.byte_size / 1024)} KB`,
        slugOrKey: m.bucket_id,
        status: m.is_public ? 'public' : 'private',
        categoryOrScope: m.bucket_id,
        updatedAt: m.updated_at,
      }))
    );
  }

  if (section === 'newsletter') {
    const { data } = await supabase
      .from('newsletter_subscribers')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(100);
    return filterRows(
      (data ?? []).map((s) => ({
        id: s.id,
        title: s.email,
        subtitle: `${s.full_name} · ${s.cadence}`,
        slugOrKey: s.id.slice(0, 8),
        status: s.status,
        categoryOrScope: s.cadence,
        updatedAt: s.updated_at,
      }))
    );
  }

  if (section === 'users') {
    const { data } = await supabase
      .from('users')
      .select('id, email, full_name, is_active, updated_at, user_roles(slug, name)')
      .order('created_at', { ascending: false })
      .limit(100);
    return filterRows(
      ((data ?? []) as unknown as RawAdminUserJoinRow[]).map((u) => {
        const r = u.user_roles;
        const roleSlug = (Array.isArray(r) ? r[0]?.slug : r?.slug) ?? 'reader';
        return {
          id: u.id,
          title: u.full_name || u.email,
          subtitle: u.email,
          slugOrKey: roleSlug,
          status: u.is_active ? 'active' : 'suspended',
          categoryOrScope: roleSlug.toUpperCase(),
          updatedAt: u.updated_at,
        };
      })
    );
  }

  if (section === 'settings') {
    const { data } = await supabase
      .from('website_settings')
      .select('*')
      .order('key', { ascending: true });
    return filterRows(
      (data ?? []).map((s) => ({
        id: s.key,
        title: s.key,
        subtitle: s.description || JSON.stringify(s.value),
        slugOrKey: JSON.stringify(s.value),
        status: s.is_public ? 'public' : 'internal',
        categoryOrScope: 'Setting',
        updatedAt: s.updated_at,
      }))
    );
  }

  if (section === 'logs') {
    const { data } = await supabase
      .from('admin_activity_logs')
      .select('id, action, target_table, target_id, summary, created_at, users(email)')
      .order('created_at', { ascending: false })
      .limit(100);
    return filterRows(
      ((data ?? []) as unknown as RawActivityLogJoinRow[]).map((l) => {
        const u = l.users;
        const actorEmail = (Array.isArray(u) ? u[0]?.email : u?.email) ?? 'System';
        return {
          id: l.id,
          title: `${l.action} · ${l.target_table}`,
          subtitle: `${l.summary} (${actorEmail})`,
          slugOrKey: l.target_id ?? '—',
          status: 'logged',
          categoryOrScope: l.target_table,
          updatedAt: l.created_at,
        };
      })
    );
  }

  return [];
}

export interface ApprovalQueueEntry {
  id: string;
  section: AdminSectionKey;
  moduleLabel: string;
  title: string;
  status: 'in_review' | 'scheduled';
  scheduledAt: string | null;
  updatedAt: string;
  href: string;
}

export async function getAdminApprovalQueue(
  actorRole: PlatformRoleSlug
): Promise<ApprovalQueueEntry[]> {
  const supabase = await createSupabaseServerClient();
  const queue: ApprovalQueueEntry[] = [];

  const [articlesRes, govRes, launchRes, devRes, studyRes, repRes] = await Promise.all([
    canAccessAdminSection(actorRole, 'news')
      ? supabase
          .from('articles')
          .select('id, title, status, scheduled_at, updated_at')
          .in('status', ['in_review', 'scheduled'])
          .order('updated_at', { ascending: false })
          .limit(12)
      : Promise.resolve({ data: [] }),
    canAccessAdminSection(actorRole, 'government')
      ? supabase
          .from('government_schemes')
          .select('id, title, status, scheduled_at, updated_at')
          .in('status', ['in_review', 'scheduled'])
          .order('updated_at', { ascending: false })
          .limit(8)
      : Promise.resolve({ data: [] }),
    canAccessAdminSection(actorRole, 'upcoming')
      ? supabase
          .from('upcoming_launches')
          .select('id, title, status, scheduled_at, updated_at')
          .in('status', ['in_review', 'scheduled'])
          .order('updated_at', { ascending: false })
          .limit(8)
      : Promise.resolve({ data: [] }),
    canAccessAdminSection(actorRole, 'developers')
      ? supabase
          .from('developer_projects')
          .select('id, name, status, scheduled_at, updated_at')
          .in('status', ['in_review', 'scheduled'])
          .order('updated_at', { ascending: false })
          .limit(8)
      : Promise.resolve({ data: [] }),
    canAccessAdminSection(actorRole, 'future')
      ? supabase
          .from('industry_research')
          .select('id, title, status, scheduled_at, updated_at')
          .in('status', ['in_review', 'scheduled'])
          .order('updated_at', { ascending: false })
          .limit(8)
      : Promise.resolve({ data: [] }),
    canAccessAdminSection(actorRole, 'research')
      ? supabase
          .from('research_reports')
          .select('id, title, status, scheduled_at, updated_at')
          .in('status', ['in_review', 'scheduled'])
          .order('updated_at', { ascending: false })
          .limit(8)
      : Promise.resolve({ data: [] }),
  ]);

  for (const r of (articlesRes.data ?? []) as Array<{
    id: string;
    title: string;
    status: 'in_review' | 'scheduled';
    scheduled_at: string | null;
    updated_at: string;
  }>) {
    queue.push({
      id: r.id,
      section: 'news',
      moduleLabel: 'Article',
      title: r.title,
      status: r.status,
      scheduledAt: r.scheduled_at,
      updatedAt: r.updated_at,
      href: `/admin/articles/${r.id}`,
    });
  }

  for (const r of (govRes.data ?? []) as Array<{
    id: string;
    title: string;
    status: 'in_review' | 'scheduled';
    scheduled_at: string | null;
    updated_at: string;
  }>) {
    queue.push({
      id: r.id,
      section: 'government',
      moduleLabel: 'Government',
      title: r.title,
      status: r.status,
      scheduledAt: r.scheduled_at,
      updatedAt: r.updated_at,
      href: '/admin/government',
    });
  }

  for (const r of (launchRes.data ?? []) as Array<{
    id: string;
    title: string;
    status: 'in_review' | 'scheduled';
    scheduled_at: string | null;
    updated_at: string;
  }>) {
    queue.push({
      id: r.id,
      section: 'upcoming',
      moduleLabel: 'Launch',
      title: r.title,
      status: r.status,
      scheduledAt: r.scheduled_at,
      updatedAt: r.updated_at,
      href: '/admin/upcoming',
    });
  }

  for (const r of (devRes.data ?? []) as Array<{
    id: string;
    name: string;
    status: 'in_review' | 'scheduled';
    scheduled_at: string | null;
    updated_at: string;
  }>) {
    queue.push({
      id: r.id,
      section: 'developers',
      moduleLabel: 'Developer Hub',
      title: r.name,
      status: r.status,
      scheduledAt: r.scheduled_at,
      updatedAt: r.updated_at,
      href: '/admin/developers',
    });
  }

  for (const r of (studyRes.data ?? []) as Array<{
    id: string;
    title: string;
    status: 'in_review' | 'scheduled';
    scheduled_at: string | null;
    updated_at: string;
  }>) {
    queue.push({
      id: r.id,
      section: 'future',
      moduleLabel: 'Future Study',
      title: r.title,
      status: r.status,
      scheduledAt: r.scheduled_at,
      updatedAt: r.updated_at,
      href: '/admin/future',
    });
  }

  for (const r of (repRes.data ?? []) as Array<{
    id: string;
    title: string;
    status: 'in_review' | 'scheduled';
    scheduled_at: string | null;
    updated_at: string;
  }>) {
    queue.push({
      id: r.id,
      section: 'research',
      moduleLabel: 'Research Report',
      title: r.title,
      status: r.status,
      scheduledAt: r.scheduled_at,
      updatedAt: r.updated_at,
      href: '/admin/research',
    });
  }

  return queue.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 20);
}
