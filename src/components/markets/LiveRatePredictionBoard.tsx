'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Badge } from '@/components/ui/Badge';
import type {
  LiveChartRange,
  LiveMarketSeriesPayload,
} from '@/lib/markets/live-series';
import { cn } from '@/lib/utils/cn';

const SYMBOLS = ['USD/INR', 'NIFTY 50', 'SENSEX', 'BANK NIFTY', 'GOLD', 'SILVER'] as const;
const RANGES: Array<{ value: LiveChartRange; label: string }> = [
  { value: '5d', label: '5D LIVE' },
  { value: '1mo', label: '1M TREND' },
  { value: '3mo', label: '3M MACRO' },
];

function formatNumberForSymbol(val: number, assetClass: string, currency: string): string {
  const formatted = val.toLocaleString('en-IN', {
    minimumFractionDigits: assetClass === 'fx' ? 4 : 2,
    maximumFractionDigits: assetClass === 'fx' ? 4 : 2,
  });
  if (currency === 'USD') return `$${formatted}`;
  if (assetClass === 'fx' || assetClass === 'equity_index') return formatted;
  return `₹${formatted}`;
}

export function LiveRatePredictionBoard({
  initialSeriesList,
  defaultSymbol = 'USD/INR',
}: {
  initialSeriesList: LiveMarketSeriesPayload[];
  defaultSymbol?: (typeof SYMBOLS)[number];
}) {
  const initialMap = useMemo(() => {
    const map: Record<string, LiveMarketSeriesPayload> = {};
    for (const item of initialSeriesList) {
      map[`${item.symbol}::${item.range}`] = item;
    }
    return map;
  }, [initialSeriesList]);

  const [cache, setCache] = useState<Record<string, LiveMarketSeriesPayload>>(initialMap);
  const [selectedSymbol, setSelectedSymbol] = useState<string>(defaultSymbol);
  const [selectedRange, setSelectedRange] = useState<LiveChartRange>('1mo');
  const [autoRefresh, setAutoRefresh] = useState<boolean>(true);
  const [loading, setLoading] = useState<boolean>(false);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const [fetchError, setFetchError] = useState<string | null>(null);

  const cacheKey = `${selectedSymbol}::${selectedRange}`;
  const activeSeries =
    cache[cacheKey] ??
    cache[`${selectedSymbol}::1mo`] ??
    initialSeriesList[0] ??
    null;

  const loadSeries = useCallback(
    async (symbol: string, range: LiveChartRange, silent = false) => {
      if (!silent) setLoading(true);
      setFetchError(null);
      try {
        const res = await fetch(
          `/api/markets/live-series?symbol=${encodeURIComponent(symbol)}&range=${encodeURIComponent(range)}`,
          { cache: 'no-store' }
        );
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        const json = (await res.json()) as { ok?: boolean; data?: LiveMarketSeriesPayload };
        if (json?.ok && json.data) {
          const payload = json.data;
          setCache((prev) => ({
            ...prev,
            [`${payload.symbol}::${payload.range}`]: payload,
          }));
        }
      } catch (err) {
        if (!silent) {
          setFetchError(err instanceof Error ? err.message : 'Unable to refresh market stream');
        }
      } finally {
        if (!silent) setLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    if (!cache[cacheKey]) {
      void loadSeries(selectedSymbol, selectedRange, false);
    }
  }, [cache, cacheKey, loadSeries, selectedRange, selectedSymbol]);

  useEffect(() => {
    if (!autoRefresh) return;
    const id = window.setInterval(() => {
      void loadSeries(selectedSymbol, selectedRange, true);
    }, 30_000);
    return () => window.clearInterval(id);
  }, [autoRefresh, loadSeries, selectedRange, selectedSymbol]);

  // Unified timeline geometry for SVG rendering
  const chartModel = useMemo(() => {
    if (!activeSeries || activeSeries.observed.length < 2) return null;

    const observed = activeSeries.observed;
    const forecast = activeSeries.forecast;
    const allValues: number[] = [
      ...observed.map((p) => p.value),
      ...forecast.flatMap((p) => [p.projected, p.upperBand, p.lowerBand]),
    ];

    const rawMin = Math.min(...allValues);
    const rawMax = Math.max(...allValues);
    const padding = Math.max((rawMax - rawMin) * 0.14, rawMin * 0.004);
    const yMin = rawMin - padding;
    const yMax = rawMax + padding;
    const ySpan = Math.max(yMax - yMin, 1e-6);

    const width = 880;
    const height = 290;
    const padLeft = 18;
    const padRight = 76;
    const padTop = 20;
    const padBottom = 34;
    const usableW = width - padLeft - padRight;
    const usableH = height - padTop - padBottom;

    const totalCount = observed.length + forecast.length;
    const toX = (idx: number) =>
      padLeft + (idx / Math.max(1, totalCount - 1)) * usableW;
    const toY = (val: number) =>
      padTop + usableH - ((val - yMin) / ySpan) * usableH;

    const observedCoords = observed.map((p, i) => ({
      kind: 'observed' as const,
      x: toX(i),
      y: toY(p.value),
      label: p.label,
      value: p.value,
      low: p.value,
      high: p.value,
    }));

    const forecastCoords = forecast.map((p, idx) => {
      const i = observed.length + idx;
      return {
        kind: 'forecast' as const,
        x: toX(i),
        y: toY(p.projected),
        yLow: toY(p.lowerBand),
        yHigh: toY(p.upperBand),
        label: p.label,
        value: p.projected,
        low: p.lowerBand,
        high: p.upperBand,
      };
    });

    const lastObs = observedCoords[observedCoords.length - 1]!;
    const combinedPoints = [...observedCoords, ...forecastCoords];

    const observedLinePoints = observedCoords
      .map((pt) => `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`)
      .join(' ');

    const observedAreaPoints = [
      `${observedCoords[0]!.x.toFixed(1)},${(padTop + usableH).toFixed(1)}`,
      ...observedCoords.map((pt) => `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`),
      `${lastObs.x.toFixed(1)},${(padTop + usableH).toFixed(1)}`,
    ].join(' ');

    const forecastLinePoints = [lastObs, ...forecastCoords]
      .map((pt) => `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`)
      .join(' ');

    const conePolygonPoints =
      forecastCoords.length > 0
        ? [
            `${lastObs.x.toFixed(1)},${lastObs.y.toFixed(1)}`,
            ...forecastCoords.map((pt) => `${pt.x.toFixed(1)},${pt.yHigh.toFixed(1)}`),
            ...[...forecastCoords]
              .reverse()
              .map((pt) => `${pt.x.toFixed(1)},${pt.yLow.toFixed(1)}`),
          ].join(' ')
        : '';

    const yTicks = [0, 0.25, 0.5, 0.75, 1].map((t) => {
      const val = yMin + t * ySpan;
      return {
        val,
        y: toY(val),
        text: formatNumberForSymbol(val, activeSeries.assetClass, activeSeries.currency),
      };
    });

    return {
      width,
      height,
      padLeft,
      padRight,
      padTop,
      padBottom,
      usableW,
      usableH,
      observedCoords,
      forecastCoords,
      combinedPoints,
      lastObs,
      observedLinePoints,
      observedAreaPoints,
      forecastLinePoints,
      conePolygonPoints,
      yTicks,
    };
  }, [activeSeries]);

  const inspectedPoint =
    chartModel && hoverIdx !== null
      ? chartModel.combinedPoints[Math.max(0, Math.min(chartModel.combinedPoints.length - 1, hoverIdx))] ?? null
      : chartModel
        ? chartModel.forecastCoords[chartModel.forecastCoords.length - 1] ?? chartModel.lastObs
        : null;

  const isPositiveChange = (activeSeries?.changePercent ?? 0) >= 0;
  const isPositiveForecast = (activeSeries?.metrics?.projectedDeltaPct ?? 0) >= 0;

  return (
    <div
      id="rate-prediction"
      className="rounded-[2px] border-2 border-[#454541] border-t-4 border-t-[#F5C518] bg-[#171717] p-4 text-white shadow-[4px_4px_0_0_#000000] sm:p-6"
    >
      {/* Header Row: Instrument Tabs & Range/Refresh Controls */}
      <div className="flex flex-col justify-between gap-4 border-b-2 border-[#2E2E2B] pb-4 lg:flex-row lg:items-center">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 rounded-[2px] border border-[#F5C518] bg-[#F5C518] px-2 py-0.5 font-mono text-[10px] font-bold tracking-[0.1em] text-[#111111] uppercase">
              <span
                className={cn(
                  'inline-block h-1.5 w-1.5 rounded-full bg-[#111111]',
                  autoRefresh && 'animate-pulse'
                )}
              />
              LIVE RATE &amp; INDEX PREDICTION
            </span>
            <span className="font-mono text-[11px] text-[#B8B5AC]">
              {activeSeries?.name ?? selectedSymbol} ({activeSeries?.exchange ?? 'NSE'})
            </span>
          </div>

          {/* Instrument Tabs */}
          <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Select market instrument for rate prediction">
            {SYMBOLS.map((sym) => {
              const active = selectedSymbol === sym;
              return (
                <button
                  key={sym}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setHoverIdx(null);
                    setSelectedSymbol(sym);
                  }}
                  className={cn(
                    'cursor-pointer rounded-[2px] border-2 px-2.5 py-1 font-mono text-[11px] font-semibold transition-colors',
                    active
                      ? 'border-[#F5C518] bg-[#F5C518] text-[#111111]'
                      : 'border-[#3A3A37] bg-[#222222] text-[#DEDCD4] hover:border-[#FFD84D] hover:text-white'
                  )}
                >
                  {sym}
                </button>
              );
            })}
          </div>
        </div>

        {/* Range & Polling Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-[2px] border-2 border-[#3A3A37] bg-[#111111] p-0.5">
            {RANGES.map((r) => {
              const active = selectedRange === r.value;
              return (
                <button
                  key={r.value}
                  type="button"
                  onClick={() => {
                    setHoverIdx(null);
                    setSelectedRange(r.value);
                  }}
                  className={cn(
                    'cursor-pointer rounded-[2px] px-2.5 py-1 font-mono text-[10px] font-semibold tracking-[0.06em] uppercase transition-colors',
                    active ? 'bg-[#F5C518] text-[#111111]' : 'text-[#B8B5AC] hover:text-white'
                  )}
                >
                  {r.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setAutoRefresh((prev) => !prev)}
            className={cn(
              'cursor-pointer rounded-[2px] border-2 px-2.5 py-1.5 font-mono text-[10px] font-semibold tracking-[0.06em] uppercase transition-colors',
              autoRefresh
                ? 'border-[#3CC48D]/60 bg-[#3CC48D]/15 text-[#3CC48D]'
                : 'border-[#3A3A37] bg-[#222222] text-[#B8B5AC]'
            )}
          >
            {autoRefresh ? 'AUTO 30S: ON' : 'AUTO 30S: OFF'}
          </button>

          <button
            type="button"
            onClick={() => void loadSeries(selectedSymbol, selectedRange, false)}
            disabled={loading}
            className="cursor-pointer rounded-[2px] border-2 border-[#F5C518] bg-[#222222] px-2.5 py-1.5 font-mono text-[10px] font-semibold tracking-[0.06em] text-[#FFD84D] uppercase transition-colors hover:bg-[#F5C518] hover:text-[#111111] disabled:opacity-50"
          >
            {loading ? 'SYNCING…' : '↻ SYNC LIVE'}
          </button>
        </div>
      </div>

      {/* 4 Bold Telemetry & Forecast Summary Boxes */}
      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-[2px] border-2 border-[#3A3A37] border-l-4 border-l-white bg-[#222222] p-3.5">
          <p className="font-mono text-[10px] tracking-[0.1em] text-[#A3A198] uppercase">
            Latest Observed Rate
          </p>
          <div className="mt-1 flex items-baseline justify-between gap-2">
            <span className="font-mono text-xl font-bold text-white tabular-nums">
              {activeSeries?.valueLabel ?? 'Unavailable'}
            </span>
            {activeSeries?.currentValue !== null ? (
              <span
                className={cn(
                  'rounded-[2px] border px-1.5 py-0.5 font-mono text-[10px] font-bold tabular-nums',
                  isPositiveChange
                    ? 'border-[#3CC48D]/50 bg-[#3CC48D]/15 text-[#3CC48D]'
                    : 'border-[#EF6868]/50 bg-[#EF6868]/15 text-[#EF6868]'
                )}
              >
                {activeSeries?.deltaLabel}
              </span>
            ) : null}
          </div>
        </div>

        <div className="rounded-[2px] border-2 border-[#F5C518]/70 border-l-4 border-l-[#F5C518] bg-[#222222] p-3.5">
          <p className="font-mono text-[10px] tracking-[0.1em] text-[#FFD84D] uppercase">
            Projected Target ({activeSeries?.metrics?.horizonLabel ?? '+7 Sessions'})
          </p>
          <div className="mt-1 flex items-baseline justify-between gap-2">
            <span className="font-mono text-xl font-bold text-[#F5C518] tabular-nums">
              {activeSeries?.metrics
                ? formatNumberForSymbol(
                    activeSeries.metrics.targetValue,
                    activeSeries.assetClass,
                    activeSeries.currency
                  )
                : 'Unavailable'}
            </span>
            {activeSeries?.metrics ? (
              <span
                className={cn(
                  'rounded-[2px] border px-1.5 py-0.5 font-mono text-[10px] font-bold tabular-nums',
                  isPositiveForecast
                    ? 'border-[#3CC48D]/50 bg-[#3CC48D]/15 text-[#3CC48D]'
                    : 'border-[#EF6868]/50 bg-[#EF6868]/15 text-[#EF6868]'
                )}
              >
                {activeSeries.metrics.projectedDeltaPct >= 0 ? '+' : ''}
                {activeSeries.metrics.projectedDeltaPct.toFixed(2)}%
              </span>
            ) : null}
          </div>
        </div>

        <div className="rounded-[2px] border-2 border-[#3A3A37] bg-[#222222] p-3.5">
          <p className="font-mono text-[10px] tracking-[0.1em] text-[#A3A198] uppercase">
            80% Empirical Cone Band
          </p>
          <p className="mt-1 font-mono text-sm font-semibold text-white tabular-nums">
            {activeSeries?.metrics
              ? `${formatNumberForSymbol(
                  activeSeries.metrics.targetLow,
                  activeSeries.assetClass,
                  activeSeries.currency
                )} — ${formatNumberForSymbol(
                  activeSeries.metrics.targetHigh,
                  activeSeries.assetClass,
                  activeSeries.currency
                )}`
              : 'Unavailable'}
          </p>
          <p className="mt-0.5 font-mono text-[10px] text-[#A3A198] tabular-nums">
            Step Vol: ±{activeSeries?.metrics?.dailyVolatilityPct ?? 0}%
          </p>
        </div>

        <div className="rounded-[2px] border-2 border-[#3A3A37] bg-[#222222] p-3.5">
          <p className="font-mono text-[10px] tracking-[0.1em] text-[#A3A198] uppercase">
            Regression Signal &amp; Fit
          </p>
          <div className="mt-1 flex items-center justify-between gap-2">
            <span className="font-display text-sm font-bold text-[#FFD84D]">
              {activeSeries?.metrics?.biasLabel ?? 'Awaiting Stream'}
            </span>
            <Badge variant="electric" className="border-[#F5C518]/50 bg-[#F5C518]/15 text-[#FFD84D]">
              R² {activeSeries?.metrics?.rSquared.toFixed(2) ?? '0.00'}
            </Badge>
          </div>
          <p className="mt-0.5 font-mono text-[10px] text-[#A3A198] tabular-nums">
            {activeSeries?.observed.length ?? 0} observed + {activeSeries?.forecast.length ?? 0}{' '}
            predicted pts
          </p>
        </div>
      </div>

      {/* Interactive Live SVG Chart */}
      <div className="mt-4 rounded-[2px] border-2 border-[#3A3A37] bg-[#111111] p-3 sm:p-4">
        {/* Live Crosshair Readout Bar */}
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-[#2B2B29] pb-2 font-mono text-[11px]">
          <div className="flex flex-wrap items-center gap-4">
            <span className="inline-flex items-center gap-1.5 text-white">
              <span className="inline-block h-0.5 w-4 bg-white" />
              Observed Session
            </span>
            <span className="inline-flex items-center gap-1.5 text-[#FFD84D]">
              <span className="inline-block h-0.5 w-4 border-t-2 border-dashed border-[#F5C518]" />
              Rate Prediction (±1.28σ Cone)
            </span>
          </div>

          {inspectedPoint ? (
            <div className="flex flex-wrap items-center gap-2.5 tabular-nums">
              <span
                className={cn(
                  'rounded-[2px] px-1.5 py-0.5 text-[10px] font-bold uppercase',
                  inspectedPoint.kind === 'forecast'
                    ? 'bg-[#F5C518] text-[#111111]'
                    : 'bg-[#2E2E2B] text-white'
                )}
              >
                {inspectedPoint.kind === 'forecast' ? 'PREDICTED' : 'OBSERVED'} ·{' '}
                {inspectedPoint.label}
              </span>
              <span className="font-bold text-white">
                {formatNumberForSymbol(
                  inspectedPoint.value,
                  activeSeries?.assetClass ?? 'fx',
                  activeSeries?.currency ?? 'INR'
                )}
              </span>
              {inspectedPoint.kind === 'forecast' ? (
                <span className="text-[#A3A198]">
                  [{formatNumberForSymbol(
                    inspectedPoint.low,
                    activeSeries?.assetClass ?? 'fx',
                    activeSeries?.currency ?? 'INR'
                  )}{' '}
                  –{' '}
                  {formatNumberForSymbol(
                    inspectedPoint.high,
                    activeSeries?.assetClass ?? 'fx',
                    activeSeries?.currency ?? 'INR'
                  )}
                  ]
                </span>
              ) : null}
            </div>
          ) : null}
        </div>

        {fetchError ? (
          <p className="mb-2 font-mono text-xs text-[#EF6868]">Stream notice: {fetchError}</p>
        ) : null}

        {chartModel ? (
          <div className="w-full overflow-hidden">
            <svg
              viewBox={`0 0 ${chartModel.width} ${chartModel.height}`}
              className="h-60 w-full select-none sm:h-72"
              role="img"
              aria-label={`Live market rate and prediction graph for ${selectedSymbol}`}
              onMouseLeave={() => setHoverIdx(null)}
            >
              {/* Forecast region subtle tint */}
              <rect
                x={chartModel.lastObs.x}
                y={chartModel.padTop}
                width={Math.max(
                  0,
                  chartModel.width - chartModel.padRight - chartModel.lastObs.x
                )}
                height={chartModel.usableH}
                fill="rgba(245, 197, 24, 0.05)"
              />

              {/* Horizontal Gridlines & Right Axis Price Ticks */}
              {chartModel.yTicks.map((tick, idx) => (
                <g key={idx}>
                  <line
                    x1={chartModel.padLeft}
                    y1={tick.y}
                    x2={chartModel.width - chartModel.padRight}
                    y2={tick.y}
                    stroke="#2B2B29"
                    strokeDasharray="3 4"
                    strokeWidth="1"
                  />
                  <text
                    x={chartModel.width - chartModel.padRight + 8}
                    y={tick.y + 3.5}
                    fill="#A3A198"
                    fontSize="10"
                    fontFamily="var(--font-mono)"
                  >
                    {tick.text}
                  </text>
                </g>
              ))}

              {/* Observed subtle area fill */}
              <polygon
                points={chartModel.observedAreaPoints}
                fill="rgba(255, 255, 255, 0.06)"
              />

              {/* Volatility Cone Shaded Polygon */}
              {chartModel.conePolygonPoints ? (
                <polygon
                  points={chartModel.conePolygonPoints}
                  fill="rgba(245, 197, 24, 0.16)"
                  stroke="rgba(245, 197, 24, 0.45)"
                  strokeWidth="1"
                  strokeDasharray="3 3"
                />
              ) : null}

              {/* Vertical Split Rule: Today / Last Observed */}
              <line
                x1={chartModel.lastObs.x}
                y1={chartModel.padTop}
                x2={chartModel.lastObs.x}
                y2={chartModel.padTop + chartModel.usableH}
                stroke="#F5C518"
                strokeWidth="1.5"
                strokeDasharray="4 3"
              />
              <text
                x={chartModel.lastObs.x}
                y={chartModel.padTop - 6}
                textAnchor="middle"
                fill="#FFD84D"
                fontSize="9.5"
                fontFamily="var(--font-mono)"
              >
                NOW
              </text>

              {/* Observed Session Line */}
              <polyline
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="2.5"
                strokeLinejoin="round"
                strokeLinecap="round"
                points={chartModel.observedLinePoints}
              />

              {/* Rate Prediction Dashed Line */}
              <polyline
                fill="none"
                stroke="#F5C518"
                strokeWidth="3"
                strokeDasharray="7 4"
                strokeLinejoin="round"
                strokeLinecap="round"
                points={chartModel.forecastLinePoints}
              />

              {/* Terminal Observed & Target Nodes */}
              <circle
                cx={chartModel.lastObs.x}
                cy={chartModel.lastObs.y}
                r="4"
                fill="#FFFFFF"
                stroke="#111111"
                strokeWidth="1.5"
              />
              {chartModel.forecastCoords.length > 0 ? (
                <circle
                  cx={chartModel.forecastCoords[chartModel.forecastCoords.length - 1]!.x}
                  cy={chartModel.forecastCoords[chartModel.forecastCoords.length - 1]!.y}
                  r="4.5"
                  fill="#F5C518"
                  stroke="#111111"
                  strokeWidth="1.5"
                />
              ) : null}

              {/* Active Crosshair */}
              {inspectedPoint ? (
                <g>
                  <line
                    x1={inspectedPoint.x}
                    y1={chartModel.padTop}
                    x2={inspectedPoint.x}
                    y2={chartModel.padTop + chartModel.usableH}
                    stroke="rgba(255, 216, 77, 0.55)"
                    strokeWidth="1"
                  />
                  <circle
                    cx={inspectedPoint.x}
                    cy={inspectedPoint.y}
                    r="5"
                    fill={inspectedPoint.kind === 'forecast' ? '#F5C518' : '#FFFFFF'}
                    stroke="#111111"
                    strokeWidth="2"
                  />
                </g>
              ) : null}

              {/* Sparse X-Axis Labels */}
              {[
                chartModel.observedCoords[0],
                chartModel.observedCoords[Math.floor(chartModel.observedCoords.length / 2)],
                chartModel.lastObs,
                chartModel.forecastCoords[chartModel.forecastCoords.length - 1],
              ]
                .filter(Boolean)
                .map((pt, i) => (
                  <text
                    key={i}
                    x={pt!.x}
                    y={chartModel.height - 10}
                    textAnchor={i === 0 ? 'start' : i === 3 ? 'end' : 'middle'}
                    fill={pt!.kind === 'forecast' ? '#FFD84D' : '#A3A198'}
                    fontSize="10"
                    fontFamily="var(--font-mono)"
                  >
                    {pt!.label}
                  </text>
                ))}

              {/* Interactive Hover Hit Slices */}
              {chartModel.combinedPoints.map((pt, idx) => {
                const sliceW = chartModel.usableW / Math.max(1, chartModel.combinedPoints.length);
                return (
                  <rect
                    key={idx}
                    x={pt.x - sliceW / 2}
                    y={chartModel.padTop}
                    width={sliceW}
                    height={chartModel.usableH}
                    fill="transparent"
                    onMouseEnter={() => setHoverIdx(idx)}
                    onClick={() => setHoverIdx(idx)}
                  />
                );
              })}
            </svg>
          </div>
        ) : (
          <div className="flex h-56 items-center justify-center font-mono text-xs text-[#A3A198]">
            {loading
              ? `Loading live ${selectedSymbol} stream…`
              : `No live time-series points available for ${selectedSymbol} right now.`}
          </div>
        )}
      </div>

      {/* Provenance & Epistemic Notice */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] text-[#A3A198]">
        <span>
          Source: <strong className="text-[#E5E2D8]">{activeSeries?.sourceName}</strong>
        </span>
        <span>
          OLS Regression + Volatility Corridor (±1.28σ) · Statistical projection only, not investment advice
        </span>
      </div>
    </div>
  );
}
