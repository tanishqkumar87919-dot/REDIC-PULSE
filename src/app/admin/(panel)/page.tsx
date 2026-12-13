import Link from 'next/link';
import { AdminCharts } from '@/components/admin/AdminCharts';
import { AdminGlobalSearchPanel } from '@/components/admin/AdminGlobalSearchPanel';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { requireAdminSession } from '@/lib/auth/admin-guard';
import { ADMIN_NAV_ITEMS, canAccessAdminSection } from '@/lib/auth/rbac';
import {
  getAdminApprovalQueue,
  getAdminOverviewStats,
} from '@/lib/data/admin-queries';

export const dynamic = 'force-dynamic';

export default async function AdminOverviewPage({
  searchParams,
}: {
  searchParams: Promise<{ denied?: string }>;
}) {
  const actor = await requireAdminSession('overview');
  const sp = await searchParams;
  const [stats, approvalQueue] = await Promise.all([
    getAdminOverviewStats(),
    getAdminApprovalQueue(actor.role),
  ]);

  const kpis = [
    { label: 'Total Published Articles', value: stats.publishedArticles, badge: 'LIVE' as const },
    { label: 'Total Drafts', value: stats.draftArticles, badge: 'DRAFT' as const },
    {
      label: 'Scheduled / In Review',
      value: stats.scheduledOrReviewArticles,
      badge: 'QUEUE' as const,
    },
    { label: 'Total Registered Users', value: stats.totalUsers, badge: 'RBAC' as const },
    {
      label: 'Newsletter Subscribers',
      value: stats.newsletterSubscribers,
      badge: 'AUDIENCE' as const,
    },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b-2 border-[var(--rp-border-box)] pb-5">
        <div className="space-y-1">
          <Badge variant="neutral">01 · DASHBOARD OVERVIEW</Badge>
          <h1 className="font-display text-2xl font-bold tracking-[-0.02em] text-[var(--rp-text-primary)] sm:text-3xl">
            REDIC PULSE Editorial &amp; Platform Command
          </h1>
          <p className="text-sm text-[var(--rp-text-secondary)]">
            Live database metrics, content performance across verticals, and governance activity.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <Badge variant="electric">Role: {actor.role.toUpperCase()}</Badge>
          <Button href="/admin/articles/new" variant="primary" size="sm">
            + New Article
          </Button>
        </div>
      </div>

      {sp.denied === '1' ? (
        <div
          role="alert"
          className="rounded-[2px] border border-[var(--rp-negative)]/40 bg-[var(--rp-negative-soft)] px-4 py-2.5 font-mono text-xs text-[var(--rp-negative)]"
        >
          Your current RBAC role ({actor.role}) does not have permission for that governance section.
        </div>
      ) : null}

      {/* Top KPI Strip */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {kpis.map((kpi) => (
          <Card key={kpi.label} className="border-t-[5px] border-t-[#111111] dark:border-t-[#F5C518]">
            <CardHeader className="flex items-center justify-between gap-2 py-2.5">
              <span className="font-mono text-[10px] tracking-[0.12em] text-[var(--rp-text-muted)] uppercase">
                {kpi.badge}
              </span>
            </CardHeader>
            <CardBody className="space-y-1 py-4">
              <p className="font-mono text-3xl font-semibold text-[var(--rp-text-primary)] tabular-nums">
                {kpi.value}
              </p>
              <p className="font-display text-xs font-medium text-[var(--rp-text-secondary)]">
                {kpi.label}
              </p>
            </CardBody>
          </Card>
        ))}
      </div>

      {/* Global Cross-Module Search */}
      <AdminGlobalSearchPanel />

      {/* Content Approval & Scheduled Publishing Queue */}
      <Card>
        <CardHeader className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono text-xs text-[var(--rp-text-muted)] uppercase">
            Content Approval &amp; Scheduled Queue ({approvalQueue.length})
          </span>
          <Badge variant={approvalQueue.length > 0 ? 'warning' : 'positive'}>
            {approvalQueue.length > 0 ? 'ACTION PENDING' : 'QUEUE CLEAR'}
          </Badge>
        </CardHeader>
        <CardBody className="divide-y divide-[var(--rp-border-subtle)] p-0">
          {approvalQueue.length === 0 ? (
            <p className="px-4 py-6 text-xs text-[var(--rp-text-muted)]">
              No pending review or scheduled items across authorized modules.
            </p>
          ) : (
            approvalQueue.map((item) => (
              <Link
                key={`${item.section}-${item.id}`}
                href={item.href}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs transition-colors hover:bg-[var(--rp-bg-canvas)]/60"
              >
                <div className="min-w-0">
                  <p className="truncate font-medium text-[var(--rp-text-primary)]">
                    {item.title}
                  </p>
                  <p className="font-mono text-[11px] text-[var(--rp-text-muted)]">
                    {item.moduleLabel}
                    {item.scheduledAt ? ` · Scheduled ${item.scheduledAt.slice(0, 16).replace('T', ' ')}` : ''}
                  </p>
                </div>
                <Badge variant="electric">{item.status}</Badge>
              </Link>
            ))
          )}
        </CardBody>
      </Card>

      {/* Charts */}
      <AdminCharts stats={stats} />

      {/* Recent Admin Activities */}
      <Card>
        <CardHeader className="flex items-center justify-between gap-2">
          <span className="font-mono text-xs text-[var(--rp-text-muted)] uppercase">
            Recent Admin Activities (`public.admin_activity_logs`)
          </span>
          {canAccessAdminSection(actor.role, 'logs') ? (
            <Link
              href="/admin/logs"
              className="font-mono text-xs text-[var(--rp-accent-ink)] hover:underline"
            >
              Full Audit Trail →
            </Link>
          ) : null}
        </CardHeader>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--rp-border-subtle)] font-mono text-[11px] text-[var(--rp-text-muted)] uppercase">
                <th className="px-4 py-3">Action</th>
                <th className="px-4 py-3">Table</th>
                <th className="px-4 py-3">Summary</th>
                <th className="px-4 py-3">Actor</th>
                <th className="px-4 py-3">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--rp-border-subtle)]">
              {stats.recentActivities.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-xs text-[var(--rp-text-muted)]">
                    No admin activity events recorded yet.
                  </td>
                </tr>
              ) : (
                stats.recentActivities.map((act) => (
                  <tr key={act.id}>
                    <td className="px-4 py-3 font-mono text-xs text-[var(--rp-accent-ink)]">
                      {act.action}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-[var(--rp-text-secondary)]">
                      {act.targetTable}
                    </td>
                    <td className="px-4 py-3 text-xs text-[var(--rp-text-primary)]">
                      {act.summary}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-[var(--rp-text-muted)]">
                      {act.actorEmail}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-[var(--rp-text-muted)]">
                      {act.createdAt.slice(0, 19).replace('T', ' ')}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Accessible Modules Directory */}
      <div className="space-y-3">
        <h2 className="font-mono text-xs tracking-wider text-[var(--rp-text-muted)] uppercase">
          Authorized Management Sections ({actor.role.toUpperCase()})
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {ADMIN_NAV_ITEMS.filter(
            (item) => item.key !== 'overview' && canAccessAdminSection(actor.role, item.key)
          ).map((item) => (
            <Link
              key={item.key}
              href={item.href}
              className="rounded-lg border border-[var(--rp-border-subtle)] bg-[var(--rp-bg-surface)] p-4 transition-colors hover:border-[var(--rp-accent)]"
            >
              <span className="font-mono text-[11px] text-[var(--rp-accent-ink)]">
                SECTION {item.code}
              </span>
              <p className="mt-1 font-medium text-[var(--rp-text-primary)]">{item.label}</p>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
