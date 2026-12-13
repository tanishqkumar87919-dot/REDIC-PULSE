import type { MarketDirection } from '@/components/cards/MarketCard';
import {
  CANONICAL_MARKET_INSTRUMENTS,
  formatMarketNumericValue,
  type CanonicalMarketInstrument,
} from '@/lib/markets/provider';
import type { MarketUpdateItem } from '@/types/content';

export type LiveChartRange = '5d' | '1mo' | '3mo';

export interface ObservedRatePoint {
  timestampIso: string;
  label: string;
  value: number;
}

export interface PredictedRatePoint {
  timestampIso: string;
  label: string;
  projected: number;
  upperBand: number;
  lowerBand: number;
}

export interface RateForecastMetrics {
  horizonLabel: string;
  currentValue: number;
  targetValue: number;
  targetLow: number;
  targetHigh: number;
  projectedDeltaPct: number;
  dailyVolatilityPct: number;
  annualizedVolatilityPct: number;
  rSquared: number;
  biasLabel: 'Bullish Slope' | 'Bearish Slope' | 'Range-Bound';
}

export interface LiveMarketSeriesPayload {
  symbol: string;
  name: string;
  exchange: string;
  assetClass: string;
  currency: string;
  range: LiveChartRange;
  sourceName: string;
  dataStatus: 'live' | 'delayed' | 'unavailable';
  delayMinutes: number;
  fetchedAtIso: string;
  lastRecordedIso: string;
  currentValue: number | null;
  valueLabel: string;
  previousClose: number | null;
  changePercent: number;
  deltaLabel: string;
  direction: MarketDirection;
  observed: ObservedRatePoint[];
  forecast: PredictedRatePoint[];
  metrics: RateForecastMetrics | null;
}

const YAHOO_SYMBOL_MAP: Record<string, string> = {
  'NIFTY 50': '^NSEI',
  SENSEX: '^BSESN',
  'BANK NIFTY': '^NSEBANK',
  GOLD: 'GC=F',
  SILVER: 'SI=F',
  'USD/INR': 'INR=X',
};

function formatSeriesAxisLabel(epochSec: number, range: LiveChartRange): string {
  const date = new Date(epochSec * 1000);
  if (Number.isNaN(date.getTime())) return '';
  if (range === '5d') {
    return date.toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
      timeZone: 'Asia/Kolkata',
    });
  }
  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    timeZone: 'Asia/Kolkata',
  });
}

function formatFutureAxisLabel(baseDate: Date, stepIdx: number, range: LiveChartRange): string {
  const future = new Date(baseDate.getTime());
  if (range === '5d') {
    future.setHours(future.getHours() + stepIdx * 4);
    return future.toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
      timeZone: 'Asia/Kolkata',
    });
  }
  future.setDate(future.getDate() + stepIdx);
  return future.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    timeZone: 'Asia/Kolkata',
  });
}

/**
 * Computes an empirical rate forecast corridor from real observed market closes:
 * - Ordinary Least Squares (OLS) regression slope + R-squared fit over the lookback window
 * - Damped step momentum blended with OLS trend anchored continuously at last close
 * - Volatility cone (±1.28 * sigma * sqrt(t)) derived from realized step returns
 *
 * Returns null if fewer than 4 real observed points are present.
 */
export function computeRateForecastModel(
  observed: readonly ObservedRatePoint[],
  range: LiveChartRange
): {
  forecast: PredictedRatePoint[];
  metrics: RateForecastMetrics | null;
} {
  if (observed.length < 4) {
    return { forecast: [], metrics: null };
  }

  const values = observed.map((p) => p.value);
  const n = values.length;
  const lastVal = values[n - 1]!;
  const lastDate = new Date(observed[n - 1]!.timestampIso);
  const safeBaseDate = Number.isNaN(lastDate.getTime()) ? new Date() : lastDate;

  // OLS Linear Regression: y = a + b*x for x in [0 .. n-1]
  let sumX = 0;
  let sumY = 0;
  let sumXY = 0;
  let sumXX = 0;
  for (let i = 0; i < n; i++) {
    sumX += i;
    sumY += values[i]!;
    sumXY += i * values[i]!;
    sumXX += i * i;
  }
  const meanX = sumX / n;
  const meanY = sumY / n;
  const denom = sumXX - n * meanX * meanX;
  const slope = Math.abs(denom) > 1e-12 ? (sumXY - n * meanX * meanY) / denom : 0;
  const intercept = meanY - slope * meanX;

  let ssRes = 0;
  let ssTot = 0;
  for (let i = 0; i < n; i++) {
    const fitted = intercept + slope * i;
    ssRes += (values[i]! - fitted) ** 2;
    ssTot += (values[i]! - meanY) ** 2;
  }
  const rSquared = ssTot > 1e-12 ? Math.max(0, Math.min(1, 1 - ssRes / ssTot)) : 0;

  // Realized step return volatility
  const returns: number[] = [];
  for (let i = 1; i < n; i++) {
    if (values[i - 1]! > 0) {
      returns.push((values[i]! - values[i - 1]!) / values[i - 1]!);
    }
  }
  const meanRet = returns.length > 0 ? returns.reduce((a, b) => a + b, 0) / returns.length : 0;
  const variance =
    returns.length > 1
      ? returns.reduce((acc, r) => acc + (r - meanRet) ** 2, 0) / (returns.length - 1)
      : 0;
  const stepSigma = Math.sqrt(Math.max(variance, 1e-10));

  // Blend OLS step drift with short trailing EMA slope, damped gently across the horizon
  const shortLookback = Math.min(6, n - 1);
  const trailingSlope = (values[n - 1]! - values[n - 1 - shortLookback]!) / shortLookback;
  const blendedStepDrift = 0.65 * slope + 0.35 * trailingSlope;

  const horizonSteps = range === '3mo' ? 14 : range === '1mo' ? 7 : 8;
  const horizonLabel =
    range === '3mo' ? '+14 Sessions' : range === '1mo' ? '+7 Sessions' : '+32 Hours';

  const forecast: PredictedRatePoint[] = [];
  let projectedVal = lastVal;

  for (let step = 1; step <= horizonSteps; step++) {
    const damping = Math.exp(-0.04 * (step - 1));
    projectedVal = Math.max(0.0001, projectedVal + blendedStepDrift * damping);
    const bandRadius = projectedVal * stepSigma * 1.28 * Math.sqrt(step);
    const futureDate = new Date(safeBaseDate.getTime());
    if (range === '5d') {
      futureDate.setHours(futureDate.getHours() + step * 4);
    } else {
      futureDate.setDate(futureDate.getDate() + step);
    }

    forecast.push({
      timestampIso: futureDate.toISOString(),
      label: formatFutureAxisLabel(safeBaseDate, step, range),
      projected: Number(projectedVal.toFixed(4)),
      upperBand: Number((projectedVal + bandRadius).toFixed(4)),
      lowerBand: Number(Math.max(0.0001, projectedVal - bandRadius).toFixed(4)),
    });
  }

  const finalPoint = forecast[forecast.length - 1]!;
  const projectedDeltaPct = lastVal > 0 ? ((finalPoint.projected - lastVal) / lastVal) * 100 : 0;
  const stepsPerYear = range === '5d' ? 252 * 6 : 252;
  const annualizedVolatilityPct = stepSigma * Math.sqrt(stepsPerYear) * 100;
  const dailyVolatilityPct = stepSigma * 100;

  const biasLabel: RateForecastMetrics['biasLabel'] =
    projectedDeltaPct > 0.25
      ? 'Bullish Slope'
      : projectedDeltaPct < -0.25
        ? 'Bearish Slope'
        : 'Range-Bound';

  return {
    forecast,
    metrics: {
      horizonLabel,
      currentValue: lastVal,
      targetValue: finalPoint.projected,
      targetLow: finalPoint.lowerBand,
      targetHigh: finalPoint.upperBand,
      projectedDeltaPct: Number(projectedDeltaPct.toFixed(2)),
      dailyVolatilityPct: Number(dailyVolatilityPct.toFixed(2)),
      annualizedVolatilityPct: Number(annualizedVolatilityPct.toFixed(2)),
      rSquared: Number(rSquared.toFixed(2)),
      biasLabel,
    },
  };
}

function resolveInstrument(symbolInput?: string): CanonicalMarketInstrument {
  const clean = (symbolInput ?? 'USD/INR').trim().toUpperCase();
  return (
    CANONICAL_MARKET_INSTRUMENTS.find((item) => item.symbol.toUpperCase() === clean) ??
    CANONICAL_MARKET_INSTRUMENTS[CANONICAL_MARKET_INSTRUMENTS.length - 1]!
  );
}

async function fetchYahooSeriesForInstrument(
  inst: CanonicalMarketInstrument,
  range: LiveChartRange
): Promise<LiveMarketSeriesPayload | null> {
  const yahooSym = YAHOO_SYMBOL_MAP[inst.symbol];
  if (!yahooSym) return null;

  const interval = range === '5d' ? '1h' : '1d';
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(
    yahooSym
  )}?range=${encodeURIComponent(range)}&interval=${encodeURIComponent(interval)}`;

  try {
    const res = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; REDIC-PULSE/1.0)',
        Accept: 'application/json',
      },
      cache: 'no-store',
      signal: AbortSignal.timeout(4500),
    });
    if (!res.ok) return null;

    const json = (await res.json()) as {
      chart?: {
        result?: Array<{
          meta?: {
            regularMarketPrice?: number;
            chartPreviousClose?: number;
            regularMarketPreviousClose?: number;
            regularMarketChangePercent?: number;
            regularMarketTime?: number;
            exchangeName?: string;
          };
          timestamp?: number[];
          indicators?: {
            quote?: Array<{ close?: Array<number | null> }>;
          };
        }>;
      };
    };

    const result = json.chart?.result?.[0];
    if (!result) return null;

    const timestamps = result.timestamp ?? [];
    const closes = result.indicators?.quote?.[0]?.close ?? [];
    const observed: ObservedRatePoint[] = [];

    for (let i = 0; i < timestamps.length; i++) {
      const ts = timestamps[i];
      const val = closes[i];
      if (typeof ts === 'number' && typeof val === 'number' && Number.isFinite(val) && val > 0) {
        observed.push({
          timestampIso: new Date(ts * 1000).toISOString(),
          label: formatSeriesAxisLabel(ts, range),
          value: Number(val.toFixed(inst.assetClass === 'fx' ? 4 : 2)),
        });
      }
    }

    const meta = result.meta ?? {};
    const livePrice =
      typeof meta.regularMarketPrice === 'number' && Number.isFinite(meta.regularMarketPrice)
        ? meta.regularMarketPrice
        : observed[observed.length - 1]?.value ?? null;

    if (livePrice === null) return null;

    const prevClose =
      typeof meta.regularMarketPreviousClose === 'number' &&
      Number.isFinite(meta.regularMarketPreviousClose)
        ? meta.regularMarketPreviousClose
        : observed.length >= 2
          ? observed[observed.length - 2]!.value
          : typeof meta.chartPreviousClose === 'number' && Number.isFinite(meta.chartPreviousClose)
            ? meta.chartPreviousClose
            : livePrice;

    const computedPct =
      typeof meta.regularMarketChangePercent === 'number' &&
      Number.isFinite(meta.regularMarketChangePercent)
        ? meta.regularMarketChangePercent
        : prevClose > 0
          ? ((livePrice - prevClose) / prevClose) * 100
          : 0;

    // Ensure latest live price reflects at the tail of observed series for continuous prediction
    const latestEpoch =
      typeof meta.regularMarketTime === 'number'
        ? meta.regularMarketTime
        : Math.floor(Date.now() / 1000);
    if (observed.length > 0 && Math.abs(observed[observed.length - 1]!.value - livePrice) > 1e-6) {
      observed[observed.length - 1] = {
        timestampIso: new Date(latestEpoch * 1000).toISOString(),
        label: formatSeriesAxisLabel(latestEpoch, range),
        value: Number(livePrice.toFixed(inst.assetClass === 'fx' ? 4 : 2)),
      };
    }

    const { forecast, metrics } = computeRateForecastModel(observed, range);
    const direction: MarketDirection =
      computedPct > 0.005 ? 'up' : computedPct < -0.005 ? 'down' : 'flat';

    return {
      symbol: inst.symbol,
      name: inst.name,
      exchange: inst.exchange,
      assetClass: inst.assetClass,
      currency: inst.currency,
      range,
      sourceName: `Yahoo Finance Public Feed (${inst.exchange})`,
      dataStatus: 'delayed',
      delayMinutes: 15,
      fetchedAtIso: new Date().toISOString(),
      lastRecordedIso: new Date(latestEpoch * 1000).toISOString(),
      currentValue: livePrice,
      valueLabel: formatMarketNumericValue(livePrice, inst.currency, inst.assetClass),
      previousClose: prevClose,
      changePercent: Number(computedPct.toFixed(2)),
      deltaLabel: `${computedPct >= 0 ? '+' : ''}${computedPct.toFixed(2)}%`,
      direction,
      observed,
      forecast,
      metrics,
    };
  } catch {
    return null;
  }
}

async function fetchFrankfurterUsdInrSeries(
  inst: CanonicalMarketInstrument,
  range: LiveChartRange
): Promise<LiveMarketSeriesPayload | null> {
  if (inst.symbol !== 'USD/INR') return null;

  const daysBack = range === '3mo' ? 92 : range === '1mo' ? 32 : 10;
  const start = new Date();
  start.setDate(start.getDate() - daysBack);
  const startIso = start.toISOString().slice(0, 10);

  try {
    const res = await fetch(`https://api.frankfurter.dev/v1/${startIso}..?from=USD&to=INR`, {
      cache: 'no-store',
      signal: AbortSignal.timeout(4500),
    });
    if (!res.ok) return null;

    const json = (await res.json()) as {
      rates?: Record<string, { INR?: number }>;
    };
    const entries = Object.entries(json.rates ?? {}).sort(([a], [b]) => a.localeCompare(b));
    const observed: ObservedRatePoint[] = entries
      .map(([dateStr, obj]) => {
        const val = Number(obj?.INR);
        if (!Number.isFinite(val) || val <= 0) return null;
        const parsed = new Date(`${dateStr}T12:00:00Z`);
        return {
          timestampIso: parsed.toISOString(),
          label: parsed.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }),
          value: Number(val.toFixed(4)),
        };
      })
      .filter((item): item is ObservedRatePoint => item !== null);

    if (observed.length === 0) return null;

    const livePrice = observed[observed.length - 1]!.value;
    const prevClose = observed.length >= 2 ? observed[observed.length - 2]!.value : livePrice;
    const pct = prevClose > 0 ? ((livePrice - prevClose) / prevClose) * 100 : 0;
    const { forecast, metrics } = computeRateForecastModel(observed, range);

    return {
      symbol: inst.symbol,
      name: inst.name,
      exchange: 'ECB / FX',
      assetClass: inst.assetClass,
      currency: inst.currency,
      range,
      sourceName: 'ECB Reference FX (Frankfurter)',
      dataStatus: 'delayed',
      delayMinutes: 15,
      fetchedAtIso: new Date().toISOString(),
      lastRecordedIso: observed[observed.length - 1]!.timestampIso,
      currentValue: livePrice,
      valueLabel: formatMarketNumericValue(livePrice, inst.currency, inst.assetClass),
      previousClose: prevClose,
      changePercent: Number(pct.toFixed(2)),
      deltaLabel: `${pct >= 0 ? '+' : ''}${pct.toFixed(2)}%`,
      direction: pct > 0.005 ? 'up' : pct < -0.005 ? 'down' : 'flat',
      observed,
      forecast,
      metrics,
    };
  } catch {
    return null;
  }
}

export async function getLiveMarketSeries(
  symbolInput?: string,
  rangeInput?: string
): Promise<LiveMarketSeriesPayload> {
  const inst = resolveInstrument(symbolInput);
  const range: LiveChartRange =
    rangeInput === '5d' || rangeInput === '3mo' ? rangeInput : '1mo';

  const yahoo = await fetchYahooSeriesForInstrument(inst, range);
  if (yahoo) return yahoo;

  const frankfurter = await fetchFrankfurterUsdInrSeries(inst, range);
  if (frankfurter) return frankfurter;

  const nowIso = new Date().toISOString();
  return {
    symbol: inst.symbol,
    name: inst.name,
    exchange: inst.exchange,
    assetClass: inst.assetClass,
    currency: inst.currency,
    range,
    sourceName: 'Feed Unavailable (Upstream Offline / Key Unconfigured)',
    dataStatus: 'unavailable',
    delayMinutes: 0,
    fetchedAtIso: nowIso,
    lastRecordedIso: nowIso,
    currentValue: null,
    valueLabel: 'Unavailable',
    previousClose: null,
    changePercent: 0,
    deltaLabel: 'UNAVAILABLE',
    direction: 'awaiting-feed',
    observed: [],
    forecast: [],
    metrics: null,
  };
}

export async function getAllLiveBenchmarkSeries(
  range: LiveChartRange = '1mo'
): Promise<LiveMarketSeriesPayload[]> {
  return Promise.all(
    CANONICAL_MARKET_INSTRUMENTS.map((inst) => getLiveMarketSeries(inst.symbol, range))
  );
}

export function seriesPayloadToMarketItem(series: LiveMarketSeriesPayload): MarketUpdateItem {
  const hasValue = series.currentValue !== null && series.dataStatus !== 'unavailable';
  const tailObserved = series.observed.slice(-14).map((p) => p.value);
  const tailForecast = series.forecast.slice(0, 4).map((p) => p.projected);

  return {
    id: `live-${series.symbol.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
    symbol: series.symbol,
    name: series.name,
    exchange: series.exchange,
    assetClass: series.assetClass,
    valueLabel: series.valueLabel,
    deltaLabel: series.deltaLabel,
    direction: series.direction,
    currency: series.currency,
    summary: '',
    sourceName: series.sourceName,
    providerName: series.sourceName,
    dataStatus: series.dataStatus,
    delayMinutes: series.delayMinutes,
    isDailySummary: false,
    recordedAt: series.lastRecordedIso,
    hasVerifiedValue: hasValue,
    isSample: false,
    sparkline: [...tailObserved, ...tailForecast],
    projectedTargetLabel:
      series.metrics !== null
        ? formatMarketNumericValue(series.metrics.targetValue, series.currency, series.assetClass)
        : undefined,
    projectedDeltaLabel:
      series.metrics !== null
        ? `${series.metrics.projectedDeltaPct >= 0 ? '+' : ''}${series.metrics.projectedDeltaPct.toFixed(2)}%`
        : undefined,
  };
}
