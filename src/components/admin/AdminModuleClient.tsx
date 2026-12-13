'use client';

import { useMemo, useState, type FormEvent } from 'react';
import { BulkActionBar } from '@/components/admin/BulkActionBar';
import { ConfirmDialog } from '@/components/admin/ConfirmDialog';
import type { BulkSectionKey } from '@/lib/admin/bulk';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import { apiRequest } from '@/lib/api/client';
import {
  CANONICAL_PLATFORM_ROLES,
  ROLE_DISPLAY_LABELS,
  canAssignRole,
  canPublishContent,
  isAdminRole,
  parseRawPlatformRole,
  type AdminSectionKey,
  type PlatformRoleSlug,
} from '@/lib/auth/rbac';
import type { AdminTableRow } from '@/lib/data/admin-queries';

const STATUS_BADGE: Record<string, 'positive' | 'warning' | 'neutral' | 'negative' | 'electric'> = {
  published: 'positive',
  active: 'positive',
  public: 'positive',
  logged: 'electric',
  in_review: 'electric',
  scheduled: 'electric',
  draft: 'warning',
  pending: 'warning',
  private: 'neutral',
  internal: 'neutral',
  archived: 'neutral',
  suspended: 'negative',
};

const ARTICLE_SECTIONS = new Set<AdminSectionKey>(['news', 'business', 'technology', 'seo']);
const CREATABLE_SECTIONS = new Set<AdminSectionKey>(['settings']);
const PUBLISH_SECTIONS = new Set<AdminSectionKey>([
  'news',
  'business',
  'technology',
  'government',
  'upcoming',
  'developers',
  'future',
  'research',
]);

export function AdminModuleClient({
  section,
  title,
  description,
  initialRows,
  actorRole,
}: {
  section: AdminSectionKey;
  title: string;
  description: string;
  initialRows: AdminTableRow[];
  actorRole: PlatformRoleSlug;
}) {
  const [rows, setRows] = useState<AdminTableRow[]>(initialRows);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [refreshing, setRefreshing] = useState(false);
  const [actionFeedback, setActionFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  // Create form modal state
  const [createOpen, setCreateOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newSlug, setNewSlug] = useState('');
  const [newSummary, setNewSummary] = useState('');
  const [newSettingKey, setNewSettingKey] = useState('');
  const [newSettingValue, setNewSettingValue] = useState('');

  // Confirmation modal state
  const [confirmState, setConfirmState] = useState<{
    open: boolean;
    title: string;
    description: string;
    confirmLabel: string;
    destructive: boolean;
    action: () => Promise<void>;
  } | null>(null);
  const [confirmLoading, setConfirmLoading] = useState(false);

  const canPublish = canPublishContent(actorRole);
  const canCreate = CREATABLE_SECTIONS.has(section);
  const isArticleSection = ARTICLE_SECTIONS.has(section);
  const [promotingDue, setPromotingDue] = useState(false);

  const newArticleHref =
    section === 'business'
      ? '/admin/articles/new?category=business-startups'
      : section === 'technology'
        ? '/admin/articles/new?category=technology-ai'
        : '/admin/articles/new';

  const handlePublishDue = async () => {
    setPromotingDue(true);
    setActionFeedback(null);
    try {
      const res = await apiRequest<{ promotedCount: number; promotedSlugs: string[] }>(
        '/api/admin/cms/publish-due',
        { method: 'POST' }
      );
      setActionFeedback({
        type: 'success',
        text:
          res.promotedCount > 0
            ? `Promoted ${res.promotedCount} scheduled article(s) to Published.`
            : 'No due scheduled articles pending at this timestamp.',
      });
      await reloadRows();
    } catch (error) {
      setActionFeedback({
        type: 'error',
        text: error instanceof Error ? error.message : 'Unable to check due scheduled articles.',
      });
    } finally {
      setPromotingDue(false);
    }
  };

  const visibleRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((row) => {
      if (statusFilter !== 'all' && row.status !== statusFilter) return false;
      if (q) {
        return `${row.title} ${row.subtitle} ${row.slugOrKey} ${row.categoryOrScope}`
          .toLowerCase()
          .includes(q);
      }
      return true;
    });
  }, [rows, search, statusFilter]);

  const reloadRows = async () => {
    setRefreshing(true);
    try {
      const res = await apiRequest<{ rows: AdminTableRow[] }>(
        `/api/admin/records?section=${encodeURIComponent(section)}`
      );
      setRows(res.rows);
    } catch (error) {
      setActionFeedback({
        type: 'error',
        text: error instanceof Error ? error.message : 'Unable to refresh rows.',
      });
    } finally {
      setRefreshing(false);
    }
  };

  const handleCreateSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setCreating(true);
    setActionFeedback(null);

    try {
      if (section === 'settings') {
        let parsedValue: unknown = newSettingValue;
        try {
          parsedValue = JSON.parse(newSettingValue);
        } catch {
          parsedValue = newSettingValue;
        }
        await apiRequest('/api/admin/records', {
          method: 'POST',
          body: {
            section,
            key: newSettingKey,
            value: parsedValue,
            description: newSummary,
            isPublic: false,
          },
        });
      } else {
        await apiRequest('/api/admin/records', {
          method: 'POST',
          body: {
            section,
            title: newTitle,
            slug: newSlug,
            summary: newSummary,
            status: 'draft',
          },
        });
      }

      setCreateOpen(false);
      setNewTitle('');
      setNewSlug('');
      setNewSummary('');
      setNewSettingKey('');
      setNewSettingValue('');
      setActionFeedback({ type: 'success', text: 'Record created and logged to audit trail.' });
      await reloadRows();
    } catch (error) {
      setActionFeedback({
        type: 'error',
        text: error instanceof Error ? error.message : 'Failed to create record.',
      });
    } finally {
      setCreating(false);
    }
  };

  const requestStatusChange = (row: AdminTableRow, nextStatus: string) => {
    setConfirmState({
      open: true,
      title: `Set status to "${nextStatus}"?`,
      description: `Update "${row.title}" status from "${row.status}" to "${nextStatus}". This mutation will be recorded in admin_activity_logs.`,
      confirmLabel: `Set ${nextStatus}`,
      destructive: nextStatus === 'archived',
      action: async () => {
        await apiRequest('/api/admin/records', {
          method: 'PATCH',
          body: { section, id: row.id, status: nextStatus },
        });
        setActionFeedback({
          type: 'success',
          text: `Updated "${row.title}" to ${nextStatus}.`,
        });
        await reloadRows();
      },
    });
  };

  const requestRoleToggle = (row: AdminTableRow, nextRole: PlatformRoleSlug) => {
    setConfirmState({
      open: true,
      title: `Assign role "${nextRole}"?`,
      description: `Change RBAC role for ${row.subtitle} to "${nextRole}".`,
      confirmLabel: 'Update Role',
      destructive: false,
      action: async () => {
        await apiRequest('/api/admin/records', {
          method: 'PATCH',
          body: { section: 'users', id: row.id, roleSlug: nextRole },
        });
        setActionFeedback({
          type: 'success',
          text: `Updated role for ${row.subtitle} to ${nextRole}.`,
        });
        await reloadRows();
      },
    });
  };

  const requestDelete = (row: AdminTableRow) => {
    setConfirmState({
      open: true,
      title: 'Delete record permanently?',
      description: `Delete "${row.title}" permanently from PostgreSQL. This action cannot be undone.`,
      confirmLabel: 'Delete Permanently',
      destructive: true,
      action: async () => {
        await apiRequest(
          `/api/admin/records?section=${encodeURIComponent(section)}&id=${encodeURIComponent(row.id)}`,
          { method: 'DELETE' }
        );
        setActionFeedback({ type: 'success', text: `Deleted "${row.title}".` });
        await reloadRows();
      },
    });
  };

  const runConfirmed = async () => {
    if (!confirmState) return;
    setConfirmLoading(true);
    try {
      await confirmState.action();
      setConfirmState(null);
    } catch (error) {
      setActionFeedback({
        type: 'error',
        text: error instanceof Error ? error.message : 'Action failed.',
      });
      setConfirmState(null);
    } finally {
      setConfirmLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--rp-border-strong)] pb-5">
        <div className="space-y-1">
          <h1 className="font-display text-2xl font-bold tracking-[-0.02em] text-[var(--rp-text-primary)] sm:text-3xl">
            {title}
          </h1>
          <p className="text-sm text-[var(--rp-text-secondary)]">{description}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            loading={refreshing}
            onClick={() => void reloadRows()}
          >
            Refresh
          </Button>
          {section === 'news' && canPublish ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              loading={promotingDue}
              onClick={() => void handlePublishDue()}
            >
              Run Scheduled Due
            </Button>
          ) : null}
          {isArticleSection ? (
            <Button href={newArticleHref} variant="primary" size="sm">
              + New Article
            </Button>
          ) : null}
          {canCreate ? (
            <Button
              type="button"
              variant="primary"
              size="sm"
              onClick={() => setCreateOpen((prev) => !prev)}
            >
              {createOpen ? 'Close Editor' : '+ Add Setting'}
            </Button>
          ) : null}
        </div>
      </div>

      {actionFeedback ? (
        <div
          role="status"
          className={
            actionFeedback.type === 'success'
              ? 'rounded-[2px] border border-[var(--rp-positive)]/40 bg-[var(--rp-positive-soft)] px-4 py-2.5 font-mono text-xs text-[var(--rp-positive)]'
              : 'rounded-[2px] border border-[var(--rp-negative)]/40 bg-[var(--rp-negative-soft)] px-4 py-2.5 font-mono text-xs text-[var(--rp-negative)]'
          }
        >
          {actionFeedback.text}
        </div>
      ) : null}

      {createOpen && canCreate ? (
        <Card>
          <CardHeader>
            <span className="font-mono text-xs text-[var(--rp-text-muted)] uppercase">
              {section === 'settings' ? 'Upsert Website Setting' : 'Create New Draft Record'}
            </span>
          </CardHeader>
          <CardBody>
            <form onSubmit={handleCreateSubmit} className="space-y-4">
              {section === 'settings' ? (
                <div className="grid gap-4 sm:grid-cols-2">
                  <FormField id="admin-setting-key" label="Setting Key (snake_case)" required>
                    <Input
                      id="admin-setting-key"
                      value={newSettingKey}
                      onChange={(e) => setNewSettingKey(e.target.value)}
                      placeholder="breaking_banner_enabled"
                      required
                    />
                  </FormField>
                  <FormField id="admin-setting-val" label="JSON Value" required>
                    <Input
                      id="admin-setting-val"
                      value={newSettingValue}
                      onChange={(e) => setNewSettingValue(e.target.value)}
                      placeholder="true"
                      required
                    />
                  </FormField>
                </div>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2">
                  <FormField id="admin-new-title" label="Headline / Title" required>
                    <Input
                      id="admin-new-title"
                      value={newTitle}
                      onChange={(e) => setNewTitle(e.target.value)}
                      placeholder="Enter headline..."
                      required
                    />
                  </FormField>
                  <FormField id="admin-new-slug" label="URL Slug (Optional)">
                    <Input
                      id="admin-new-slug"
                      value={newSlug}
                      onChange={(e) => setNewSlug(e.target.value)}
                      placeholder="auto-generated-from-title"
                    />
                  </FormField>
                </div>
              )}

              <FormField id="admin-new-summary" label="Summary / Description" required>
                <Textarea
                  id="admin-new-summary"
                  value={newSummary}
                  onChange={(e) => setNewSummary(e.target.value)}
                  placeholder="Provide concise editorial summary or setting purpose..."
                  required
                />
              </FormField>

              <div className="flex items-center gap-2">
                <Button type="submit" variant="primary" size="sm" loading={creating}>
                  Save Record
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setCreateOpen(false)}
                >
                  Cancel
                </Button>
              </div>
            </form>
          </CardBody>
        </Card>
      ) : null}

      {/* Search & Filter Bar */}
      <div className="grid gap-3 rounded-lg border border-[var(--rp-border-subtle)] bg-[var(--rp-bg-surface)] p-4 sm:grid-cols-[1fr_200px_auto] sm:items-center">
        <Input
          type="search"
          aria-label={`Search ${title}`}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={`Search ${title.toLowerCase()} by title, slug, or metadata…`}
        />
        <Select
          aria-label="Filter by status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="all">All Statuses</option>
          <option value="published">Published</option>
          <option value="scheduled">Scheduled</option>
          <option value="in_review">Pending Review</option>
          <option value="draft">Draft</option>
          <option value="archived">Archived</option>
          <option value="pending">Pending</option>
          <option value="active">Active</option>
        </Select>
        <span className="font-mono text-xs text-[var(--rp-text-muted)] tabular-nums">
          {visibleRows.length} rows
        </span>
      </div>

      {/* Responsive Table */}
      {PUBLISH_SECTIONS.has(section) || section === 'newsletter' ? (
        <BulkActionBar
          section={section as BulkSectionKey}
          selectedIds={selectedIds}
          canPublish={canPublish}
          onClear={() => setSelectedIds([])}
          onCompleted={async (fb) => {
            setActionFeedback(fb);
            if (fb.type === 'success') await reloadRows();
          }}
        />
      ) : null}

      <Card>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--rp-border-subtle)] font-mono text-[11px] text-[var(--rp-text-muted)] uppercase">
                {PUBLISH_SECTIONS.has(section) || section === 'newsletter' ? (
                  <th className="w-10 px-4 py-3">
                    <input
                      type="checkbox"
                      aria-label="Select all visible rows"
                      checked={
                        visibleRows.length > 0 &&
                        visibleRows.every((r) => selectedIds.includes(r.id))
                      }
                      onChange={(e) => {
                        if (e.target.checked) {
                          setSelectedIds(visibleRows.map((r) => r.id));
                        } else {
                          setSelectedIds([]);
                        }
                      }}
                    />
                  </th>
                ) : null}
                <th className="px-4 py-3">Record</th>
                <th className="px-4 py-3">Scope</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Identifier / Key</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--rp-border-subtle)]">
              {visibleRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={PUBLISH_SECTIONS.has(section) || section === 'newsletter' ? 6 : 5}
                    className="px-4 py-10 text-center text-sm text-[var(--rp-text-muted)]"
                  >
                    No database rows found for this section yet.
                  </td>
                </tr>
              ) : (
                visibleRows.map((row) => (
                  <tr key={row.id} className="hover:bg-[var(--rp-bg-canvas)]/60">
                    {PUBLISH_SECTIONS.has(section) || section === 'newsletter' ? (
                      <td className="px-4 py-3.5">
                        <input
                          type="checkbox"
                          aria-label={`Select ${row.title}`}
                          checked={selectedIds.includes(row.id)}
                          onChange={() =>
                            setSelectedIds((prev) =>
                              prev.includes(row.id)
                                ? prev.filter((item) => item !== row.id)
                                : [...prev, row.id]
                            )
                          }
                        />
                      </td>
                    ) : null}
                    <td className="px-4 py-3.5">
                      <p className="font-medium text-[var(--rp-text-primary)]">{row.title}</p>
                      <p className="text-xs text-[var(--rp-text-muted)]">{row.subtitle}</p>
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs text-[var(--rp-text-secondary)]">
                      {row.categoryOrScope}
                    </td>
                    <td className="px-4 py-3.5">
                      <Badge variant={STATUS_BADGE[row.status] ?? 'neutral'}>{row.status}</Badge>
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs text-[var(--rp-text-muted)]">
                      {row.slugOrKey}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                        {isArticleSection ? (
                          <>
                            <Button
                              href={`/admin/articles/${row.id}`}
                              variant="outline"
                              size="sm"
                            >
                              Edit
                            </Button>
                            <Button
                              href={`/admin/articles/${row.id}/preview`}
                              variant="ghost"
                              size="sm"
                            >
                              Preview
                            </Button>
                          </>
                        ) : null}

                        {PUBLISH_SECTIONS.has(section) && canPublish && row.status !== 'published' ? (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => requestStatusChange(row, 'published')}
                          >
                            Publish
                          </Button>
                        ) : null}

                        {PUBLISH_SECTIONS.has(section) && canPublish && row.status === 'published' ? (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => requestStatusChange(row, 'archived')}
                          >
                            Archive
                          </Button>
                        ) : null}

                        {section === 'users' && isAdminRole(actorRole) ? (
                          <div className="inline-flex items-center gap-1.5">
                            <select
                              aria-label={`Assign RBAC role for ${row.subtitle}`}
                              value={parseRawPlatformRole(row.slugOrKey)}
                              onChange={(e) => {
                                const chosen = e.target.value as PlatformRoleSlug;
                                requestRoleToggle(row, chosen);
                              }}
                              className="h-8 rounded-md border border-[var(--rp-border-strong)] bg-[var(--rp-bg-canvas)] px-2 font-mono text-xs text-[var(--rp-text-primary)]"
                            >
                              {CANONICAL_PLATFORM_ROLES.map((rSlug) => (
                                <option
                                  key={rSlug}
                                  value={rSlug}
                                  disabled={
                                    !canAssignRole(
                                      actorRole,
                                      rSlug,
                                      parseRawPlatformRole(row.slugOrKey)
                                    )
                                  }
                                >
                                  {ROLE_DISPLAY_LABELS[rSlug]}
                                </option>
                              ))}
                            </select>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                const nextActive = row.status !== 'active';
                                setConfirmState({
                                  open: true,
                                  title: `${nextActive ? 'Activate' : 'Suspend'} user account?`,
                                  description: `${nextActive ? 'Restore access for' : 'Suspend'} ${row.subtitle}.`,
                                  confirmLabel: nextActive ? 'Activate' : 'Suspend',
                                  destructive: !nextActive,
                                  action: async () => {
                                    await apiRequest('/api/admin/records', {
                                      method: 'PATCH',
                                      body: {
                                        section: 'users',
                                        id: row.id,
                                        isActive: nextActive,
                                      },
                                    });
                                    setActionFeedback({
                                      type: 'success',
                                      text: `${nextActive ? 'Activated' : 'Suspended'} ${row.subtitle}.`,
                                    });
                                    await reloadRows();
                                  },
                                });
                              }}
                            >
                              {row.status === 'active' ? 'Suspend' : 'Activate'}
                            </Button>
                          </div>
                        ) : null}

                        {PUBLISH_SECTIONS.has(section) && canPublish ? (
                          <Button
                            type="button"
                            variant="danger"
                            size="sm"
                            onClick={() => requestDelete(row)}
                          >
                            Delete
                          </Button>
                        ) : null}

                        {section === 'logs' || section === 'media' ? (
                          <span className="font-mono text-[11px] text-[var(--rp-text-muted)]">
                            Immutable
                          </span>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <ConfirmDialog
        open={Boolean(confirmState?.open)}
        title={confirmState?.title ?? ''}
        description={confirmState?.description ?? ''}
        confirmLabel={confirmState?.confirmLabel}
        destructive={confirmState?.destructive}
        loading={confirmLoading}
        onConfirm={() => void runConfirmed()}
        onCancel={() => setConfirmState(null)}
      />
    </div>
  );
}
