'use client';

import { useMemo, useState, type FormEvent } from 'react';
import { ConfirmDialog } from '@/components/admin/ConfirmDialog';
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
import { CANONICAL_MARKET_INSTRUMENTS } from '@/lib/markets/provider';
import type {
  IpoStatus,
  MarketDataStatus,
  MarketDirection,
  PublishStatus,
} from '@/types/database';

export interface AdminMarketUpdateRow {
  id: string;
  symbol: string;
  name: string;
  exchange: string;
  asset_class: string;
  current_value: number | null;
  change_value: number;
  change_percent: number;
  direction: MarketDirection;
  currency: string;
  summary: string | null;
  source_name: string;
  provider_name: string;
  data_status: MarketDataStatus;
  delay_minutes: number;
  is_daily_summary: boolean;
  recorded_at: string;
  status: PublishStatus;
}

export interface AdminIpoRow {
  id: string;
  company_name: string;
  slug: string;
  exchange: string;
  sector: string;
  ipo_status: IpoStatus;
  price_band_min: number | null;
  price_band_max: number | null;
  lot_size: number | null;
  issue_size_crores: number | null;
  subscription_times: number | null;
  open_date: string | null;
  close_date: string | null;
  listing_date: string | null;
  notes: string | null;
  status: PublishStatus;
}

export interface AdminMarketArticleRow {
  id: string;
  slug: string;
  title: string;
  status: PublishStatus;
  updatedAt: string;
}

const PRESET_SYMBOLS = [
  ...CANONICAL_MARKET_INSTRUMENTS.map((i) => i.symbol),
  'DAILY MARKET SUMMARY',
];

export function MarketAdminClient({
  initialUpdates,
  initialIpos,
  analysisArticles,
  configuredProviderName,
  actorRole,
}: {
  initialUpdates: AdminMarketUpdateRow[];
  initialIpos: AdminIpoRow[];
  analysisArticles: AdminMarketArticleRow[];
  configuredProviderName: string | null;
  actorRole: PlatformRoleSlug;
}) {
  const canPublish = canPublishContent(actorRole);
  const [activeTab, setActiveTab] = useState<'quotes' | 'ipos' | 'analysis'>('quotes');

  const [updates, setUpdates] = useState<AdminMarketUpdateRow[]>(initialUpdates);
  const [ipos, setIpos] = useState<AdminIpoRow[]>(initialIpos);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );
  const [syncingProvider, setSyncingProvider] = useState(false);

  // Market Update / Daily Summary Form State
  const [editingUpdateId, setEditingUpdateId] = useState<string | null>(null);
  const [updateFormOpen, setUpdateFormOpen] = useState(false);
  const [savingUpdate, setSavingUpdate] = useState(false);
  const [mSymbol, setMSymbol] = useState('NIFTY 50');
  const [mName, setMName] = useState('NSE Nifty 50 Benchmark Index');
  const [mExchange, setMExchange] = useState('NSE');
  const [mAssetClass, setMAssetClass] = useState('equity_index');
  const [mDataStatus, setMDataStatus] = useState<MarketDataStatus>('delayed');
  const [mValue, setMValue] = useState('');
  const [mChangeVal, setMChangeVal] = useState('0');
  const [mChangePct, setMChangePct] = useState('0');
  const [mDirection, setMDirection] = useState<MarketDirection>('flat');
  const [mCurrency, setMCurrency] = useState('INR');
  const [mDelayMin, setMDelayMin] = useState('15');
  const [mProviderName, setMProviderName] = useState('Twelve Data / NSE');
  const [mSourceName, setMSourceName] = useState('NSE Market Telemetry');
  const [mIsDailySummary, setMIsDailySummary] = useState(false);
  const [mSummary, setMSummary] = useState('');
  const [mStatus, setMStatus] = useState<PublishStatus>('draft');

  // IPO Form State
  const [editingIpoId, setEditingIpoId] = useState<string | null>(null);
  const [ipoFormOpen, setIpoFormOpen] = useState(false);
  const [savingIpo, setSavingIpo] = useState(false);
  const [iCompany, setICompany] = useState('');
  const [iSlug, setISlug] = useState('');
  const [iExchange, setIExchange] = useState('NSE / BSE');
  const [iSector, setISector] = useState('');
  const [iIpoStatus, setIIpoStatus] = useState<IpoStatus>('upcoming');
  const [iMinBand, setIMinBand] = useState('');
  const [iMaxBand, setIMaxBand] = useState('');
  const [iLotSize, setILotSize] = useState('');
  const [iIssueSize, setIIssueSize] = useState('');
  const [iSubTimes, setISubTimes] = useState('');
  const [iOpenDate, setIOpenDate] = useState('');
  const [iCloseDate, setICloseDate] = useState('');
  const [iListingDate, setIListingDate] = useState('');
  const [iNotes, setINotes] = useState('');
  const [iStatus, setIStatus] = useState<PublishStatus>('draft');

  // Confirmation modal
  const [confirmState, setConfirmState] = useState<{
    open: boolean;
    title: string;
    description: string;
    confirmLabel: string;
    destructive: boolean;
    onConfirm: () => Promise<void>;
  } | null>(null);
  const [confirmLoading, setConfirmLoading] = useState(false);

  const reloadUpdates = async () => {
    const res = await apiRequest<{ updates: AdminMarketUpdateRow[] }>('/api/admin/markets/updates');
    setUpdates(res.updates);
  };

  const reloadIpos = async () => {
    const res = await apiRequest<{ ipos: AdminIpoRow[] }>('/api/admin/markets/ipos');
    setIpos(res.ipos);
  };

  const applySymbolPreset = (symbol: string) => {
    setMSymbol(symbol);
    if (symbol === 'DAILY MARKET SUMMARY') {
      setMIsDailySummary(true);
      setMName(`Daily India Market Wrap — ${new Date().toLocaleDateString('en-IN')}`);
      setMExchange('NSE / BSE / RBI');
      setMAssetClass('daily_summary');
      setMDataStatus('delayed');
      return;
    }

    const match = CANONICAL_MARKET_INSTRUMENTS.find((c) => c.symbol === symbol);
    if (match) {
      setMIsDailySummary(false);
      setMName(match.name);
      setMExchange(match.exchange);
      setMAssetClass(match.assetClass);
      setMCurrency(match.currency);
    }
  };

  const openEditUpdate = (row: AdminMarketUpdateRow) => {
    setEditingUpdateId(row.id);
    setMSymbol(row.symbol);
    setMName(row.name);
    setMExchange(row.exchange);
    setMAssetClass(row.asset_class);
    setMDataStatus(row.data_status);
    setMValue(row.current_value != null ? String(row.current_value) : '');
    setMChangeVal(String(row.change_value));
    setMChangePct(String(row.change_percent));
    setMDirection(row.direction);
    setMCurrency(row.currency);
    setMDelayMin(String(row.delay_minutes));
    setMProviderName(row.provider_name);
    setMSourceName(row.source_name);
    setMIsDailySummary(row.is_daily_summary);
    setMSummary(row.summary ?? '');
    setMStatus(row.status);
    setUpdateFormOpen(true);
  };

  const openEditIpo = (row: AdminIpoRow) => {
    setEditingIpoId(row.id);
    setICompany(row.company_name);
    setISlug(row.slug);
    setIExchange(row.exchange);
    setISector(row.sector);
    setIIpoStatus(row.ipo_status);
    setIMinBand(row.price_band_min != null ? String(row.price_band_min) : '');
    setIMaxBand(row.price_band_max != null ? String(row.price_band_max) : '');
    setILotSize(row.lot_size != null ? String(row.lot_size) : '');
    setIIssueSize(row.issue_size_crores != null ? String(row.issue_size_crores) : '');
    setISubTimes(row.subscription_times != null ? String(row.subscription_times) : '');
    setIOpenDate(row.open_date ?? '');
    setICloseDate(row.close_date ?? '');
    setIListingDate(row.listing_date ?? '');
    setINotes(row.notes ?? '');
    setIStatus(row.status);
    setIpoFormOpen(true);
  };

  const handleSyncProvider = async () => {
    setSyncingProvider(true);
    setFeedback(null);
    try {
      const res = await apiRequest<{
        configuredProviderName: string | null;
        syncedCount: number;
        syncedSymbols: string[];
        unavailableCount: number;
      }>('/api/admin/markets/sync', { method: 'POST' });

      await reloadUpdates();
      setFeedback({
        type: res.syncedCount > 0 ? 'success' : 'error',
        text: res.configuredProviderName
          ? `Provider sync (${res.configuredProviderName}): ${res.syncedCount} synced, ${res.unavailableCount} unavailable.`
          : 'No licensed provider API key configured (TWELVE_DATA_API_KEY / ALPHA_VANTAGE_API_KEY). Zero invented prices were saved.',
      });
    } catch (error) {
      setFeedback({
        type: 'error',
        text: error instanceof Error ? error.message : 'Market feed sync failed.',
      });
    } finally {
      setSyncingProvider(false);
    }
  };

  const handleSaveUpdate = async (e: FormEvent) => {
    e.preventDefault();
    setSavingUpdate(true);
    setFeedback(null);

    try {
      await apiRequest('/api/admin/markets/updates', {
        method: editingUpdateId ? 'PATCH' : 'POST',
        body: {
          ...(editingUpdateId ? { id: editingUpdateId } : {}),
          symbol: mSymbol,
          name: mName,
          exchange: mExchange,
          assetClass: mAssetClass,
          dataStatus: mDataStatus,
          currentValue: mDataStatus === 'unavailable' ? null : mValue || null,
          changeValue: mChangeVal,
          changePercent: mChangePct,
          direction: mDirection,
          currency: mCurrency,
          delayMinutes: mDelayMin,
          providerName: mProviderName,
          sourceName: mSourceName,
          isDailySummary: mIsDailySummary,
          summary: mSummary,
          status: mStatus,
        },
      });

      setUpdateFormOpen(false);
      setEditingUpdateId(null);
      await reloadUpdates();
      setFeedback({ type: 'success', text: `Saved ${mSymbol} market entry (${mStatus}).` });
    } catch (error) {
      setFeedback({
        type: 'error',
        text: error instanceof Error ? error.message : 'Unable to save market update.',
      });
    } finally {
      setSavingUpdate(false);
    }
  };

  const handleSaveIpo = async (e: FormEvent) => {
    e.preventDefault();
    setSavingIpo(true);
    setFeedback(null);

    try {
      await apiRequest('/api/admin/markets/ipos', {
        method: editingIpoId ? 'PATCH' : 'POST',
        body: {
          ...(editingIpoId ? { id: editingIpoId } : {}),
          companyName: iCompany,
          slug: iSlug || slugifyText(iCompany),
          exchange: iExchange,
          sector: iSector,
          ipoStatus: iIpoStatus,
          priceBandMin: iMinBand || null,
          priceBandMax: iMaxBand || null,
          lotSize: iLotSize || null,
          issueSizeCrores: iIssueSize || null,
          subscriptionTimes: iSubTimes || null,
          openDate: iOpenDate || null,
          closeDate: iCloseDate || null,
          listingDate: iListingDate || null,
          notes: iNotes || null,
          status: iStatus,
        },
      });

      setIpoFormOpen(false);
      setEditingIpoId(null);
      await reloadIpos();
      setFeedback({ type: 'success', text: `Saved IPO announcement "${iCompany}" (${iStatus}).` });
    } catch (error) {
      setFeedback({
        type: 'error',
        text: error instanceof Error ? error.message : 'Unable to save IPO announcement.',
      });
    } finally {
      setSavingIpo(false);
    }
  };

  const filteredUpdates = useMemo(() => {
    const q = search.trim().toLowerCase();
    return updates.filter((u) => {
      if (statusFilter !== 'all' && u.status !== statusFilter) return false;
      if (q) {
        return `${u.symbol} ${u.name} ${u.provider_name} ${u.summary ?? ''}`
          .toLowerCase()
          .includes(q);
      }
      return true;
    });
  }, [updates, search, statusFilter]);

  const filteredIpos = useMemo(() => {
    const q = search.trim().toLowerCase();
    return ipos.filter((i) => {
      if (statusFilter !== 'all' && i.status !== statusFilter) return false;
      if (q) {
        return `${i.company_name} ${i.sector} ${i.exchange}`.toLowerCase().includes(q);
      }
      return true;
    });
  }, [ipos, search, statusFilter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--rp-border-subtle)] pb-5">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="electric">04 · STOCK MARKET MODULE</Badge>
            <Badge variant={configuredProviderName ? 'positive' : 'warning'}>
              Provider: {configuredProviderName ?? 'Unconfigured (Strict Anti-Fabrication)'}
            </Badge>
          </div>
          <h1 className="font-display text-2xl font-bold tracking-[-0.02em] text-[var(--rp-text-primary)] sm:text-3xl">
            Market Snapshots, IPO Announcements &amp; Summaries
          </h1>
          <p className="text-sm text-[var(--rp-text-secondary)]">
            Manage NIFTY 50, SENSEX, BANK NIFTY, Gold &amp; Silver, USD/INR, daily market summaries, IPO pipelines, and market analysis articles.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={!canPublish}
            loading={syncingProvider}
            onClick={() => void handleSyncProvider()}
          >
            Sync Licensed Provider
          </Button>
          <Button href="/admin/articles/new?category=stock-markets" variant="primary" size="sm">
            + New Market Analysis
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

      {/* Section Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant={activeTab === 'quotes' ? 'primary' : 'secondary'}
            size="sm"
            onClick={() => setActiveTab('quotes')}
          >
            Benchmarks, Gold/Silver, FX &amp; Summaries ({updates.length})
          </Button>
          <Button
            type="button"
            variant={activeTab === 'ipos' ? 'primary' : 'secondary'}
            size="sm"
            onClick={() => setActiveTab('ipos')}
          >
            IPO Announcements ({ipos.length})
          </Button>
          <Button
            type="button"
            variant={activeTab === 'analysis' ? 'primary' : 'secondary'}
            size="sm"
            onClick={() => setActiveTab('analysis')}
          >
            Market Analysis Articles ({analysisArticles.length})
          </Button>
        </div>

        {activeTab === 'quotes' ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              setEditingUpdateId(null);
              applySymbolPreset('NIFTY 50');
              setUpdateFormOpen((prev) => !prev);
            }}
          >
            {updateFormOpen ? 'Close Market Form' : '+ Add Market Update / Summary'}
          </Button>
        ) : activeTab === 'ipos' ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              setEditingIpoId(null);
              setIpoFormOpen((prev) => !prev);
            }}
          >
            {ipoFormOpen ? 'Close IPO Form' : '+ Add IPO Announcement'}
          </Button>
        ) : null}
      </div>

      {/* Market Update / Daily Summary Form */}
      {activeTab === 'quotes' && updateFormOpen ? (
        <Card>
          <CardHeader>
            <span className="font-mono text-xs text-[var(--rp-text-muted)] uppercase">
              {editingUpdateId ? 'Edit Market Record' : 'Create Market Snapshot or Daily Summary'}
            </span>
          </CardHeader>
          <CardBody>
            <form onSubmit={handleSaveUpdate} className="space-y-4">
              <div className="flex flex-wrap gap-1.5">
                {PRESET_SYMBOLS.map((sym) => (
                  <button
                    key={sym}
                    type="button"
                    onClick={() => applySymbolPreset(sym)}
                    className="cursor-pointer rounded border border-[var(--rp-border-subtle)] bg-[var(--rp-bg-canvas)] px-2.5 py-1 font-mono text-[11px] text-[var(--rp-text-secondary)] hover:border-[var(--rp-accent)]"
                  >
                    {sym}
                  </button>
                ))}
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <FormField id="mkt-symbol" label="Symbol" required>
                  <Input
                    id="mkt-symbol"
                    value={mSymbol}
                    onChange={(e) => setMSymbol(e.target.value)}
                    required
                  />
                </FormField>
                <FormField id="mkt-name" label="Instrument / Summary Title" required>
                  <Input
                    id="mkt-name"
                    value={mName}
                    onChange={(e) => setMName(e.target.value)}
                    required
                  />
                </FormField>
                <FormField id="mkt-exchange" label="Exchange / Desk" required>
                  <Input
                    id="mkt-exchange"
                    value={mExchange}
                    onChange={(e) => setMExchange(e.target.value)}
                    required
                  />
                </FormField>
              </div>

              <div className="grid gap-4 sm:grid-cols-4">
                <FormField id="mkt-data-status" label="Data Availability" required>
                  <Select
                    id="mkt-data-status"
                    value={mDataStatus}
                    onChange={(e) => setMDataStatus(e.target.value as MarketDataStatus)}
                  >
                    <option value="delayed">Delayed (Official)</option>
                    <option value="live">Live Licensed Feed</option>
                    <option value="unavailable">Unavailable (No Price)</option>
                  </Select>
                </FormField>
                <FormField id="mkt-val" label="Verified Value (Empty if Unavailable)">
                  <Input
                    id="mkt-val"
                    type="number"
                    step="0.0001"
                    disabled={mDataStatus === 'unavailable'}
                    value={mDataStatus === 'unavailable' ? '' : mValue}
                    onChange={(e) => setMValue(e.target.value)}
                    placeholder={mDataStatus === 'unavailable' ? 'Unavailable' : 'e.g. 24500.25'}
                  />
                </FormField>
                <FormField id="mkt-pct" label="% Change">
                  <Input
                    id="mkt-pct"
                    type="number"
                    step="0.01"
                    disabled={mDataStatus === 'unavailable'}
                    value={mChangePct}
                    onChange={(e) => setMChangePct(e.target.value)}
                  />
                </FormField>
                <FormField id="mkt-delay" label="Delay (Minutes)">
                  <Input
                    id="mkt-delay"
                    type="number"
                    min="0"
                    value={mDelayMin}
                    onChange={(e) => setMDelayMin(e.target.value)}
                  />
                </FormField>
              </div>

              <div className="grid gap-4 sm:grid-cols-4">
                <FormField id="mkt-provider" label="Licensed Provider Name" required>
                  <Input
                    id="mkt-provider"
                    value={mProviderName}
                    onChange={(e) => setMProviderName(e.target.value)}
                    required
                  />
                </FormField>
                <FormField id="mkt-source" label="Exchange Attribution" required>
                  <Input
                    id="mkt-source"
                    value={mSourceName}
                    onChange={(e) => setMSourceName(e.target.value)}
                    required
                  />
                </FormField>
                <FormField id="mkt-direction" label="Direction">
                  <Select
                    id="mkt-direction"
                    value={mDirection}
                    onChange={(e) => setMDirection(e.target.value as MarketDirection)}
                  >
                    <option value="up">Up</option>
                    <option value="down">Down</option>
                    <option value="flat">Flat</option>
                  </Select>
                </FormField>
                <FormField id="mkt-status" label="Publish Status">
                  <Select
                    id="mkt-status"
                    value={mStatus}
                    onChange={(e) => setMStatus(e.target.value as PublishStatus)}
                  >
                    <option value="draft">Draft</option>
                    <option value="in_review">Pending Review</option>
                    {canPublish ? <option value="published">Published</option> : null}
                    {canPublish ? <option value="archived">Archived</option> : null}
                  </Select>
                </FormField>
              </div>

              <label className="flex items-center gap-2 text-xs text-[var(--rp-text-secondary)]">
                <input
                  type="checkbox"
                  checked={mIsDailySummary}
                  onChange={(e) => setMIsDailySummary(e.target.checked)}
                />
                Mark as Daily Market Summary Session Recap
              </label>

              <FormField id="mkt-summary" label="Market Commentary / Daily Session Summary">
                <Textarea
                  id="mkt-summary"
                  rows={3}
                  value={mSummary}
                  onChange={(e) => setMSummary(e.target.value)}
                  placeholder="Provide market session breadth, sectoral drivers, bullion/FX movements, or delay notice..."
                />
              </FormField>

              <Button type="submit" variant="primary" size="sm" loading={savingUpdate}>
                {editingUpdateId ? 'Update Market Entry' : 'Save Market Entry'}
              </Button>
            </form>
          </CardBody>
        </Card>
      ) : null}

      {/* IPO Announcement Form */}
      {activeTab === 'ipos' && ipoFormOpen ? (
        <Card>
          <CardHeader>
            <span className="font-mono text-xs text-[var(--rp-text-muted)] uppercase">
              {editingIpoId ? 'Edit IPO Announcement' : 'Create IPO Announcement'}
            </span>
          </CardHeader>
          <CardBody>
            <form onSubmit={handleSaveIpo} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-3">
                <FormField id="ipo-company" label="Company Name" required>
                  <Input
                    id="ipo-company"
                    value={iCompany}
                    onChange={(e) => {
                      setICompany(e.target.value);
                      if (!editingIpoId) setISlug(slugifyText(e.target.value));
                    }}
                    required
                  />
                </FormField>
                <FormField id="ipo-sector" label="Sector" required>
                  <Input
                    id="ipo-sector"
                    value={iSector}
                    onChange={(e) => setISector(e.target.value)}
                    placeholder="Semiconductor Packaging / Renewable Grid"
                    required
                  />
                </FormField>
                <FormField id="ipo-stage" label="IPO Lifecycle Stage">
                  <Select
                    id="ipo-stage"
                    value={iIpoStatus}
                    onChange={(e) => setIIpoStatus(e.target.value as IpoStatus)}
                  >
                    <option value="upcoming">Upcoming</option>
                    <option value="open">Open</option>
                    <option value="closed">Closed</option>
                    <option value="listed">Listed</option>
                    <option value="withdrawn">Withdrawn</option>
                  </Select>
                </FormField>
              </div>

              <div className="grid gap-4 sm:grid-cols-5">
                <FormField id="ipo-min" label="Price Min (INR)">
                  <Input
                    id="ipo-min"
                    type="number"
                    value={iMinBand}
                    onChange={(e) => setIMinBand(e.target.value)}
                  />
                </FormField>
                <FormField id="ipo-max" label="Price Max (INR)">
                  <Input
                    id="ipo-max"
                    type="number"
                    value={iMaxBand}
                    onChange={(e) => setIMaxBand(e.target.value)}
                  />
                </FormField>
                <FormField id="ipo-lot" label="Lot Size">
                  <Input
                    id="ipo-lot"
                    type="number"
                    value={iLotSize}
                    onChange={(e) => setILotSize(e.target.value)}
                  />
                </FormField>
                <FormField id="ipo-size" label="Issue Size (Cr)">
                  <Input
                    id="ipo-size"
                    type="number"
                    step="0.01"
                    value={iIssueSize}
                    onChange={(e) => setIIssueSize(e.target.value)}
                  />
                </FormField>
                <FormField id="ipo-sub" label="Subscription (x)">
                  <Input
                    id="ipo-sub"
                    type="number"
                    step="0.01"
                    value={iSubTimes}
                    onChange={(e) => setISubTimes(e.target.value)}
                  />
                </FormField>
              </div>

              <div className="grid gap-4 sm:grid-cols-4">
                <FormField id="ipo-open" label="Open Date">
                  <Input
                    id="ipo-open"
                    type="date"
                    value={iOpenDate}
                    onChange={(e) => setIOpenDate(e.target.value)}
                  />
                </FormField>
                <FormField id="ipo-close" label="Close Date">
                  <Input
                    id="ipo-close"
                    type="date"
                    value={iCloseDate}
                    onChange={(e) => setICloseDate(e.target.value)}
                  />
                </FormField>
                <FormField id="ipo-list" label="Listing Date">
                  <Input
                    id="ipo-list"
                    type="date"
                    value={iListingDate}
                    onChange={(e) => setIListingDate(e.target.value)}
                  />
                </FormField>
                <FormField id="ipo-pub" label="Publish Status">
                  <Select
                    id="ipo-pub"
                    value={iStatus}
                    onChange={(e) => setIStatus(e.target.value as PublishStatus)}
                  >
                    <option value="draft">Draft</option>
                    <option value="in_review">Pending Review</option>
                    {canPublish ? <option value="published">Published</option> : null}
                    {canPublish ? <option value="archived">Archived</option> : null}
                  </Select>
                </FormField>
              </div>

              <FormField id="ipo-notes" label="Prospectus / DRHP Notes">
                <Textarea
                  id="ipo-notes"
                  rows={2}
                  value={iNotes}
                  onChange={(e) => setINotes(e.target.value)}
                />
              </FormField>

              <Button type="submit" variant="primary" size="sm" loading={savingIpo}>
                {editingIpoId ? 'Update IPO Filing' : 'Save IPO Filing'}
              </Button>
            </form>
          </CardBody>
        </Card>
      ) : null}

      {/* Filter Bar */}
      <div className="grid gap-3 rounded-lg border border-[var(--rp-border-subtle)] bg-[var(--rp-bg-surface)] p-4 sm:grid-cols-[1fr_200px]">
        <Input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search symbols, summaries, IPOs, or market analysis..."
        />
        <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="all">All Statuses</option>
          <option value="published">Published</option>
          <option value="draft">Draft</option>
          <option value="in_review">Pending Review</option>
          <option value="archived">Archived</option>
        </Select>
      </div>

      {/* Tables */}
      {activeTab === 'quotes' ? (
        <Card>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[var(--rp-border-subtle)] font-mono text-[11px] text-[var(--rp-text-muted)] uppercase">
                  <th className="px-4 py-3">Symbol / Summary</th>
                  <th className="px-4 py-3">Value / Feed</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Recorded At</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--rp-border-subtle)]">
                {filteredUpdates.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-sm text-[var(--rp-text-muted)]">
                      No market snapshots or daily summaries recorded yet.
                    </td>
                  </tr>
                ) : (
                  filteredUpdates.map((row) => (
                    <tr key={row.id}>
                      <td className="px-4 py-3">
                        <p className="font-medium text-[var(--rp-text-primary)]">
                          {row.symbol} · {row.name}
                        </p>
                        <p className="text-xs text-[var(--rp-text-muted)]">
                          {row.is_daily_summary ? 'Daily Summary · ' : ''}
                          {row.provider_name}
                        </p>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs">
                        {row.data_status === 'unavailable' || row.current_value == null
                          ? 'Unavailable'
                          : `${row.current_value} (${row.change_percent}%)`}
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={row.status === 'published' ? 'positive' : 'warning'}>
                          {row.status}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-[var(--rp-text-muted)]">
                        {new Date(row.recorded_at).toLocaleString('en-IN')}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex gap-1.5">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => openEditUpdate(row)}
                          >
                            Edit
                          </Button>
                          {canPublish ? (
                            <Button
                              type="button"
                              variant="danger"
                              size="sm"
                              onClick={() =>
                                setConfirmState({
                                  open: true,
                                  title: 'Delete market update?',
                                  description: `Delete "${row.symbol} (${row.name})" permanently?`,
                                  confirmLabel: 'Delete',
                                  destructive: true,
                                  onConfirm: async () => {
                                    await apiRequest(`/api/admin/markets/updates?id=${row.id}`, {
                                      method: 'DELETE',
                                    });
                                    await reloadUpdates();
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
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Card>
      ) : null}

      {activeTab === 'ipos' ? (
        <Card>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[var(--rp-border-subtle)] font-mono text-[11px] text-[var(--rp-text-muted)] uppercase">
                  <th className="px-4 py-3">Company</th>
                  <th className="px-4 py-3">Stage</th>
                  <th className="px-4 py-3">Publish</th>
                  <th className="px-4 py-3">Dates</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--rp-border-subtle)]">
                {filteredIpos.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-sm text-[var(--rp-text-muted)]">
                      No IPO announcements recorded yet.
                    </td>
                  </tr>
                ) : (
                  filteredIpos.map((row) => (
                    <tr key={row.id}>
                      <td className="px-4 py-3">
                        <p className="font-medium text-[var(--rp-text-primary)]">
                          {row.company_name}
                        </p>
                        <p className="text-xs text-[var(--rp-text-muted)]">
                          {row.exchange} · {row.sector}
                        </p>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs uppercase">{row.ipo_status}</td>
                      <td className="px-4 py-3">
                        <Badge variant={row.status === 'published' ? 'positive' : 'warning'}>
                          {row.status}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-[var(--rp-text-muted)]">
                        {row.open_date ?? 'TBD'} → {row.close_date ?? 'TBD'}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex gap-1.5">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => openEditIpo(row)}
                          >
                            Edit
                          </Button>
                          {canPublish ? (
                            <Button
                              type="button"
                              variant="danger"
                              size="sm"
                              onClick={() =>
                                setConfirmState({
                                  open: true,
                                  title: 'Delete IPO record?',
                                  description: `Delete IPO announcement "${row.company_name}"?`,
                                  confirmLabel: 'Delete',
                                  destructive: true,
                                  onConfirm: async () => {
                                    await apiRequest(`/api/admin/markets/ipos?id=${row.id}`, {
                                      method: 'DELETE',
                                    });
                                    await reloadIpos();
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
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Card>
      ) : null}

      {activeTab === 'analysis' ? (
        <Card>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[var(--rp-border-subtle)] font-mono text-[11px] text-[var(--rp-text-muted)] uppercase">
                  <th className="px-4 py-3">Market Analysis Article</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--rp-border-subtle)]">
                {analysisArticles.length === 0 ? (
                  <tr>
                    <td colSpan={3} className="px-4 py-8 text-center text-sm text-[var(--rp-text-muted)]">
                      No market analysis articles yet. Click &ldquo;+ New Market Analysis&rdquo; to publish in Stock Markets.
                    </td>
                  </tr>
                ) : (
                  analysisArticles.map((art) => (
                    <tr key={art.id}>
                      <td className="px-4 py-3">
                        <p className="font-medium text-[var(--rp-text-primary)]">{art.title}</p>
                        <p className="font-mono text-xs text-[var(--rp-text-muted)]">{art.slug}</p>
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={art.status === 'published' ? 'positive' : 'warning'}>
                          {art.status}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex gap-1.5">
                          <Button href={`/admin/articles/${art.id}`} variant="outline" size="sm">
                            Edit
                          </Button>
                          <Button
                            href={`/admin/articles/${art.id}/preview`}
                            variant="ghost"
                            size="sm"
                          >
                            Preview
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
      ) : null}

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
