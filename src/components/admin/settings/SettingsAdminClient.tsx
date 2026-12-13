'use client';

import { useState, type FormEvent } from 'react';
import { ConfirmDialog } from '@/components/admin/ConfirmDialog';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { apiRequest } from '@/lib/api/client';
import type { PublicWebsiteVisibilitySettings } from '@/types/content';
import type { Json } from '@/types/database';

export interface WebsiteSettingRow {
  key: string;
  value: Json;
  description: string;
  isPublic: boolean;
  updatedAt: string;
}

const HIDEABLE_PUBLIC_SECTIONS = [
  { path: '/business', label: 'Business & Startups' },
  { path: '/markets', label: 'Stock Market' },
  { path: '/technology', label: 'Technology & AI' },
  { path: '/government', label: 'Government & Policies' },
  { path: '/upcoming', label: 'Upcoming Launches' },
  { path: '/developers', label: 'Developer Hub' },
  { path: '/future', label: 'Future Markets' },
  { path: '/research', label: 'Industry Research' },
  { path: '/newsletter', label: 'Newsletter' },
] as const;

export function SettingsAdminClient({
  initialSettings,
  initialVisibility,
}: {
  initialSettings: WebsiteSettingRow[];
  initialVisibility: PublicWebsiteVisibilitySettings;
}) {
  const [rows, setRows] = useState<WebsiteSettingRow[]>(initialSettings);
  const [siteName, setSiteName] = useState(initialVisibility.siteName);
  const [tagline, setTagline] = useState(initialVisibility.tagline);
  const [maintenanceMode, setMaintenanceMode] = useState(initialVisibility.maintenanceMode);
  const [breakingEnabled, setBreakingEnabled] = useState(
    initialVisibility.breakingTickerEnabled
  );
  const [hiddenSections, setHiddenSections] = useState<string[]>(
    initialVisibility.hiddenSections
  );
  const [announcement, setAnnouncement] = useState(initialVisibility.siteAnnouncement);

  // Raw setting editor
  const [keyInput, setKeyInput] = useState('');
  const [valInput, setValInput] = useState('');
  const [descInput, setDescInput] = useState('');
  const [isPublicInput, setIsPublicInput] = useState(false);

  const [savingVisibility, setSavingVisibility] = useState(false);
  const [savingCustom, setSavingCustom] = useState(false);
  const [deleteKey, setDeleteKey] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  const reloadRows = async () => {
    const res = await apiRequest<{
      rows: Array<{
        id: string;
        subtitle: string;
        slugOrKey: string;
        status: string;
        updatedAt: string;
      }>;
    }>('/api/admin/records?section=settings');
    setRows(
      res.rows.map((r) => {
        let parsed: Json = r.slugOrKey;
        try {
          parsed = JSON.parse(r.slugOrKey) as Json;
        } catch {
          parsed = r.slugOrKey;
        }
        return {
          key: r.id,
          value: parsed,
          description: r.subtitle,
          isPublic: r.status === 'public',
          updatedAt: r.updatedAt,
        };
      })
    );
  };

  const upsertSetting = async (payload: {
    key: string;
    value: Json;
    description: string;
    isPublic: boolean;
  }) => {
    await apiRequest('/api/admin/records', {
      method: 'POST',
      body: { section: 'settings', ...payload },
    });
  };

  const handleSaveVisibility = async (e: FormEvent) => {
    e.preventDefault();
    setSavingVisibility(true);
    setFeedback(null);
    try {
      await Promise.all([
        upsertSetting({
          key: 'site_name',
          value: siteName.trim() || 'REDIC PULSE',
          description: 'Primary editorial brand name',
          isPublic: true,
        }),
        upsertSetting({
          key: 'tagline',
          value: tagline.trim() || 'Stay Informed. Stay Ahead.',
          description: 'Official platform tagline',
          isPublic: true,
        }),
        upsertSetting({
          key: 'maintenance_mode',
          value: maintenanceMode,
          description: 'Display operational maintenance notice banner across public pages',
          isPublic: true,
        }),
        upsertSetting({
          key: 'breaking_ticker_enabled',
          value: breakingEnabled,
          description: 'Show or hide Breaking News strip on homepage',
          isPublic: true,
        }),
        upsertSetting({
          key: 'hidden_sections',
          value: hiddenSections,
          description: 'Public routes hidden from navigation and sitemap.xml',
          isPublic: true,
        }),
        upsertSetting({
          key: 'site_announcement',
          value: announcement.trim(),
          description: 'Optional public editorial or system announcement banner',
          isPublic: true,
        }),
      ]);
      await reloadRows();
      setFeedback({
        type: 'success',
        text: 'Website visibility controls saved and revalidated across public layout & /sitemap.xml.',
      });
    } catch (error) {
      setFeedback({
        type: 'error',
        text: error instanceof Error ? error.message : 'Unable to save visibility controls.',
      });
    } finally {
      setSavingVisibility(false);
    }
  };

  const handleSaveCustomKey = async (e: FormEvent) => {
    e.preventDefault();
    setSavingCustom(true);
    setFeedback(null);
    try {
      let parsedVal: Json = valInput;
      try {
        parsedVal = JSON.parse(valInput) as Json;
      } catch {
        parsedVal = valInput;
      }
      await upsertSetting({
        key: keyInput.trim(),
        value: parsedVal,
        description: descInput.trim(),
        isPublic: isPublicInput,
      });
      await reloadRows();
      setFeedback({ type: 'success', text: `Saved setting "${keyInput.trim()}".` });
      setKeyInput('');
      setValInput('');
      setDescInput('');
    } catch (error) {
      setFeedback({
        type: 'error',
        text: error instanceof Error ? error.message : 'Failed to upsert setting.',
      });
    } finally {
      setSavingCustom(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteKey) return;
    setDeleting(true);
    setFeedback(null);
    try {
      await apiRequest(`/api/admin/records?section=settings&id=${encodeURIComponent(deleteKey)}`, {
        method: 'DELETE',
      });
      await reloadRows();
      setFeedback({ type: 'success', text: `Deleted setting "${deleteKey}".` });
      setDeleteKey(null);
    } catch (error) {
      setFeedback({
        type: 'error',
        text: error instanceof Error ? error.message : 'Failed to delete setting.',
      });
      setDeleteKey(null);
    } finally {
      setDeleting(false);
    }
  };

  const toggleHiddenPath = (path: string) => {
    setHiddenSections((prev) =>
      prev.includes(path) ? prev.filter((item) => item !== path) : [...prev, path]
    );
  };

  return (
    <div className="space-y-8">
      <div className="border-b border-[var(--rp-border-strong)] pb-5">
        <Badge variant="neutral">15 · WEBSITE SETTINGS &amp; VISIBILITY</Badge>
        <h1 className="mt-2 font-display text-2xl font-bold tracking-[-0.02em] text-[var(--rp-text-primary)] sm:text-3xl">
          Website Visibility Controls &amp; Configuration
        </h1>
        <p className="mt-1 max-w-3xl text-sm text-[var(--rp-text-secondary)]">
          Manage live sitewide visibility toggles, navigation section visibility, sitemap
          inclusions, maintenance notices, and typed JSONB settings in{' '}
          <code className="font-mono">public.website_settings</code>.
        </p>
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

      <Card>
        <CardHeader className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono text-xs font-medium text-[var(--rp-text-primary)] uppercase">
            Public Website Visibility Controls
          </span>
          <Badge variant={maintenanceMode ? 'warning' : 'positive'}>
            {maintenanceMode ? 'Maintenance Banner Active' : 'Public Site Normal'}
          </Badge>
        </CardHeader>
        <CardBody>
          <form onSubmit={handleSaveVisibility} className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField id="vis-sitename" label="Brand Display Name">
                <Input
                  id="vis-sitename"
                  value={siteName}
                  onChange={(e) => setSiteName(e.target.value)}
                />
              </FormField>
              <FormField id="vis-tagline" label="Platform Tagline">
                <Input
                  id="vis-tagline"
                  value={tagline}
                  onChange={(e) => setTagline(e.target.value)}
                />
              </FormField>
            </div>

            <FormField id="vis-announcement" label="Optional Public Announcement Banner">
              <Input
                id="vis-announcement"
                value={announcement}
                onChange={(e) => setAnnouncement(e.target.value)}
                placeholder="e.g. Live Union Budget Special Coverage starting 11:00 IST"
              />
            </FormField>

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="flex items-start gap-2.5 rounded-md border border-[var(--rp-border-subtle)] bg-[var(--rp-bg-canvas)] p-3 text-xs text-[var(--rp-text-primary)]">
                <input
                  type="checkbox"
                  checked={maintenanceMode}
                  onChange={(e) => setMaintenanceMode(e.target.checked)}
                  className="mt-0.5"
                />
                <span>
                  <strong>Maintenance Notice Mode</strong> — Display operational maintenance banner
                  across public header
                </span>
              </label>
              <label className="flex items-start gap-2.5 rounded-md border border-[var(--rp-border-subtle)] bg-[var(--rp-bg-canvas)] p-3 text-xs text-[var(--rp-text-primary)]">
                <input
                  type="checkbox"
                  checked={breakingEnabled}
                  onChange={(e) => setBreakingEnabled(e.target.checked)}
                  className="mt-0.5"
                />
                <span>
                  <strong>Show Homepage Breaking News Strip</strong> — Toggle `#breaking` intelligence
                  section on `/`
                </span>
              </label>
            </div>

            <div className="space-y-2">
              <p className="font-mono text-xs font-medium text-[var(--rp-text-primary)] uppercase">
                Hide Sections from Navigation &amp; Sitemap (`hidden_sections`)
              </p>
              <div className="grid gap-2 sm:grid-cols-3">
                {HIDEABLE_PUBLIC_SECTIONS.map((sec) => {
                  const isHidden = hiddenSections.includes(sec.path);
                  return (
                    <label
                      key={sec.path}
                      className={`flex cursor-pointer items-center gap-2 rounded-md border p-2.5 text-xs ${
                        isHidden
                          ? 'border-[var(--rp-warning)]/50 bg-[var(--rp-warning-soft)] text-[var(--rp-text-primary)]'
                          : 'border-[var(--rp-border-subtle)] bg-[var(--rp-bg-canvas)] text-[var(--rp-text-secondary)]'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={isHidden}
                        onChange={() => toggleHiddenPath(sec.path)}
                      />
                      <span>
                        Hide <strong>{sec.label}</strong> ({sec.path})
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>

            <Button type="submit" variant="primary" size="sm" loading={savingVisibility}>
              Apply &amp; Revalidate Website Visibility
            </Button>
          </form>
        </CardBody>
      </Card>

      <Card>
        <CardHeader>
          <span className="font-mono text-xs text-[var(--rp-text-muted)] uppercase">
            Upsert Custom JSONB Key (`website_settings`)
          </span>
        </CardHeader>
        <CardBody className="space-y-4">
          <form onSubmit={handleSaveCustomKey} className="grid gap-3 sm:grid-cols-4 sm:items-end">
            <FormField id="cfg-key" label="Key (snake_case)" required>
              <Input
                id="cfg-key"
                value={keyInput}
                onChange={(e) => setKeyInput(e.target.value)}
                placeholder="featured_vertical"
                required
              />
            </FormField>
            <FormField id="cfg-val" label="JSON Value" required>
              <Input
                id="cfg-val"
                value={valInput}
                onChange={(e) => setValInput(e.target.value)}
                placeholder='"technology-ai"'
                required
              />
            </FormField>
            <FormField id="cfg-desc" label="Description">
              <Input
                id="cfg-desc"
                value={descInput}
                onChange={(e) => setDescInput(e.target.value)}
                placeholder="Purpose"
              />
            </FormField>
            <div className="flex items-center gap-3">
              <label className="flex items-center gap-1.5 text-xs">
                <input
                  type="checkbox"
                  checked={isPublicInput}
                  onChange={(e) => setIsPublicInput(e.target.checked)}
                />
                Public
              </label>
              <Button type="submit" variant="outline" size="sm" loading={savingCustom}>
                Save Key
              </Button>
            </div>
          </form>
        </CardBody>
      </Card>

      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[var(--rp-border-subtle)] bg-[var(--rp-bg-canvas)] font-mono text-[11px] text-[var(--rp-text-muted)] uppercase">
              <tr>
                <th className="px-4 py-3">Key</th>
                <th className="px-4 py-3">JSON Value</th>
                <th className="px-4 py-3">Visibility</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--rp-border-subtle)]">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-8 text-center text-sm text-[var(--rp-text-muted)]">
                    No website settings stored yet.
                  </td>
                </tr>
              ) : (
                rows.map((r) => (
                  <tr key={r.key}>
                    <td className="px-4 py-3">
                      <p className="font-mono text-xs font-semibold text-[var(--rp-text-primary)]">
                        {r.key}
                      </p>
                      <p className="text-xs text-[var(--rp-text-muted)]">{r.description}</p>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-[var(--rp-text-secondary)]">
                      {JSON.stringify(r.value)}
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={r.isPublic ? 'positive' : 'neutral'}>
                        {r.isPublic ? 'public' : 'internal'}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex gap-1.5">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setKeyInput(r.key);
                            setValInput(JSON.stringify(r.value));
                            setDescInput(r.description);
                            setIsPublicInput(r.isPublic);
                          }}
                        >
                          Edit
                        </Button>
                        <Button
                          type="button"
                          variant="danger"
                          size="sm"
                          onClick={() => setDeleteKey(r.key)}
                        >
                          Delete
                        </Button>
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
        open={Boolean(deleteKey)}
        title="Delete configuration setting?"
        description={`Delete key "${deleteKey}" from public.website_settings. Core visibility toggles revert to safe defaults if deleted.`}
        confirmLabel="Delete Key"
        destructive
        loading={deleting}
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setDeleteKey(null)}
      />
    </div>
  );
}
