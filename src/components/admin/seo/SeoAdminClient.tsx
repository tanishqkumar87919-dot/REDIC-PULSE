'use client';

import Link from 'next/link';
import { useMemo, useState, type FormEvent } from 'react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import { apiRequest } from '@/lib/api/client';
import { canPublishContent, type PlatformRoleSlug } from '@/lib/auth/rbac';
import { slugifyText } from '@/lib/cms/validation';
import type { AdminTableRow } from '@/lib/data/admin-queries';

export function SeoAdminClient({
  initialRows,
  actorRole,
}: {
  initialRows: AdminTableRow[];
  actorRole: PlatformRoleSlug;
}) {
  const canEdit = canPublishContent(actorRole);
  const [rows, setRows] = useState<AdminTableRow[]>(initialRows);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [editingRow, setEditingRow] = useState<AdminTableRow | null>(null);
  const [seoTitle, setSeoTitle] = useState('');
  const [seoDescription, setSeoDescription] = useState('');
  const [slug, setSlug] = useState('');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  const reloadRows = async () => {
    const res = await apiRequest<{ rows: AdminTableRow[] }>('/api/admin/records?section=seo');
    setRows(res.rows);
  };

  const openEditor = (row: AdminTableRow) => {
    setEditingRow(row);
    setSeoTitle(String(row.rawMeta?.seoTitle ?? ''));
    setSeoDescription(String(row.rawMeta?.seoDescription ?? ''));
    setSlug(row.slugOrKey);
    setFeedback(null);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingRow) return;
    setSaving(true);
    setFeedback(null);
    try {
      await apiRequest('/api/admin/records', {
        method: 'PATCH',
        body: {
          section: 'seo',
          id: editingRow.id,
          seoTitle,
          seoDescription,
          slug,
        },
      });
      await reloadRows();
      setFeedback({
        type: 'success',
        text: `Updated SEO metadata & sitemap canonical slug (/news/${slug}) cleanly.`,
      });
      setEditingRow(null);
    } catch (error) {
      setFeedback({
        type: 'error',
        text: error instanceof Error ? error.message : 'Unable to save SEO metadata.',
      });
    } finally {
      setSaving(false);
    }
  };

  const visibleRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((row) => {
      if (statusFilter !== 'all' && row.status !== statusFilter) return false;
      if (!q) return true;
      return `${row.title} ${row.subtitle} ${row.slugOrKey}`.toLowerCase().includes(q);
    });
  }, [rows, search, statusFilter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--rp-border-strong)] pb-5">
        <div>
          <Badge variant="neutral">14 · SEO &amp; SITEMAP MANAGEMENT</Badge>
          <h1 className="mt-2 font-display text-2xl font-bold tracking-[-0.02em] text-[var(--rp-text-primary)] sm:text-3xl">
            Search Metadata &amp; Canonical Slug Console
          </h1>
          <p className="mt-1 max-w-3xl text-sm text-[var(--rp-text-secondary)]">
            Optimize SEO titles, meta descriptions, and canonical URL slugs. Saving updates triggers
            instant cache and <code className="font-mono">/sitemap.xml</code> revalidation.
          </p>
        </div>
        <Button href="/sitemap.xml" variant="outline" size="sm">
          Inspect /sitemap.xml ↗
        </Button>
      </div>

      {feedback ? (
        <div
          role="status"
          className={`rounded-[2px] border px-4 py-2.5 font-mono text-xs ${
            feedback.type === 'success'
              ? 'border-[var(--rp-positive)]/40 bg-[var(--rp-positive-soft)] text-[var(--rp-positive)]'
              : 'border-[var(--rp-negative)]/40 bg-[var(--rp-negative-soft)] text-[var(--rp-negative)]'
          }`}
        >
          {feedback.text}
        </div>
      ) : null}

      {editingRow ? (
        <Card>
          <CardHeader className="flex items-center justify-between gap-2">
            <span className="font-mono text-xs font-medium text-[var(--rp-text-primary)] uppercase">
              Edit SEO &amp; Canonical Slug ({editingRow.slugOrKey})
            </span>
            <Badge variant="neutral">{editingRow.status}</Badge>
          </CardHeader>
          <CardBody>
            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField
                  id="seo-title"
                  label={`SEO Title (${seoTitle.length}/60 recommended chars)`}
                >
                  <Input
                    id="seo-title"
                    value={seoTitle}
                    onChange={(e) => setSeoTitle(e.target.value)}
                    placeholder="Concise search engine headline"
                  />
                </FormField>
                <FormField id="seo-slug" label="Canonical Slug (`/news/...`)" required>
                  <Input
                    id="seo-slug"
                    value={slug}
                    onChange={(e) => setSlug(slugifyText(e.target.value))}
                    required
                  />
                </FormField>
              </div>
              <FormField
                id="seo-desc"
                label={`Meta Description (${seoDescription.length}/160 recommended chars)`}
              >
                <Textarea
                  id="seo-desc"
                  rows={2}
                  value={seoDescription}
                  onChange={(e) => setSeoDescription(e.target.value)}
                  placeholder="Summary rendered inside Google search snippets & OpenGraph tags."
                />
              </FormField>
              <div className="flex gap-2">
                <Button type="submit" variant="primary" size="sm" loading={saving}>
                  Save SEO Metadata
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setEditingRow(null)}
                >
                  Cancel
                </Button>
              </div>
            </form>
          </CardBody>
        </Card>
      ) : null}

      <div className="grid gap-3 rounded-lg border border-[var(--rp-border-subtle)] bg-[var(--rp-bg-surface)] p-4 sm:grid-cols-[1fr_200px]">
        <Input
          type="search"
          placeholder="Search SEO title, meta description, or slug…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="all">All Statuses</option>
          <option value="published">Published (Indexed)</option>
          <option value="scheduled">Scheduled</option>
          <option value="in_review">Pending Review</option>
          <option value="draft">Draft</option>
        </Select>
      </div>

      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[var(--rp-border-subtle)] bg-[var(--rp-bg-canvas)] font-mono text-[11px] text-[var(--rp-text-muted)] uppercase">
              <tr>
                <th className="px-4 py-3">SEO Title &amp; Meta Description</th>
                <th className="px-4 py-3">Canonical URL</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--rp-border-subtle)]">
              {visibleRows.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-8 text-center text-sm text-[var(--rp-text-muted)]">
                    No articles in database yet.
                  </td>
                </tr>
              ) : (
                visibleRows.map((row) => (
                  <tr key={row.id}>
                    <td className="px-4 py-3">
                      <p className="font-medium text-[var(--rp-text-primary)]">{row.title}</p>
                      <p className="text-xs text-[var(--rp-text-muted)]">{row.subtitle}</p>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-[var(--rp-accent-ink)]">
                      /news/{row.slugOrKey}
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={row.status === 'published' ? 'positive' : 'warning'}>
                        {row.status}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex gap-2">
                        {canEdit ? (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => openEditor(row)}
                          >
                            Edit SEO
                          </Button>
                        ) : null}
                        <Link
                          href={`/admin/articles/${row.id}`}
                          className="rounded border border-[var(--rp-border-subtle)] px-2.5 py-1.5 font-mono text-xs text-[var(--rp-text-secondary)] hover:border-[var(--rp-accent)]"
                        >
                          Article →
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
