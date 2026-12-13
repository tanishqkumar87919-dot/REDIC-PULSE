import { BadRequestError, ForbiddenError } from '@/lib/api/errors';
import { canPublishContent, type PlatformRoleSlug } from '@/lib/auth/rbac';
import { slugifyText } from '@/lib/cms/validation';
import type {
  IpoStatus,
  MarketDataStatus,
  MarketDirection,
  PublishStatus,
} from '@/types/database';

export interface MarketUpdateMutationInput {
  id?: string;
  symbol?: string;
  name?: string;
  exchange?: string;
  assetClass?: string;
  currentValue?: string | number | null;
  changeValue?: string | number | null;
  changePercent?: string | number | null;
  direction?: MarketDirection;
  currency?: string;
  summary?: string | null;
  sourceName?: string;
  providerName?: string;
  dataStatus?: MarketDataStatus;
  delayMinutes?: string | number;
  isDailySummary?: boolean;
  recordedAt?: string | null;
  status?: string;
}

export interface ValidatedMarketUpdatePayload {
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
  published_at: string | null;
}

const VALID_MARKET_DATA_STATUS = new Set<MarketDataStatus>(['live', 'delayed', 'unavailable']);
const VALID_IPO_STATUS = new Set<IpoStatus>(['upcoming', 'open', 'closed', 'listed', 'withdrawn']);
const VALID_PUBLISH = new Set<PublishStatus>(['draft', 'in_review', 'scheduled', 'published', 'archived']);

export function validateMarketUpdateInput(
  input: MarketUpdateMutationInput,
  options: { actorRole: PlatformRoleSlug; existingPublishedAt?: string | null }
): ValidatedMarketUpdatePayload {
  const symbol = input.symbol?.trim().toUpperCase() ?? '';
  const name = input.name?.trim() ?? '';
  const exchange = input.exchange?.trim() ?? '';
  const sourceName = input.sourceName?.trim() ?? '';
  const providerName = input.providerName?.trim() || sourceName || 'Licensed Feed';

  if (!symbol || !name || !exchange || !sourceName) {
    throw new BadRequestError('Symbol, instrument name, exchange, and source attribution are required.');
  }

  const dataStatus = (input.dataStatus ?? 'delayed') as MarketDataStatus;
  if (!VALID_MARKET_DATA_STATUS.has(dataStatus)) {
    throw new BadRequestError(`Unsupported market data status "${input.dataStatus}".`);
  }

  const status = (input.status?.trim() || 'draft') as PublishStatus;
  if (!VALID_PUBLISH.has(status)) {
    throw new BadRequestError(`Unsupported lifecycle status "${input.status}".`);
  }
  if (
    (status === 'published' || status === 'archived' || status === 'scheduled') &&
    !canPublishContent(options.actorRole)
  ) {
    throw new ForbiddenError('Only editors and admins may publish, schedule, or archive market updates.');
  }

  const isDailySummary = Boolean(input.isDailySummary);

  // Strict anti-fabrication rule: "unavailable" rows MUST store NULL current_value.
  let currentValue: number | null = null;
  if (dataStatus !== 'unavailable') {
    const raw =
      input.currentValue === '' || input.currentValue === undefined || input.currentValue === null
        ? null
        : Number(input.currentValue);
    if (raw !== null) {
      if (!Number.isFinite(raw) || raw < 0) {
        throw new BadRequestError('Numeric market value must be a valid non-negative number.');
      }
      currentValue = raw;
    } else if (!isDailySummary) {
      throw new BadRequestError(
        'A verified numeric quote is required when data status is Live or Delayed. Choose "unavailable" if no verified quote is available.'
      );
    }
  }

  const changeVal = Number(input.changeValue ?? 0);
  const changePct = Number(input.changePercent ?? 0);
  if (!Number.isFinite(changeVal) || !Number.isFinite(changePct)) {
    throw new BadRequestError('Change value and percentage must be finite numbers.');
  }

  const delayMinutes = Math.max(0, Math.round(Number(input.delayMinutes ?? (dataStatus === 'live' ? 0 : 15))));
  if (!Number.isFinite(delayMinutes)) {
    throw new BadRequestError('Delay minutes must be a valid integer.');
  }

  let direction: MarketDirection = input.direction ?? 'flat';
  if (direction !== 'up' && direction !== 'down' && direction !== 'flat') {
    direction = changePct > 0 ? 'up' : changePct < 0 ? 'down' : 'flat';
  }

  let recordedAt = new Date().toISOString();
  if (input.recordedAt?.trim()) {
    const parsed = new Date(input.recordedAt);
    if (Number.isNaN(parsed.getTime())) {
      throw new BadRequestError('Invalid market telemetry timestamp.');
    }
    recordedAt = parsed.toISOString();
  }

  const summary = input.summary?.trim() || null;
  if (isDailySummary && (!summary || summary.length < 15)) {
    throw new BadRequestError('Daily market summary records require at least 15 characters of summary text.');
  }

  return {
    symbol,
    name,
    exchange,
    asset_class: input.assetClass?.trim() || (isDailySummary ? 'daily_summary' : 'equity_index'),
    current_value: currentValue,
    change_value: dataStatus === 'unavailable' ? 0 : changeVal,
    change_percent: dataStatus === 'unavailable' ? 0 : changePct,
    direction: dataStatus === 'unavailable' ? 'flat' : direction,
    currency: input.currency?.trim().toUpperCase() || 'INR',
    summary,
    source_name: sourceName,
    provider_name: providerName,
    data_status: dataStatus,
    delay_minutes: dataStatus === 'unavailable' ? 0 : delayMinutes,
    is_daily_summary: isDailySummary,
    recorded_at: recordedAt,
    status,
    published_at:
      status === 'published' ? options.existingPublishedAt || new Date().toISOString() : null,
  };
}

export interface IpoMutationInput {
  id?: string;
  companyName?: string;
  slug?: string;
  exchange?: string;
  sector?: string;
  ipoStatus?: IpoStatus;
  priceBandMin?: string | number | null;
  priceBandMax?: string | number | null;
  lotSize?: string | number | null;
  issueSizeCrores?: string | number | null;
  subscriptionTimes?: string | number | null;
  openDate?: string | null;
  closeDate?: string | null;
  listingDate?: string | null;
  notes?: string | null;
  status?: string;
}

export function validateIpoAnnouncementInput(
  input: IpoMutationInput,
  options: { actorRole: PlatformRoleSlug; existingPublishedAt?: string | null }
) {
  const companyName = input.companyName?.trim() ?? '';
  const sector = input.sector?.trim() ?? '';
  const slug = slugifyText(input.slug?.trim() || companyName);

  if (companyName.length < 3 || !sector || !slug) {
    throw new BadRequestError('Company name (min 3 chars), sector, and slug are required for IPO filings.');
  }

  const ipoStatus = (input.ipoStatus ?? 'upcoming') as IpoStatus;
  if (!VALID_IPO_STATUS.has(ipoStatus)) {
    throw new BadRequestError(`Unsupported IPO status "${input.ipoStatus}".`);
  }

  const status = (input.status?.trim() || 'draft') as PublishStatus;
  if (!VALID_PUBLISH.has(status)) {
    throw new BadRequestError(`Unsupported publish status "${input.status}".`);
  }
  if (
    (status === 'published' || status === 'archived' || status === 'scheduled') &&
    !canPublishContent(options.actorRole)
  ) {
    throw new ForbiddenError('Only editors and admins may publish, schedule, or archive IPO entries.');
  }

  const parseOptNum = (v: string | number | null | undefined, label: string): number | null => {
    if (v === '' || v === null || v === undefined) return null;
    const n = Number(v);
    if (!Number.isFinite(n) || n < 0) {
      throw new BadRequestError(`${label} must be a non-negative number.`);
    }
    return n;
  };

  const priceBandMin = parseOptNum(input.priceBandMin, 'Price band min');
  const priceBandMax = parseOptNum(input.priceBandMax, 'Price band max');
  if (priceBandMin !== null && priceBandMax !== null && priceBandMax < priceBandMin) {
    throw new BadRequestError('Price band max cannot be lower than price band min.');
  }

  const lotSizeRaw = parseOptNum(input.lotSize, 'Lot size');
  const lotSize = lotSizeRaw !== null ? Math.max(1, Math.round(lotSizeRaw)) : null;

  return {
    company_name: companyName,
    slug,
    exchange: input.exchange?.trim() || 'NSE / BSE',
    sector,
    ipo_status: ipoStatus,
    price_band_min: priceBandMin,
    price_band_max: priceBandMax,
    lot_size: lotSize,
    issue_size_crores: parseOptNum(input.issueSizeCrores, 'Issue size (Crores)'),
    subscription_times: parseOptNum(input.subscriptionTimes, 'Subscription multiple'),
    open_date: input.openDate?.trim() || null,
    close_date: input.closeDate?.trim() || null,
    listing_date: input.listingDate?.trim() || null,
    notes: input.notes?.trim() || null,
    status,
    published_at:
      status === 'published' ? options.existingPublishedAt || new Date().toISOString() : null,
  };
}
