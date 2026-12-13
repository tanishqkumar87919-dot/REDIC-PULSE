export type PlatformRoleSlug = 'reader' | 'analyst' | 'editor' | 'admin';

export type AdminSectionKey =
  | 'overview'
  | 'news'
  | 'business'
  | 'markets'
  | 'technology'
  | 'government'
  | 'upcoming'
  | 'developers'
  | 'future'
  | 'research'
  | 'media'
  | 'newsletter'
  | 'users'
  | 'seo'
  | 'settings'
  | 'logs';

export interface AdminNavItem {
  key: AdminSectionKey;
  code: string;
  label: string;
  href: string;
  group: 'Overview' | 'Editorial Desks' | 'Assets & Audience' | 'Governance';
  allowedRoles: readonly PlatformRoleSlug[];
  description: string;
}

const EDITORIAL_ROLES: readonly PlatformRoleSlug[] = ['analyst', 'editor', 'admin'];
const EDITOR_PLUS: readonly PlatformRoleSlug[] = ['editor', 'admin'];
const ADMIN_ONLY: readonly PlatformRoleSlug[] = ['admin'];

export const ADMIN_NAV_ITEMS: readonly AdminNavItem[] = [
  {
    key: 'overview',
    code: '01',
    label: 'Dashboard Overview',
    href: '/admin',
    group: 'Overview',
    allowedRoles: EDITORIAL_ROLES,
    description: 'Publishing telemetry, user totals, subscriber counts, and recent audit activity.',
  },
  {
    key: 'news',
    code: '02',
    label: 'News Management',
    href: '/admin/news',
    group: 'Editorial Desks',
    allowedRoles: EDITORIAL_ROLES,
    description: 'Create, review, publish, and archive breaking news and editorial articles.',
  },
  {
    key: 'business',
    code: '03',
    label: 'Business Management',
    href: '/admin/business',
    group: 'Editorial Desks',
    allowedRoles: EDITORIAL_ROLES,
    description: 'Manage startup funding, corporate filings, and business desk dispatches.',
  },
  {
    key: 'markets',
    code: '04',
    label: 'Market Management',
    href: '/admin/markets',
    group: 'Editorial Desks',
    allowedRoles: EDITORIAL_ROLES,
    description: 'Maintain market telemetry snapshots and primary-market IPO schedules.',
  },
  {
    key: 'technology',
    code: '05',
    label: 'Technology Management',
    href: '/admin/technology',
    group: 'Editorial Desks',
    allowedRoles: EDITORIAL_ROLES,
    description: 'Manage IndiaAI, compute clusters, semiconductor, and enterprise tech coverage.',
  },
  {
    key: 'government',
    code: '06',
    label: 'Government Updates',
    href: '/admin/government',
    group: 'Editorial Desks',
    allowedRoles: EDITORIAL_ROLES,
    description: 'Manage Union and State scheme entries, outlays, and regulatory notices.',
  },
  {
    key: 'upcoming',
    code: '07',
    label: 'Upcoming Launches',
    href: '/admin/upcoming',
    group: 'Editorial Desks',
    allowedRoles: EDITORIAL_ROLES,
    description: 'Track upcoming infrastructure corridors, commercial assets, and flagship rollouts.',
  },
  {
    key: 'developers',
    code: '08',
    label: 'Developer Hub',
    href: '/admin/developers',
    group: 'Editorial Desks',
    allowedRoles: EDITORIAL_ROLES,
    description: 'Curate Indian open-source repositories, DPI protocols, and developer tools.',
  },
  {
    key: 'future',
    code: '09',
    label: 'Future Markets',
    href: '/admin/future',
    group: 'Editorial Desks',
    allowedRoles: EDITORIAL_ROLES,
    description: 'Manage long-horizon sector theses, projected CAGRs, and industry research.',
  },
  {
    key: 'research',
    code: '10',
    label: 'Research Management',
    href: '/admin/research',
    group: 'Editorial Desks',
    allowedRoles: EDITORIAL_ROLES,
    description: 'Publish institutional whitepapers and subscriber-gated PDF research reports.',
  },
  {
    key: 'media',
    code: '11',
    label: 'Media Library',
    href: '/admin/media',
    group: 'Assets & Audience',
    allowedRoles: EDITORIAL_ROLES,
    description: 'Manage uploaded image assets, report PDFs, and Storage bucket metadata.',
  },
  {
    key: 'newsletter',
    code: '12',
    label: 'Newsletter Management',
    href: '/admin/newsletter',
    group: 'Assets & Audience',
    allowedRoles: EDITOR_PLUS,
    description: 'Review subscriber cohorts, dispatch cadences, and verification statuses.',
  },
  {
    key: 'users',
    code: '13',
    label: 'User Management',
    href: '/admin/users',
    group: 'Governance',
    allowedRoles: ADMIN_ONLY,
    description: 'Inspect registered platform accounts, assign RBAC roles, and toggle active status.',
  },
  {
    key: 'seo',
    code: '14',
    label: 'SEO Management',
    href: '/admin/seo',
    group: 'Governance',
    allowedRoles: EDITOR_PLUS,
    description: 'Audit and edit article SEO titles, meta descriptions, and canonical slugs.',
  },
  {
    key: 'settings',
    code: '15',
    label: 'Website Settings',
    href: '/admin/settings',
    group: 'Governance',
    allowedRoles: ADMIN_ONLY,
    description: 'Manage global JSONB configuration keys in public.website_settings.',
  },
  {
    key: 'logs',
    code: '16',
    label: 'Admin Activity Logs',
    href: '/admin/logs',
    group: 'Governance',
    allowedRoles: ADMIN_ONLY,
    description: 'Inspect the immutable audit trail recorded in public.admin_activity_logs.',
  },
] as const;

export function isStaffRole(role: string | null | undefined): role is 'analyst' | 'editor' | 'admin' {
  return role === 'analyst' || role === 'editor' || role === 'admin';
}

export function canAccessAdminSection(
  role: PlatformRoleSlug | null | undefined,
  section: AdminSectionKey
): boolean {
  if (!role || !isStaffRole(role)) return false;
  const item = ADMIN_NAV_ITEMS.find((entry) => entry.key === section);
  return item ? item.allowedRoles.includes(role) : false;
}

export function canPublishContent(role: PlatformRoleSlug | null | undefined): boolean {
  return role === 'editor' || role === 'admin';
}

export function getAdminSectionConfig(section: AdminSectionKey): AdminNavItem {
  return ADMIN_NAV_ITEMS.find((item) => item.key === section) ?? ADMIN_NAV_ITEMS[0]!;
}
