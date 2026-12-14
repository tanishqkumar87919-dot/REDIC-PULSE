'use client';

import { useCallback, useMemo, useState } from 'react';
import { Badge } from '@/components/ui/Badge';
import type {
  ExternalPredictionFeedsPayload,
  ImfMacroForecastSeries,
  PolymarketPredictionMarket,
} from '@/lib/markets/prediction-feeds';
import { cn } from '@/lib/utils/cn';

function formatUsdCompact(val: number): string {
  if (val >= 1_000_000) return `$${(val / 1_000_000).toFixed(2)}M`;
  if (val >= 1_000) return `$${(val / 1_000).toFixed(1)}K`;
  return `$${val}`;
}

export function ApiPredictionGraphsPanel({
  initialPayload,
}: {
  initialPayload: ExternalPredictionFeedsPayload;
}) {
  const [payload, setPayload] = useState<ExternalPredictionFeedsPayload>(initialPayload);
  const [selectedEventIdx, setSelectedEventIdx] = useState<number>(0);
  const [selectedImfCode, setSelectedImfCode] = useState<'PCPIPCH' | 'NGDP_RPCH'>('PCPIPCH');
  const [hoverPolyIdx, setHoverPolyIdx] = useState<number | null>(null);
  const [hoverImfIdx, setHoverImfIdx] = useState<number | null>(null);
  const [syncing, setSyncing] = useState<boolean>(false);
  const [syncError, setSyncError] = useState<string | null>(null);

  const syncFeeds = useCallback(async () => {
    setSyncing(true);
    setSyncError(null);
    try {
      const res = await fetch('/api/markets/predictions', { cache: 'no-store' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = (await res.json()) as {
        ok?: boolean;
        data?: ExternalPredictionFeedsPayload;
      };
      if (json?.ok && json.data) {
        setPayload(json.data);
      }
    } catch (err) {
      setSyncError(err instanceof Error ? err.message : 'Unable to sync external prediction APIs');
    } finally {
      setSyncing(false);
    }
  }, []);

  const events = payload.polymarketEvents;
  const activeEvent: PolymarketPredictionMarket | null =
    events[Math.min(selectedEventIdx, Math.max(0, events.length - 1))] ?? null;

  const imfSeries: ImfMacroForecastSeries | null =
    payload.imfForecasts.find((f) => f.code === selectedImfCode) ??
    payload.imfForecasts[0] ??
    null;

  // Geometry for Polymarket historical probability curve
  const polyChart = useMemo(() => {
    if (!activeEvent || activeEvent.history.length < 2) return null;
    const pts = activeEvent.history;
    const width = 460;
    const height = 185;
    const padLeft = 14;
    const padRight = 44;
    const padTop = 16;
    const padBottom = 28;
    const usableW = width - padLeft - padRight;
    const usableH = height - padTop - padBottom;

    const minP = Math.max(0, Math.min(...pts.map((p) => p.probabilityPct)) - 5);
    const maxP = Math.min(100, Math.max(...pts.map((p) => p.probabilityPct)) + 5);
    const span = Math.max(maxP - minP, 10);

    const toX = (i: number) => padLeft + (i / Math.max(1, pts.length - 1)) * usableW;
    const toY = (v: number) => padTop + usableH - ((v - minP) / span) * usableH;

    const coords = pts.map((p, i) => ({
      x: toX(i),
      y: toY(p.probabilityPct),
      label: p.label,
      value: p.probabilityPct,
    }));

    const linePoints = coords.map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ');
    const areaPoints = [
      `${coords[0]!.x.toFixed(1)},${(padTop + usableH).toFixed(1)}`,
      ...coords.map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`),
      `${coords[coords.length - 1]!.x.toFixed(1)},${(padTop + usableH).toFixed(1)}`,
    ].join(' ');

    const yTicks = [0, 0.5, 1].map((t) => {
      const v = minP + t * span;
      return { y: toY(v), label: `${v.toFixed(0)}%` };
    });

    return {
      width,
      height,
      padLeft,
      padRight,
      padTop,
      usableW,
      usableH,
      coords,
      linePoints,
      areaPoints,
      yTicks,
    };
  }, [activeEvent]);

  const inspectedPoly =
    polyChart && polyChart.coords.length > 0
      ? polyChart.coords[
          hoverPolyIdx !== null
            ? Math.max(0, Math.min(polyChart.coords.length - 1, hoverPolyIdx))
            : polyChart.coords.length - 1
        ]!
      : null;

  // Geometry for IMF Macro Forecast bar graph
  const imfChart = useMemo(() => {
    if (!imfSeries || imfSeries.points.length === 0) return null;
    const pts = imfSeries.points;
    const width = 460;
    const height = 215;
    const padLeft = 16;
    const padRight = 16;
    const padTop = 26;
    const padBottom = 32;
    const usableW = width - padLeft - padRight;
    const usableH = height - padTop - padBottom;

    const maxVal = Math.max(...pts.map((p) => p.value), 1) * 1.15;
    const slotW = usableW / pts.length;
    const barW = Math.min(28, slotW * 0.62);

    const bars = pts.map((p, idx) => {
      const barH = Math.max(4, (Math.max(0, p.value) / maxVal) * usableH);
      const x = padLeft + idx * slotW + (slotW - barW) / 2;
      const y = padTop + usableH - barH;
      return {
        ...p,
        x,
        y,
        barW,
        barH,
        centerX: x + barW / 2,
      };
    });

    const linePath = bars.map((b) => `${b.centerX.toFixed(1)},${b.y.toFixed(1)}`).join(' ');

    return { width, height, padLeft, padRight, padTop, usableH, bars, linePath };
  }, [imfSeries]);

  const inspectedImf =
    imfChart && imfChart.bars.length > 0
      ? imfChart.bars[
          hoverImfIdx !== null
            ? Math.max(0, Math.min(imfChart.bars.length - 1, hoverImfIdx))
            : imfChart.bars.length - 1
        ]!
      : null;

  return (
    <div
      id="api-prediction-feeds"
      className="rounded-[2px] border-2 border-[#454541] border-t-4 border-t-[#F5C518] bg-[#171717] p-4 text-white shadow-[4px_4px_0_0_#000000] sm:p-6"
    >
      {/* Panel Masthead */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#2E2E2B] pb-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-[2px] border border-[#F5C518] bg-[#F5C518] px-2 py-0.5 font-mono text-[10px] font-bold tracking-[0.1em] text-[#111111] uppercase">
              FREE PUBLIC PREDICTION APIS · ZERO API KEY
            </span>
            <span className="font-mono text-[10px] text-[#B8B5AC] uppercase">
              Polymarket Live Rate Markets + IMF Official India WEO Forecasts
            </span>
          </div>
          <h3 className="font-display text-lg font-bold tracking-[-0.015em] text-white sm:text-xl">
            Live Macro Rate Odds &amp; Multi-Year Economic Forecast Graphs
          </h3>
        </div>

        <button
          type="button"
          onClick={() => void syncFeeds()}
          disabled={syncing}
          className="cursor-pointer rounded-[2px] border-2 border-[#F5C518] bg-[#222222] px-3 py-1.5 font-mono text-[10px] font-semibold tracking-[0.06em] text-[#FFD84D] uppercase transition-colors hover:bg-[#F5C518] hover:text-[#111111] disabled:opacity-50"
        >
          {syncing ? 'SYNCING APIS…' : '↻ SYNC PREDICTION APIS'}
        </button>
      </div>

      {syncError ? (
        <p className="mt-3 font-mono text-xs text-[#EF6868]">Sync notice: {syncError}</p>
      ) : null}

      <div className="mt-5 grid gap-6 lg:grid-cols-12">
        {/* Left 6 Cols: Polymarket Live Central Bank / Rate Odds Graph */}
        <div className="min-w-0 space-y-4 rounded-[2px] border-2 border-[#3A3A37] bg-[#111111] p-4 lg:col-span-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#2B2B29] pb-3">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="yellow">POLYMARKET API</Badge>
              <span className="font-mono text-[10px] text-[#A3A198] uppercase">
                24h Vol:{' '}
                <strong className="text-white">
                  {activeEvent ? formatUsdCompact(activeEvent.volume24hUsd) : 'N/A'}
                </strong>
              </span>
            </div>
            {activeEvent ? (
              <a
                href={activeEvent.sourceUrl}
                target="_blank"
                rel="noreferrer"
                className="font-mono text-[10px] text-[#FFD84D] hover:underline"
              >
                Polymarket Event ↗
              </a>
            ) : null}
          </div>

          {events.length > 0 ? (
            <>
              {/* Event Switcher */}
              <div className="flex flex-wrap gap-1.5">
                {events.map((ev, idx) => {
                  const active = idx === selectedEventIdx;
                  return (
                    <button
                      key={ev.id}
                      type="button"
                      onClick={() => {
                        setHoverPolyIdx(null);
                        setSelectedEventIdx(idx);
                      }}
                      className={cn(
                        'cursor-pointer rounded-[2px] border-2 px-2 py-1 font-mono text-[10px] font-semibold transition-colors',
                        active
                          ? 'border-[#F5C518] bg-[#F5C518] text-[#111111]'
                          : 'border-[#3A3A37] bg-[#222222] text-[#DEDCD4] hover:border-[#FFD84D] hover:text-white'
                      )}
                    >
                      {ev.title.replace(/\?$/, '')}
                    </button>
                  );
                })}
              </div>

              {activeEvent ? (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p className="font-display text-sm font-bold text-white">{activeEvent.title}</p>
                    {inspectedPoly ? (
                      <span className="font-mono text-xs text-[#FFD84D] tabular-nums">
                        {activeEvent.leadOutcomeLabel}: <strong>{inspectedPoly.value}%</strong> (
                        {inspectedPoly.label})
                      </span>
                    ) : null}
                  </div>

                  {/* SVG Historical Probability Curve */}
                  {polyChart ? (
                    <div className="rounded-[2px] border border-[#2E2E2B] bg-[#171717] p-2.5">
                      <svg
                        viewBox={`0 0 ${polyChart.width} ${polyChart.height}`}
                        className="h-44 w-full select-none"
                        role="img"
                        aria-label={`Polymarket live prediction odds history for ${activeEvent.title}`}
                        onMouseLeave={() => setHoverPolyIdx(null)}
                      >
                        {polyChart.yTicks.map((tick, idx) => (
                          <g key={idx}>
                            <line
                              x1={polyChart.padLeft}
                              y1={tick.y}
                              x2={polyChart.width - polyChart.padRight}
                              y2={tick.y}
                              stroke="#2E2E2B"
                              strokeDasharray="3 3"
                            />
                            <text
                              x={polyChart.width - polyChart.padRight + 6}
                              y={tick.y + 3.5}
                              fill="#A3A198"
                              fontSize="9.5"
                              fontFamily="var(--font-mono)"
                            >
                              {tick.label}
                            </text>
                          </g>
                        ))}

                        <polygon points={polyChart.areaPoints} fill="rgba(245, 197, 24, 0.14)" />
                        <polyline
                          fill="none"
                          stroke="#F5C518"
                          strokeWidth="2.5"
                          strokeLinejoin="round"
                          strokeLinecap="round"
                          points={polyChart.linePoints}
                        />

                        {inspectedPoly ? (
                          <g>
                            <line
                              x1={inspectedPoly.x}
                              y1={polyChart.padTop}
                              x2={inspectedPoly.x}
                              y2={polyChart.padTop + polyChart.usableH}
                              stroke="rgba(255, 255, 255, 0.45)"
                              strokeDasharray="3 3"
                            />
                            <circle
                              cx={inspectedPoly.x}
                              cy={inspectedPoly.y}
                              r="4.5"
                              fill="#F5C518"
                              stroke="#111111"
                              strokeWidth="1.5"
                            />
                          </g>
                        ) : null}

                        <text
                          x={polyChart.padLeft}
                          y={polyChart.height - 8}
                          fill="#A3A198"
                          fontSize="9"
                          fontFamily="var(--font-mono)"
                        >
                          {polyChart.coords[0]?.label}
                        </text>
                        <text
                          x={polyChart.width - polyChart.padRight}
                          y={polyChart.height - 8}
                          textAnchor="end"
                          fill="#FFD84D"
                          fontSize="9"
                          fontFamily="var(--font-mono)"
                        >
                          {polyChart.coords[polyChart.coords.length - 1]?.label}
                        </text>

                        {polyChart.coords.map((pt, idx) => {
                          const w = polyChart.usableW / Math.max(1, polyChart.coords.length);
                          return (
                            <rect
                              key={idx}
                              x={pt.x - w / 2}
                              y={polyChart.padTop}
                              width={w}
                              height={polyChart.usableH}
                              fill="transparent"
                              onMouseEnter={() => setHoverPolyIdx(idx)}
                              onClick={() => setHoverPolyIdx(idx)}
                            />
                          );
                        })}
                      </svg>
                    </div>
                  ) : null}

                  {/* Outcome Brackets */}
                  <div className="space-y-1.5">
                    {activeEvent.brackets.map((b, idx) => (
                      <div
                        key={b.tokenId}
                        className="rounded-[2px] border border-[#2E2E2B] bg-[#171717] px-2.5 py-1.5"
                      >
                        <div className="mb-1 flex items-center justify-between gap-2 font-mono text-[11px]">
                          <span className={cn('truncate', idx === 0 ? 'font-bold text-[#FFD84D]' : 'text-[#DEDCD4]')}>
                            {b.label}
                          </span>
                          <span className="shrink-0 font-bold text-white tabular-nums">
                            {b.probabilityPct.toFixed(1)}%
                          </span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-[1px] bg-[#2B2B29]">
                          <div
                            className={idx === 0 ? 'h-full bg-[#F5C518]' : 'h-full bg-[#777777]'}
                            style={{ width: `${Math.max(2, b.probabilityPct)}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}
            </>
          ) : (
            <p className="py-10 font-mono text-xs text-[#A3A198]">
              Live Polymarket prediction feed temporarily unavailable.
            </p>
          )}
        </div>

        {/* Right 6 Cols: IMF Official World Economic Outlook Forecast Graph */}
        <div className="min-w-0 space-y-4 rounded-[2px] border-2 border-[#3A3A37] bg-[#111111] p-4 lg:col-span-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#2B2B29] pb-3">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="electric" className="border-[#F5C518]/60 bg-[#F5C518]/15 text-[#FFD84D]">
                IMF WEO API
              </Badge>
              <span className="font-mono text-[10px] text-[#A3A198] uppercase">
                INDIA (IND) · 2022–2031
              </span>
            </div>
            {imfSeries ? (
              <a
                href={imfSeries.sourceUrl}
                target="_blank"
                rel="noreferrer"
                className="font-mono text-[10px] text-[#FFD84D] hover:underline"
              >
                IMF DataMapper ↗
              </a>
            ) : null}
          </div>

          {payload.imfForecasts.length > 0 ? (
            <>
              {/* Indicator Toggle */}
              <div className="flex flex-wrap gap-1.5">
                {payload.imfForecasts.map((series) => {
                  const active = series.code === selectedImfCode;
                  return (
                    <button
                      key={series.code}
                      type="button"
                      onClick={() => {
                        setHoverImfIdx(null);
                        setSelectedImfCode(series.code);
                      }}
                      className={cn(
                        'cursor-pointer rounded-[2px] border-2 px-2.5 py-1 font-mono text-[10px] font-semibold transition-colors',
                        active
                          ? 'border-[#F5C518] bg-[#F5C518] text-[#111111]'
                          : 'border-[#3A3A37] bg-[#222222] text-[#DEDCD4] hover:border-[#FFD84D] hover:text-white'
                      )}
                    >
                      {series.code === 'PCPIPCH' ? 'CPI Inflation Forecast' : 'Real GDP Growth Forecast'}
                    </button>
                  );
                })}
              </div>

              {imfSeries ? (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <div>
                      <p className="font-display text-sm font-bold text-white">{imfSeries.title}</p>
                      <p className="font-mono text-[10px] text-[#A3A198]">{imfSeries.subtitle}</p>
                    </div>
                    {inspectedImf ? (
                      <span className="font-mono text-xs text-[#FFD84D] tabular-nums">
                        {inspectedImf.year}: <strong>{inspectedImf.value}%</strong>{' '}
                        {inspectedImf.isForecast ? '(IMF Forecast)' : '(Observed)'}
                      </span>
                    ) : null}
                  </div>

                  {/* Legend */}
                  <div className="flex flex-wrap items-center gap-4 font-mono text-[10px]">
                    <span className="inline-flex items-center gap-1.5 text-white">
                      <span className="inline-block h-2.5 w-2.5 bg-white" /> Historical Actual
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-[#FFD84D]">
                      <span className="inline-block h-2.5 w-2.5 bg-[#F5C518]" /> IMF WEO Forecast
                    </span>
                  </div>

                  {/* SVG Bar + Trajectory Chart */}
                  {imfChart ? (
                    <div className="rounded-[2px] border border-[#2E2E2B] bg-[#171717] p-2.5">
                      <svg
                        viewBox={`0 0 ${imfChart.width} ${imfChart.height}`}
                        className="h-52 w-full select-none"
                        role="img"
                        aria-label={`${imfSeries.title} bar chart`}
                        onMouseLeave={() => setHoverImfIdx(null)}
                      >
                        <line
                          x1={imfChart.padLeft}
                          y1={imfChart.padTop + imfChart.usableH}
                          x2={imfChart.width - imfChart.padRight}
                          y2={imfChart.padTop + imfChart.usableH}
                          stroke="#3A3A37"
                        />

                        {imfChart.bars.map((bar, idx) => (
                          <g
                            key={bar.year}
                            onMouseEnter={() => setHoverImfIdx(idx)}
                            onClick={() => setHoverImfIdx(idx)}
                            className="cursor-pointer"
                          >
                            <rect
                              x={bar.x}
                              y={bar.y}
                              width={bar.barW}
                              height={bar.barH}
                              rx="1"
                              fill={bar.isForecast ? '#F5C518' : '#FFFFFF'}
                              opacity={hoverImfIdx === null || hoverImfIdx === idx ? 1 : 0.65}
                            />
                            <text
                              x={bar.centerX}
                              y={bar.y - 6}
                              textAnchor="middle"
                              fill={bar.isForecast ? '#FFD84D' : '#FFFFFF'}
                              fontSize="9.5"
                              fontFamily="var(--font-mono)"
                              fontWeight="600"
                            >
                              {bar.value}%
                            </text>
                            <text
                              x={bar.centerX}
                              y={imfChart.height - 10}
                              textAnchor="middle"
                              fill={bar.isForecast ? '#FFD84D' : '#A3A198'}
                              fontSize="9.5"
                              fontFamily="var(--font-mono)"
                            >
                              {bar.year}
                            </text>
                          </g>
                        ))}
                      </svg>
                    </div>
                  ) : null}
                </div>
              ) : null}
            </>
          ) : (
            <p className="py-10 font-mono text-xs text-[#A3A198]">
              IMF DataMapper forecast feed temporarily unavailable.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
