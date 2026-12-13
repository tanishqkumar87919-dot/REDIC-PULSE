import { getMarketDataProviderEnv } from '@/config/env';
import type { MarketDirection } from '@/components/cards/MarketCard';
import type { MarketUpdateItem } from '@/types/content';
import type { MarketDataStatus } from '@/types/database';

export interface CanonicalMarketInstrument {
  symbol: string;
  name: string;
  exchange: string;
  assetClass: 'equity_index' | 'commodity' | 'fx';
  currency: string;
  twelveDataSymbol: string;
  alphaVantageFxPair?: { from: string; to: string };
}

export const CANONICAL_MARKET_INSTRUMENTS: readonly CanonicalMarketInstrument[] = [
  {
    symbol: 'NIFTY 50',
    name: 'NSE Nifty 50 Benchmark Index',
    exchange: 'NSE',
    assetClass: 'equity_index',
    currency: 'INR',
    twelveDataSymbol: 'NIFTY_50:NSE',
  },
  {
    symbol: 'SENSEX',
    name: 'BSE Sensex 30 Index',
    exchange: 'BSE',
    assetClass: 'equity_index',
    currency: 'INR',
    twelveDataSymbol: 'SENSEX:BSE',
  },
  {
    symbol: 'BANK NIFTY',
    name: 'NSE Nifty Bank Index',
    exchange: 'NSE',
    assetClass: 'equity_index',
    currency: 'INR',
    twelveDataSymbol: 'NIFTY_BANK:NSE',
  },
  {
    symbol: 'GOLD',
    name: 'Gold Bullion Spot',
    exchange: 'Bullion / Spot',
    assetClass: 'commodity',
    currency: 'USD',
    twelveDataSymbol: 'XAU/USD',
  },
  {
    symbol: 'SILVER',
    name: 'Silver Bullion Spot',
    exchange: 'Bullion / Spot',
    assetClass: 'commodity',
    currency: 'USD',
    twelveDataSymbol: 'XAG/USD',
  },
  {
    symbol: 'USD/INR',
    name: 'US Dollar / Indian Rupee FX',
    exchange: 'FBIL / FX',
    assetClass: 'fx',
    currency: 'INR',
    twelveDataSymbol: 'USD/INR',
    alphaVantageFxPair: { from: 'USD', to: 'INR' },
  },
] as const;

export interface LicensedQuoteRecord {
  symbol: string;
  name: string;
  exchange: string;
  assetClass: string;
  currency: string;
  currentValue: number | null;
  changeValue: number;
  changePercent: number;
  direction: MarketDirection;
  dataStatus: MarketDataStatus;
  delayMinutes: number;
  providerName: string;
  sourceName: string;
  recordedAt: string;
}

function deriveDirection(changePct: number, hasValue: boolean): MarketDirection {
  if (!hasValue) return 'awaiting-feed';
  if (changePct > 0.0001) return 'up';
  if (changePct < -0.0001) return 'down';
  return 'flat';
}

export function formatMarketNumericValue(value: number, currency: string, assetClass: string): string {
  const formatted = value.toLocaleString('en-IN', {
    minimumFractionDigits: assetClass === 'fx' ? 4 : 2,
    maximumFractionDigits: assetClass === 'fx' ? 4 : 2,
  });
  if (currency === 'USD') return `$${formatted}`;
  if (assetClass === 'fx' || assetClass === 'equity_index') return formatted;
  return `₹${formatted}`;
}

export function makeUnavailableQuote(
  inst: CanonicalMarketInstrument,
  providerName: string,
  reason: string,
  checkedAtIso: string
): LicensedQuoteRecord {
  return {
    symbol: inst.symbol,
    name: inst.name,
    exchange: inst.exchange,
    assetClass: inst.assetClass,
    currency: inst.currency,
    currentValue: null,
    changeValue: 0,
    changePercent: 0,
    direction: 'awaiting-feed',
    dataStatus: 'unavailable',
    delayMinutes: 0,
    providerName,
    sourceName: reason,
    recordedAt: checkedAtIso,
  };
}

/**
 * Strictly parses a Twelve Data `/quote` JSON response.
 * Never invents numbers if fields are missing, errored, or NaN.
 */
export function parseTwelveDataQuotePayload(
  inst: CanonicalMarketInstrument,
  payload: unknown,
  checkedAtIso: string
): LicensedQuoteRecord {
  if (!payload || typeof payload !== 'object') {
    return makeUnavailableQuote(inst, 'Twelve Data', 'Empty provider response', checkedAtIso);
  }

  const obj = payload as Record<string, unknown>;
  if (obj.status === 'error' || obj.code) {
    const msg = typeof obj.message === 'string' ? obj.message : 'Feed unavailable on current tier';
    return makeUnavailableQuote(
      inst,
      'Twelve Data',
      `Twelve Data (${msg.slice(0, 64)})`,
      checkedAtIso
    );
  }

  const rawClose = Number(obj.close ?? obj.price);
  if (!Number.isFinite(rawClose) || rawClose <= 0) {
    return makeUnavailableQuote(
      inst,
      'Twelve Data',
      'Twelve Data (Price unavailable)',
      checkedAtIso
    );
  }

  const changeVal = Number(obj.change ?? 0);
  const pctChange = Number(obj.percent_change ?? 0);
  const safeChange = Number.isFinite(changeVal) ? changeVal : 0;
  const safePct = Number.isFinite(pctChange) ? pctChange : 0;

  let recordedAt = checkedAtIso;
  if (typeof obj.datetime === 'string' && obj.datetime.trim()) {
    const parsed = new Date(obj.datetime);
    if (!Number.isNaN(parsed.getTime())) recordedAt = parsed.toISOString();
  } else if (typeof obj.timestamp === 'number' && Number.isFinite(obj.timestamp)) {
    recordedAt = new Date(obj.timestamp * 1000).toISOString();
  }

  const isMarketOpen = obj.is_market_open === true;
  return {
    symbol: inst.symbol,
    name: inst.name,
    exchange: inst.exchange,
    assetClass: inst.assetClass,
    currency: inst.currency,
    currentValue: rawClose,
    changeValue: safeChange,
    changePercent: safePct,
    direction: deriveDirection(safePct, true),
    dataStatus: isMarketOpen ? 'delayed' : 'delayed',
    delayMinutes: 15,
    providerName: 'Twelve Data',
    sourceName: `Twelve Data (${inst.exchange})`,
    recordedAt,
  };
}

/**
 * Strictly parses an Alpha Vantage `CURRENCY_EXCHANGE_RATE` response.
 */
export function parseAlphaVantageFxPayload(
  inst: CanonicalMarketInstrument,
  payload: unknown,
  checkedAtIso: string
): LicensedQuoteRecord {
  if (!payload || typeof payload !== 'object') {
    return makeUnavailableQuote(inst, 'Alpha Vantage', 'Empty Alpha Vantage response', checkedAtIso);
  }

  const obj = payload as Record<string, unknown>;
  const rateBlock = obj['Realtime Currency Exchange Rate'] as Record<string, unknown> | undefined;
  if (!rateBlock) {
    return makeUnavailableQuote(
      inst,
      'Alpha Vantage',
      'Alpha Vantage (FX quote unavailable)',
      checkedAtIso
    );
  }

  const rateNum = Number(rateBlock['5. Exchange Rate']);
  if (!Number.isFinite(rateNum) || rateNum <= 0) {
    return makeUnavailableQuote(inst, 'Alpha Vantage', 'Alpha Vantage (Invalid rate)', checkedAtIso);
  }

  let recordedAt = checkedAtIso;
  const rawRefreshed = rateBlock['6. Last Refreshed'];
  if (typeof rawRefreshed === 'string') {
    const parsed = new Date(`${rawRefreshed.replace(' ', 'T')}Z`);
    if (!Number.isNaN(parsed.getTime())) recordedAt = parsed.toISOString();
  }

  return {
    symbol: inst.symbol,
    name: inst.name,
    exchange: inst.exchange,
    assetClass: inst.assetClass,
    currency: inst.currency,
    currentValue: rateNum,
    changeValue: 0,
    changePercent: 0,
    direction: 'flat',
    dataStatus: 'delayed',
    delayMinutes: 15,
    providerName: 'Alpha Vantage',
    sourceName: 'Alpha Vantage (FX Rate)',
    recordedAt,
  };
}

/**
 * Fetches live/delayed quotes from configured licensed API credentials.
 * Never fabricates fallback prices when API keys are missing or unavailable.
 */
export async function fetchLicensedProviderQuotes(): Promise<{
  quotes: LicensedQuoteRecord[];
  configuredProviderName: string | null;
  checkedAtIso: string;
}> {
  const checkedAtIso = new Date().toISOString();
  const { twelveDataApiKey, alphaVantageApiKey, configuredProviderName } =
    getMarketDataProviderEnv();

  if (!twelveDataApiKey && !alphaVantageApiKey) {
    return {
      configuredProviderName: null,
      checkedAtIso,
      quotes: CANONICAL_MARKET_INSTRUMENTS.map((inst) =>
        makeUnavailableQuote(
          inst,
          'Licensed Provider Unconfigured',
          'Unavailable (Configure TWELVE_DATA_API_KEY or ALPHA_VANTAGE_API_KEY)',
          checkedAtIso
        )
      ),
    };
  }

  const quotes = await Promise.all(
    CANONICAL_MARKET_INSTRUMENTS.map(async (inst) => {
      if (twelveDataApiKey) {
        try {
          const url = `https://api.twelvedata.com/quote?symbol=${encodeURIComponent(
            inst.twelveDataSymbol
          )}&apikey=${encodeURIComponent(twelveDataApiKey)}`;
          const res = await fetch(url, {
            cache: 'no-store',
            signal: AbortSignal.timeout(5000),
          });
          if (!res.ok) {
            return makeUnavailableQuote(
              inst,
              'Twelve Data',
              `Twelve Data HTTP ${res.status}`,
              checkedAtIso
            );
          }
          const json = await res.json();
          return parseTwelveDataQuotePayload(inst, json, checkedAtIso);
        } catch {
          return makeUnavailableQuote(
            inst,
            'Twelve Data',
            'Twelve Data request timed out',
            checkedAtIso
          );
        }
      }

      if (alphaVantageApiKey && inst.alphaVantageFxPair) {
        try {
          const url = `https://www.alphavantage.co/query?function=CURRENCY_EXCHANGE_RATE&from_currency=${encodeURIComponent(
            inst.alphaVantageFxPair.from
          )}&to_currency=${encodeURIComponent(
            inst.alphaVantageFxPair.to
          )}&apikey=${encodeURIComponent(alphaVantageApiKey)}`;
          const res = await fetch(url, {
            cache: 'no-store',
            signal: AbortSignal.timeout(5000),
          });
          if (!res.ok) {
            return makeUnavailableQuote(
              inst,
              'Alpha Vantage',
              `Alpha Vantage HTTP ${res.status}`,
              checkedAtIso
            );
          }
          const json = await res.json();
          return parseAlphaVantageFxPayload(inst, json, checkedAtIso);
        } catch {
          return makeUnavailableQuote(
            inst,
            'Alpha Vantage',
            'Alpha Vantage request timed out',
            checkedAtIso
          );
        }
      }

      return makeUnavailableQuote(
        inst,
        'Alpha Vantage',
        `${inst.symbol} requires Twelve Data / NSE-BSE licensed feed`,
        checkedAtIso
      );
    })
  );

  return {
    quotes,
    configuredProviderName,
    checkedAtIso,
  };
}

export function licensedQuoteToMarketItem(
  quote: LicensedQuoteRecord,
  idPrefix = 'provider',
  isSample = false
): MarketUpdateItem {
  const hasValue = quote.currentValue !== null && quote.dataStatus !== 'unavailable';
  const valueLabel = hasValue
    ? formatMarketNumericValue(quote.currentValue!, quote.currency, quote.assetClass)
    : 'Unavailable';

  const deltaLabel = !hasValue
    ? 'UNAVAILABLE'
    : `${quote.changePercent >= 0 ? '+' : ''}${quote.changePercent.toFixed(2)}%`;

  return {
    id: `${idPrefix}-${quote.symbol.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
    symbol: quote.symbol,
    name: quote.name,
    exchange: quote.exchange,
    assetClass: quote.assetClass,
    valueLabel,
    deltaLabel,
    direction: hasValue ? quote.direction : 'awaiting-feed',
    currency: quote.currency,
    summary: '',
    sourceName: quote.sourceName,
    providerName: quote.providerName,
    dataStatus: quote.dataStatus,
    delayMinutes: quote.delayMinutes,
    isDailySummary: false,
    recordedAt: quote.recordedAt,
    hasVerifiedValue: hasValue,
    isSample,
  };
}
