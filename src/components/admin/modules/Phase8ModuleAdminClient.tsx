'use client';

import { useMemo, useState, type FormEvent } from 'react';
import { BulkActionBar } from '@/components/admin/BulkActionBar';
import { ConfirmDialog } from '@/components/admin/ConfirmDialog';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import {
  DEVELOPER_ENTRY_TYPES,
  GOVERNMENT_SCHEME_CATEGORIES,
  UPCOMING_LAUNCH_TYPES,
} from '@/config/module-beats';
import { apiRequest } from '@/lib/api/client';
import { canPublishContent, type PlatformRoleSlug } from '@/lib/auth/rbac';
import { slugifyText } from '@/lib/cms/validation';
import type { ManagedModuleKey } from '@/lib/modules/api-handler';
import type { LaunchStatus, PublishStatus } from '@/types/database';

type GenericModuleRow = Record<string, unknown> & {
  id: string;
  slug: string;
  status: PublishStatus;
  is_verified?: boolean;
  scheduled_at?: string | null;
  published_at?: string | null;
  updated_at: string;
};

function toLocalDatetimeInput(iso?: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

const MODULE_META: Record<
  ManagedModuleKey,
  {
    badge: string;
    heading: string;
    subtitle: string;
    apiEndpoint: string;
    newLabel: string;
  }
> = {
  government: {
    badge: '06 · GOVERNMENT UPDATES',
    heading: 'Government Schemes, Policies & Public Announcements',
    subtitle:
      'Create, review, verify, schedule, and publish Central/State schemes, MSME/Startup/Education policies, Employment drives, Infrastructure, and Budget announcements.',
    apiEndpoint: '/api/admin/modules/government',
    newLabel: '+ Add Scheme / Policy',
  },
  developers: {
    badge: '08 · DEVELOPER HUB',
    heading: 'GitHub Projects, Open Source, APIs, Events & Releases',
    subtitle:
      'Manage verified GitHub repos, OSS tools, APIs, frameworks, programming languages, developer events, hackathons, and software releases.',
    apiEndpoint: '/api/admin/modules/developers',
    newLabel: '+ Add Developer Hub Entry',
  },
  upcoming: {
    badge: '07 · UPCOMING LAUNCHES',
    heading: 'Confirmed Launches & Official Project Tracker',
    subtitle:
      'Track verified smartphones, AI tools, software, startups, business projects, infrastructure, and tech announcements with source attribution and review/schedule workflow.',
    apiEndpoint: '/api/admin/modules/upcoming',
    newLabel: '+ Add Launch Announcement',
  },
};

const STATUS_BADGE: Record<PublishStatus, 'positive' | 'warning' | 'neutral' | 'electric'> = {
  published: 'positive',
  scheduled: 'electric',
  in_review: 'electric',
  draft: 'warning',
  archived: 'neutral',
};

export function Phase8ModuleAdminClient({
  mode,
  initialRows,
  actorRole,
}: {
  mode: ManagedModuleKey;
  initialRows: GenericModuleRow[];
  actorRole: PlatformRoleSlug;
}) {
  const meta = MODULE_META[mode];
  const canPublish = canPublishContent(actorRole);

  const [rows, setRows] = useState<GenericModuleRow[]>(initialRows);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [promotingDue, setPromotingDue] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  // Shared workflow state
  const [slug, setSlug] = useState('');
  const [status, setStatus] = useState<PublishStatus>('draft');
  const [scheduledLocal, setScheduledLocal] = useState('');
  const [isVerified, setIsVerified] = useState(false);

  // Government fields
  const [govTitle, setGovTitle] = useState('');
  const [govCategory, setGovCategory] = useState<string>(GOVERNMENT_SCHEME_CATEGORIES[0]!.slug);
  const [govMinistry, setGovMinistry] = useState('');
  const [govJurisdiction, setGovJurisdiction] = useState('Union Government');
  const [govSector, setGovSector] = useState('');
  const [govDesc, setGovDesc] = useState('');
  const [govEligibility, setGovEligibility] = useState('');
  const [govBenefits, setGovBenefits] = useState('');
  const [govProcedure, setGovProcedure] = useState('');
  const [govOutlay, setGovOutlay] = useState('');
  const [govOfficialUrl, setGovOfficialUrl] = useState('');
  const [govPubDate, setGovPubDate] = useState('');

  // Developer Hub fields
  const [devName, setDevName] = useState('');
  const [devType, setDevType] = useState<string>(DEVELOPER_ENTRY_TYPES[0]!.slug);
  const [devMaintainer, setDevMaintainer] = useState('');
  const [devRepoUrl, setDevRepoUrl] = useState('');
  const [devHomeUrl, setDevHomeUrl] = useState('');
  const [devLanguage, setDevLanguage] = useState('');
  const [devLicense, setDevLicense] = useState('MIT');
  const [devTag, setDevTag] = useState('');
  const [devReleaseLabel, setDevReleaseLabel] = useState('');
  const [devStars, setDevStars] = useState('0');
  const [devSummary, setDevSummary] = useState('');

  // Upcoming Launches fields
  const [lTitle, setLTitle] = useState('');
  const [lOrg, setLOrg] = useState('');
  const [lType, setLType] = useState<string>(UPCOMING_LAUNCH_TYPES[0]!.slug);
  const [lRegion, setLRegion] = useState('India / Global');
  const [lWindow, setLWindow] = useState('');
  const [lStatus, setLStatus] = useState<LaunchStatus>('announced');
  const [lSourceName, setLSourceName] = useState('');
  const [lRefUrl, setLRefUrl] = useState('');
  const [lSummary, setLSummary] = useState('');

  const [confirmState, setConfirmState] = useState<{
    open: boolean;
    title: string;
    description: string;
    confirmLabel: string;
    destructive: boolean;
    onConfirm: () => Promise<void>;
  } | null>(null);
  const [confirmLoading, setConfirmLoading] = useState(false);

  const reloadRows = async () => {
    const res = await apiRequest<{ rows: GenericModuleRow[] }>(meta.apiEndpoint);
    setRows(res.rows);
  };

  const resetForm = () => {
    setEditingId(null);
    setSlug('');
    setStatus('draft');
    setScheduledLocal('');
    setIsVerified(false);
    setGovTitle('');
    setGovCategory(GOVERNMENT_SCHEME_CATEGORIES[0]!.slug);
    setGovMinistry('');
    setGovJurisdiction('Union Government');
    setGovSector('');
    setGovDesc('');
    setGovEligibility('');
    setGovBenefits('');
    setGovProcedure('');
    setGovOutlay('');
    setGovOfficialUrl('');
    setGovPubDate('');
    setDevName('');
    setDevType(DEVELOPER_ENTRY_TYPES[0]!.slug);
    setDevMaintainer('');
    setDevRepoUrl('');
    setDevHomeUrl('');
    setDevLanguage('');
    setDevLicense('MIT');
    setDevTag('');
    setDevReleaseLabel('');
    setDevStars('0');
    setDevSummary('');
    setLTitle('');
    setLOrg('');
    setLType(UPCOMING_LAUNCH_TYPES[0]!.slug);
    setLRegion('India / Global');
    setLWindow('');
    setLStatus('announced');
    setLSourceName('');
    setLRefUrl('');
    setLSummary('');
  };

  const openEditRow = (row: GenericModuleRow) => {
    setEditingId(row.id);
    setSlug(String(row.slug ?? ''));
    setStatus(row.status);
    setScheduledLocal(toLocalDatetimeInput(row.scheduled_at));
    setIsVerified(Boolean(row.is_verified));

    if (mode === 'government') {
      setGovTitle(String(row.title ?? ''));
      setGovCategory(String(row.scheme_category ?? GOVERNMENT_SCHEME_CATEGORIES[0]!.slug));
      setGovMinistry(String(row.ministry ?? ''));
      setGovJurisdiction(String(row.jurisdiction ?? 'Union Government'));
      setGovSector(String(row.sector_focus ?? ''));
      setGovDesc(String(row.description ?? ''));
      setGovEligibility(String(row.eligibility_summary ?? ''));
      setGovBenefits(String(row.benefits_summary ?? ''));
      setGovProcedure(String(row.application_procedure ?? ''));
      setGovOutlay(row.outlay_crores != null ? String(row.outlay_crores) : '');
      setGovOfficialUrl(String(row.official_url ?? ''));
      setGovPubDate(toLocalDatetimeInput(row.published_at));
    } else if (mode === 'developers') {
      setDevName(String(row.name ?? ''));
      setDevType(String(row.entry_type ?? DEVELOPER_ENTRY_TYPES[0]!.slug));
      setDevMaintainer(String(row.maintainer ?? ''));
      setDevRepoUrl(String(row.repo_url ?? ''));
      setDevHomeUrl(String(row.homepage_url ?? ''));
      setDevLanguage(String(row.primary_language ?? ''));
      setDevLicense(String(row.license ?? 'MIT'));
      setDevTag(String(row.ecosystem_tag ?? ''));
      setDevReleaseLabel(String(row.release_or_event_label ?? ''));
      setDevStars(String(row.stars_snapshot ?? 0));
      setDevSummary(String(row.summary ?? ''));
    } else {
      setLTitle(String(row.title ?? ''));
      setLOrg(String(row.organization ?? ''));
      setLType(String(row.launch_type ?? UPCOMING_LAUNCH_TYPES[0]!.slug));
      setLRegion(String(row.region ?? 'India / Global'));
      setLWindow(String(row.expected_window ?? ''));
      setLStatus((row.launch_status as LaunchStatus) ?? 'announced');
      setLSourceName(String(row.source_name ?? ''));
      setLRefUrl(String(row.reference_url ?? ''));
      setLSummary(String(row.summary ?? ''));
    }
    setFormOpen(true);
  };

  const buildPayloadFromForm = (overrideStatus?: PublishStatus, row?: GenericModuleRow) => {
    if (row) {
      return {
        id: row.id,
        slug: row.slug,
        status: overrideStatus ?? row.status,
        isVerified: Boolean(row.is_verified),
        scheduledAt: row.scheduled_at,
        ...(mode === 'government'
          ? {
              title: row.title,
              schemeCategory: row.scheme_category,
              ministry: row.ministry,
              jurisdiction: row.jurisdiction,
              sectorFocus: row.sector_focus,
              description: row.description,
              eligibilitySummary: row.eligibility_summary,
              benefitsSummary: row.benefits_summary,
              applicationProcedure: row.application_procedure,
              outlayCrores: row.outlay_crores,
              officialUrl: row.official_url,
            }
          : mode === 'developers'
            ? {
                name: row.name,
                entryType: row.entry_type,
                maintainer: row.maintainer,
                repoUrl: row.repo_url,
                homepageUrl: row.homepage_url,
                primaryLanguage: row.primary_language,
                license: row.license,
                ecosystemTag: row.ecosystem_tag,
                releaseOrEventLabel: row.release_or_event_label,
                starsSnapshot: row.stars_snapshot,
                summary: row.summary,
              }
            : {
                title: row.title,
                organization: row.organization,
                launchType: row.launch_type,
                region: row.region,
                expectedWindow: row.expected_window,
                launchStatus: row.launch_status,
                sourceName: row.source_name,
                referenceUrl: row.reference_url,
                summary: row.summary,
              }),
      };
    }

    const scheduledAtIso =
      status === 'scheduled' && scheduledLocal ? new Date(scheduledLocal).toISOString() : null;

    if (mode === 'government') {
      return {
        ...(editingId ? { id: editingId } : {}),
        title: govTitle,
        slug: slug || slugifyText(govTitle),
        schemeCategory: govCategory,
        ministry: govMinistry,
        jurisdiction: govJurisdiction,
        sectorFocus: govSector,
        description: govDesc,
        eligibilitySummary: govEligibility,
        benefitsSummary: govBenefits,
        applicationProcedure: govProcedure,
        outlayCrores: govOutlay || null,
        officialUrl: govOfficialUrl || null,
        publishedAt: govPubDate ? new Date(govPubDate).toISOString() : null,
        scheduledAt: scheduledAtIso,
        isVerified,
        status,
      };
    }

    if (mode === 'developers') {
      return {
        ...(editingId ? { id: editingId } : {}),
        name: devName,
        slug: slug || slugifyText(devName),
        entryType: devType,
        maintainer: devMaintainer,
        repoUrl: devRepoUrl || null,
        homepageUrl: devHomeUrl || null,
        primaryLanguage: devLanguage,
        license: devLicense,
        ecosystemTag: devTag,
        releaseOrEventLabel: devReleaseLabel || null,
        starsSnapshot: devStars,
        summary: devSummary,
        scheduledAt: scheduledAtIso,
        isVerified,
        status,
      };
    }

    return {
      ...(editingId ? { id: editingId } : {}),
      title: lTitle,
      slug: slug || slugifyText(lTitle),
      organization: lOrg,
      launchType: lType,
      region: lRegion,
      expectedWindow: lWindow,
      launchStatus: lStatus,
      sourceName: lSourceName,
      referenceUrl: lRefUrl || null,
      summary: lSummary,
      scheduledAt: scheduledAtIso,
      isVerified,
      status,
    };
  };

  const handleSaveSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);

    try {
      const payload = buildPayloadFromForm();
      await apiRequest(meta.apiEndpoint, {
        method: editingId ? 'PATCH' : 'POST',
        body: payload,
      });

      resetForm();
      setFormOpen(false);
      await reloadRows();
      setFeedback({ type: 'success', text: 'Record saved and audit logged cleanly.' });
    } catch (error) {
      setFeedback({
        type: 'error',
        text: error instanceof Error ? error.message : 'Unable to save entry.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handlePublishDue = async () => {
    setPromotingDue(true);
    setFeedback(null);
    try {
      const res = await apiRequest<{ promotedModuleCount: number }>('/api/admin/cms/publish-due', {
        method: 'POST',
      });
      await reloadRows();
      setFeedback({
        type: 'success',
        text: `Promoted ${res.promotedModuleCount ?? 0} verified scheduled module record(s) to Published.`,
      });
    } catch (error) {
      setFeedback({
        type: 'error',
        text: error instanceof Error ? error.message : 'Failed to run scheduled check.',
      });
    } finally {
      setPromotingDue(false);
    }
  };

  const visibleRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((r) => {
      if (statusFilter !== 'all' && r.status !== statusFilter) return false;
      if (q) {
        return JSON.stringify(r).toLowerCase().includes(q);
      }
      return true;
    });
  }, [rows, search, statusFilter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--rp-border-strong)] pb-5">
        <div className="space-y-1">
          <Badge variant="neutral">{meta.badge}</Badge>
          <h1 className="font-display text-2xl font-bold tracking-[-0.02em] text-[var(--rp-text-primary)] sm:text-3xl">
            {meta.heading}
          </h1>
          <p className="max-w-3xl text-sm text-[var(--rp-text-secondary)]">{meta.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canPublish ? (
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
          <Button
            type="button"
            variant="primary"
            size="sm"
            onClick={() => {
              resetForm();
              setFormOpen((prev) => !prev);
            }}
          >
            {formOpen ? 'Close Form' : meta.newLabel}
          </Button>
        </div>
      </div>

      {feedback ? (
        <div
          role="status"
          className={
            feedback.type === 'success'
              ? 'rounded-md border border-[var(--rp-positive)]/35 bg-[var(--rp-positive-soft)] px-4 py-2.5 font-mono text-xs text-[var(--rp-positive)]'
              : 'rounded-md border border-[var(--rp-negative)]/35 bg-[var(--rp-negative-soft)] px-4 py-2.5 font-mono text-xs text-[var(--rp-negative)]'
          }
        >
          {feedback.text}
        </div>
      ) : null}

      {formOpen ? (
        <Card>
          <CardHeader>
            <span className="font-mono text-xs text-[var(--rp-text-muted)] uppercase">
              {editingId ? 'Edit Verified Entry' : 'Create Entry (Draft / Review / Scheduled / Publish)'}
            </span>
          </CardHeader>
          <CardBody>
            <form onSubmit={handleSaveSubmit} className="space-y-4">
              {mode === 'government' ? (
                <>
                  <div className="grid gap-4 sm:grid-cols-3">
                    <FormField id="gov-title" label="Scheme / Policy Name" required>
                      <Input
                        id="gov-title"
                        value={govTitle}
                        onChange={(e) => {
                          setGovTitle(e.target.value);
                          if (!editingId) setSlug(slugifyText(e.target.value));
                        }}
                        required
                      />
                    </FormField>
                    <FormField id="gov-cat" label="Update Category" required>
                      <Select
                        id="gov-cat"
                        value={govCategory}
                        onChange={(e) => setGovCategory(e.target.value)}
                      >
                        {GOVERNMENT_SCHEME_CATEGORIES.map((c) => (
                          <option key={c.slug} value={c.slug}>
                            {c.label}
                          </option>
                        ))}
                      </Select>
                    </FormField>
                    <FormField id="gov-ministry" label="Department / Ministry" required>
                      <Input
                        id="gov-ministry"
                        value={govMinistry}
                        onChange={(e) => setGovMinistry(e.target.value)}
                        required
                      />
                    </FormField>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-4">
                    <FormField id="gov-juris" label="Jurisdiction">
                      <Input
                        id="gov-juris"
                        value={govJurisdiction}
                        onChange={(e) => setGovJurisdiction(e.target.value)}
                      />
                    </FormField>
                    <FormField id="gov-sector" label="Sector Focus" required>
                      <Input
                        id="gov-sector"
                        value={govSector}
                        onChange={(e) => setGovSector(e.target.value)}
                        required
                      />
                    </FormField>
                    <FormField id="gov-outlay" label="Budget Outlay (₹ Cr)">
                      <Input
                        id="gov-outlay"
                        type="number"
                        step="0.01"
                        value={govOutlay}
                        onChange={(e) => setGovOutlay(e.target.value)}
                      />
                    </FormField>
                    <FormField id="gov-url" label="Official Source URL">
                      <Input
                        id="gov-url"
                        value={govOfficialUrl}
                        onChange={(e) => setGovOfficialUrl(e.target.value)}
                        placeholder="https://myscheme.gov.in/..."
                      />
                    </FormField>
                  </div>

                  <FormField id="gov-desc" label="Scheme Description" required>
                    <Textarea
                      id="gov-desc"
                      rows={2}
                      value={govDesc}
                      onChange={(e) => setGovDesc(e.target.value)}
                      required
                    />
                  </FormField>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <FormField id="gov-elig" label="Eligibility Criteria" required>
                      <Textarea
                        id="gov-elig"
                        rows={2}
                        value={govEligibility}
                        onChange={(e) => setGovEligibility(e.target.value)}
                        required
                      />
                    </FormField>
                    <FormField id="gov-ben" label="Key Benefits" required>
                      <Textarea
                        id="gov-ben"
                        rows={2}
                        value={govBenefits}
                        onChange={(e) => setGovBenefits(e.target.value)}
                        required
                      />
                    </FormField>
                  </div>

                  <FormField id="gov-proc" label="Application Procedure" required>
                    <Textarea
                      id="gov-proc"
                      rows={2}
                      value={govProcedure}
                      onChange={(e) => setGovProcedure(e.target.value)}
                      placeholder="Step-by-step official application workflow and portal..."
                      required
                    />
                  </FormField>
                </>
              ) : null}

              {mode === 'developers' ? (
                <>
                  <div className="grid gap-4 sm:grid-cols-3">
                    <FormField id="dev-name" label="Entry / Project / Event Name" required>
                      <Input
                        id="dev-name"
                        value={devName}
                        onChange={(e) => {
                          setDevName(e.target.value);
                          if (!editingId) setSlug(slugifyText(e.target.value));
                        }}
                        required
                      />
                    </FormField>
                    <FormField id="dev-type" label="Developer Hub Type" required>
                      <Select
                        id="dev-type"
                        value={devType}
                        onChange={(e) => setDevType(e.target.value)}
                      >
                        {DEVELOPER_ENTRY_TYPES.map((t) => (
                          <option key={t.slug} value={t.slug}>
                            {t.label}
                          </option>
                        ))}
                      </Select>
                    </FormField>
                    <FormField id="dev-maint" label="Maintainer / Organizer" required>
                      <Input
                        id="dev-maint"
                        value={devMaintainer}
                        onChange={(e) => setDevMaintainer(e.target.value)}
                        required
                      />
                    </FormField>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-4">
                    <FormField id="dev-lang" label="Language / Stack">
                      <Input
                        id="dev-lang"
                        value={devLanguage}
                        onChange={(e) => setDevLanguage(e.target.value)}
                        placeholder="TypeScript / Rust / Python"
                      />
                    </FormField>
                    <FormField id="dev-lic" label="License">
                      <Input
                        id="dev-lic"
                        value={devLicense}
                        onChange={(e) => setDevLicense(e.target.value)}
                      />
                    </FormField>
                    <FormField id="dev-tag" label="Ecosystem Tag">
                      <Input
                        id="dev-tag"
                        value={devTag}
                        onChange={(e) => setDevTag(e.target.value)}
                        placeholder="DPI / Agentic AI / Cloud"
                      />
                    </FormField>
                    <FormField id="dev-rel" label="Version / Event Date">
                      <Input
                        id="dev-rel"
                        value={devReleaseLabel}
                        onChange={(e) => setDevReleaseLabel(e.target.value)}
                        placeholder="v2.1.0 or Jan 18–20, 2027"
                      />
                    </FormField>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-3">
                    <FormField id="dev-repo" label="GitHub / Repo URL">
                      <Input
                        id="dev-repo"
                        value={devRepoUrl}
                        onChange={(e) => setDevRepoUrl(e.target.value)}
                        placeholder="https://github.com/..."
                      />
                    </FormField>
                    <FormField id="dev-home" label="Official Docs / Event URL">
                      <Input
                        id="dev-home"
                        value={devHomeUrl}
                        onChange={(e) => setDevHomeUrl(e.target.value)}
                        placeholder="https://..."
                      />
                    </FormField>
                    <FormField id="dev-stars" label="Stars / Metric Snapshot">
                      <Input
                        id="dev-stars"
                        type="number"
                        min="0"
                        value={devStars}
                        onChange={(e) => setDevStars(e.target.value)}
                      />
                    </FormField>
                  </div>

                  <FormField id="dev-sum" label="Technical Summary" required>
                    <Textarea
                      id="dev-sum"
                      rows={3}
                      value={devSummary}
                      onChange={(e) => setDevSummary(e.target.value)}
                      required
                    />
                  </FormField>
                </>
              ) : null}

              {mode === 'upcoming' ? (
                <>
                  <div className="grid gap-4 sm:grid-cols-3">
                    <FormField id="lnch-title" label="Launch / Announcement Title" required>
                      <Input
                        id="lnch-title"
                        value={lTitle}
                        onChange={(e) => {
                          setLTitle(e.target.value);
                          if (!editingId) setSlug(slugifyText(e.target.value));
                        }}
                        required
                      />
                    </FormField>
                    <FormField id="lnch-type" label="Launch Category" required>
                      <Select
                        id="lnch-type"
                        value={lType}
                        onChange={(e) => setLType(e.target.value)}
                      >
                        {UPCOMING_LAUNCH_TYPES.map((t) => (
                          <option key={t.slug} value={t.slug}>
                            {t.label}
                          </option>
                        ))}
                      </Select>
                    </FormField>
                    <FormField id="lnch-org" label="Organization / OEM" required>
                      <Input
                        id="lnch-org"
                        value={lOrg}
                        onChange={(e) => setLOrg(e.target.value)}
                        required
                      />
                    </FormField>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-4">
                    <FormField id="lnch-status" label="Current Launch Status" required>
                      <Select
                        id="lnch-status"
                        value={lStatus}
                        onChange={(e) => setLStatus(e.target.value as LaunchStatus)}
                      >
                        <option value="announced">Announced</option>
                        <option value="in_progress">In Progress</option>
                        <option value="launched">Launched</option>
                        <option value="delayed">Delayed</option>
                      </Select>
                    </FormField>
                    <FormField id="lnch-win" label="Expected Window / Date">
                      <Input
                        id="lnch-win"
                        value={lWindow}
                        onChange={(e) => setLWindow(e.target.value)}
                        placeholder="Q1 2027"
                      />
                    </FormField>
                    <FormField id="lnch-src-name" label="Official Source Name" required>
                      <Input
                        id="lnch-src-name"
                        value={lSourceName}
                        onChange={(e) => setLSourceName(e.target.value)}
                        placeholder="BIS Certification / Press Note"
                        required
                      />
                    </FormField>
                    <FormField id="lnch-src-url" label="Official Source URL">
                      <Input
                        id="lnch-src-url"
                        value={lRefUrl}
                        onChange={(e) => setLRefUrl(e.target.value)}
                        placeholder="https://..."
                      />
                    </FormField>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <FormField id="lnch-reg" label="Target Region / Market">
                      <Input
                        id="lnch-reg"
                        value={lRegion}
                        onChange={(e) => setLRegion(e.target.value)}
                      />
                    </FormField>
                    <FormField id="lnch-slug" label="URL Slug">
                      <Input
                        id="lnch-slug"
                        value={slug}
                        onChange={(e) => setSlug(slugifyText(e.target.value))}
                      />
                    </FormField>
                  </div>

                  <FormField id="lnch-sum" label="Confirmed Announcement Summary" required>
                    <Textarea
                      id="lnch-sum"
                      rows={3}
                      value={lSummary}
                      onChange={(e) => setLSummary(e.target.value)}
                      required
                    />
                  </FormField>
                </>
              ) : null}

              {/* Shared Review, Verification & Scheduling Controls */}
              <div className="grid gap-4 border-t border-[var(--rp-border-subtle)] pt-4 sm:grid-cols-3 sm:items-end">
                <FormField id="mod-lifecycle" label="Workflow Status">
                  <Select
                    id="mod-lifecycle"
                    value={status}
                    onChange={(e) => setStatus(e.target.value as PublishStatus)}
                  >
                    <option value="draft">Draft</option>
                    <option value="in_review">Pending Review</option>
                    {canPublish ? <option value="scheduled">Scheduled</option> : null}
                    {canPublish ? <option value="published">Published</option> : null}
                    {canPublish ? <option value="archived">Archived</option> : null}
                  </Select>
                </FormField>

                <FormField id="mod-schedule" label="Schedule Date & Time (If Scheduled)">
                  <Input
                    id="mod-schedule"
                    type="datetime-local"
                    disabled={status !== 'scheduled'}
                    value={scheduledLocal}
                    onChange={(e) => setScheduledLocal(e.target.value)}
                  />
                </FormField>

                <label className="flex items-start gap-2 rounded-md border border-[var(--rp-border-subtle)] bg-[var(--rp-bg-canvas)] p-2.5 text-xs text-[var(--rp-text-primary)]">
                  <input
                    type="checkbox"
                    checked={isVerified}
                    onChange={(e) => setIsVerified(e.target.checked)}
                    className="mt-0.5"
                  />
                  <span>
                    <strong>Verified Official Source</strong> (required before scheduling or
                    publishing; unverified claims stay private)
                  </span>
                </label>
              </div>

              <div className="flex items-center gap-2">
                <Button type="submit" variant="primary" size="sm" loading={saving}>
                  {editingId ? 'Save Changes' : 'Save Entry'}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    resetForm();
                    setFormOpen(false);
                  }}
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
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search entries by title, department, maintainer, category, or source..."
        />
        <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="all">All Statuses</option>
          <option value="published">Published</option>
          <option value="scheduled">Scheduled</option>
          <option value="in_review">Pending Review</option>
          <option value="draft">Draft</option>
          <option value="archived">Archived</option>
        </Select>
      </div>

      <BulkActionBar
        section={mode}
        selectedIds={selectedIds}
        canPublish={canPublish}
        onClear={() => setSelectedIds([])}
        onCompleted={async (fb) => {
          setFeedback(fb);
          if (fb.type === 'success') await reloadRows();
        }}
      />

      <Card>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--rp-border-subtle)] font-mono text-[11px] text-[var(--rp-text-muted)] uppercase">
                <th className="w-10 px-4 py-3">
                  <input
                    type="checkbox"
                    aria-label="Select all visible entries"
                    checked={
                      visibleRows.length > 0 &&
                      visibleRows.every((r) => selectedIds.includes(r.id))
                    }
                    onChange={(e) =>
                      setSelectedIds(e.target.checked ? visibleRows.map((r) => r.id) : [])
                    }
                  />
                </th>
                <th className="px-4 py-3">Entry</th>
                <th className="px-4 py-3">Verified</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--rp-border-subtle)]">
              {visibleRows.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-sm text-[var(--rp-text-muted)]">
                    No records found in PostgreSQL for this module yet.
                  </td>
                </tr>
              ) : (
                visibleRows.map((row) => {
                  const displayTitle = String(row.title ?? row.name ?? row.slug);
                  const subtitle =
                    mode === 'government'
                      ? `${row.ministry ?? ''} · ${row.scheme_category ?? ''}`
                      : mode === 'developers'
                        ? `${row.maintainer ?? ''} · ${row.entry_type ?? ''}`
                        : `${row.organization ?? ''} · ${row.launch_type ?? ''} (${row.launch_status ?? ''})`;

                  return (
                    <tr key={row.id}>
                      <td className="px-4 py-3">
                        <input
                          type="checkbox"
                          aria-label={`Select ${displayTitle}`}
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
                      <td className="px-4 py-3">
                        <p className="font-medium text-[var(--rp-text-primary)]">{displayTitle}</p>
                        <p className="text-xs text-[var(--rp-text-muted)]">{subtitle}</p>
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={row.is_verified ? 'positive' : 'warning'}>
                          {row.is_verified ? 'Verified' : 'Unverified'}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={STATUS_BADGE[row.status] ?? 'neutral'}>{row.status}</Badge>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex flex-wrap gap-1.5">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => openEditRow(row)}
                          >
                            Edit
                          </Button>
                          {canPublish && row.status !== 'published' ? (
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() =>
                                setConfirmState({
                                  open: true,
                                  title: 'Publish verified announcement?',
                                  description: `Publish "${displayTitle}" immediately to the public REDIC PULSE feed.`,
                                  confirmLabel: 'Publish',
                                  destructive: false,
                                  onConfirm: async () => {
                                    await apiRequest(meta.apiEndpoint, {
                                      method: 'PATCH',
                                      body: buildPayloadFromForm('published', row),
                                    });
                                    await reloadRows();
                                    setFeedback({
                                      type: 'success',
                                      text: `Published "${displayTitle}".`,
                                    });
                                  },
                                })
                              }
                            >
                              Publish
                            </Button>
                          ) : null}
                          {canPublish ? (
                            <Button
                              type="button"
                              variant="danger"
                              size="sm"
                              onClick={() =>
                                setConfirmState({
                                  open: true,
                                  title: 'Delete entry permanently?',
                                  description: `Delete "${displayTitle}" permanently from PostgreSQL.`,
                                  confirmLabel: 'Delete',
                                  destructive: true,
                                  onConfirm: async () => {
                                    await apiRequest(`${meta.apiEndpoint}?id=${row.id}`, {
                                      method: 'DELETE',
                                    });
                                    await reloadRows();
                                    setFeedback({
                                      type: 'success',
                                      text: `Deleted "${displayTitle}".`,
                                    });
                                  },
                                })
                              }
                            >
                              Delete
                            </Button>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  );
                })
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
        onConfirm={async () => {
          if (!confirmState) return;
          setConfirmLoading(true);
          try {
            await confirmState.onConfirm();
          } catch (error) {
            setFeedback({
              type: 'error',
              text: error instanceof Error ? error.message : 'Action failed.',
            });
          } finally {
            setConfirmLoading(false);
            setConfirmState(null);
          }
        }}
        onCancel={() => setConfirmState(null)}
      />
    </div>
  );
}
