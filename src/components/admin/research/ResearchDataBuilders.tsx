'use client';

import { ResearchChartsView } from '@/components/research/ResearchChartsView';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import type {
  ResearchChartSeries,
  ResearchReferenceItem,
  ResearchStatisticItem,
} from '@/types/content';

export interface EditableChartSeries {
  title: string;
  unit: string;
  chartType: 'bar' | 'line';
  kind: 'factual' | 'forecast';
  sourceName: string;
  points: Array<{ label: string; value: string }>;
}

export function toEditableCharts(
  charts: readonly ResearchChartSeries[]
): EditableChartSeries[] {
  return charts.map((c) => ({
    title: c.title,
    unit: c.unit,
    chartType: c.chartType === 'line' ? 'line' : 'bar',
    kind: c.kind === 'forecast' ? 'forecast' : 'factual',
    sourceName: c.sourceName,
    points: c.points.map((p) => ({ label: p.label, value: String(p.value) })),
  }));
}

export function toApiCharts(charts: readonly EditableChartSeries[]): ResearchChartSeries[] {
  return charts.map((c) => ({
    title: c.title,
    unit: c.unit,
    chartType: c.chartType,
    kind: c.kind,
    sourceName: c.sourceName,
    points: c.points.map((p) => ({ label: p.label, value: Number(p.value) })),
  }));
}

export function StatisticsBuilder({
  items,
  onChange,
}: {
  items: ResearchStatisticItem[];
  onChange: (next: ResearchStatisticItem[]) => void;
}) {
  const updateAt = (index: number, patch: Partial<ResearchStatisticItem>) => {
    onChange(items.map((item, i) => (i === index ? { ...item, ...patch } : item)));
  };

  return (
    <div className="space-y-3 rounded-lg border border-[var(--rp-border-subtle)] bg-[var(--rp-bg-canvas)] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="font-mono text-xs font-medium text-[var(--rp-text-primary)]">
            CITED STATISTICS ({items.length})
          </p>
          <p className="text-xs text-[var(--rp-text-muted)]">
            Every metric requires a primary Source Name &amp; http(s) URL. Never invent statistics.
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() =>
            onChange([
              ...items,
              {
                label: '',
                value: '',
                unit: '',
                period: '',
                sourceName: '',
                sourceUrl: '',
                kind: 'factual',
              },
            ])
          }
        >
          + Add Statistic
        </Button>
      </div>

      {items.map((stat, idx) => (
        <div
          key={`stat-${idx}`}
          className="grid gap-2 rounded-md border border-[var(--rp-border-subtle)] bg-[var(--rp-bg-surface)] p-3"
        >
          <div className="grid gap-2 sm:grid-cols-4">
            <Input
              placeholder="Metric label (e.g. Installed Capacity)"
              value={stat.label}
              onChange={(e) => updateAt(idx, { label: e.target.value })}
            />
            <Input
              placeholder="Verified value (e.g. 82.6)"
              value={stat.value}
              onChange={(e) => updateAt(idx, { value: e.target.value })}
            />
            <Input
              placeholder="Unit (e.g. GW / USD Bn)"
              value={stat.unit ?? ''}
              onChange={(e) => updateAt(idx, { unit: e.target.value })}
            />
            <Input
              placeholder="Period (e.g. FY26 Q1)"
              value={stat.period ?? ''}
              onChange={(e) => updateAt(idx, { period: e.target.value })}
            />
          </div>
          <div className="grid gap-2 sm:grid-cols-[170px_1fr_1fr_auto]">
            <Select
              value={stat.kind}
              onChange={(e) =>
                updateAt(idx, {
                  kind: e.target.value === 'forecast' ? 'forecast' : 'factual',
                })
              }
            >
              <option value="factual">Factual Metric</option>
              <option value="forecast">Forecast / Model</option>
            </Select>
            <Input
              placeholder="Source Name (e.g. MNRE / RBI Bulletin)"
              value={stat.sourceName}
              onChange={(e) => updateAt(idx, { sourceName: e.target.value })}
            />
            <Input
              placeholder="Primary Source URL (https://...)"
              value={stat.sourceUrl}
              onChange={(e) => updateAt(idx, { sourceUrl: e.target.value })}
            />
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => onChange(items.filter((_, i) => i !== idx))}
            >
              Remove
            </Button>
          </div>
        </div>
      ))}
    </div>
  );
}

export function ChartsBuilder({
  charts,
  onChange,
}: {
  charts: EditableChartSeries[];
  onChange: (next: EditableChartSeries[]) => void;
}) {
  const updateChart = (index: number, patch: Partial<EditableChartSeries>) => {
    onChange(charts.map((c, i) => (i === index ? { ...c, ...patch } : c)));
  };

  const previewableCharts = charts
    .filter(
      (c) =>
        c.title.trim().length > 0 &&
        c.unit.trim().length > 0 &&
        c.sourceName.trim().length > 0 &&
        c.points.filter((p) => p.label.trim().length > 0 && Number.isFinite(Number(p.value)))
          .length >= 2
    )
    .map((c) => ({
      title: c.title.trim(),
      unit: c.unit.trim(),
      chartType: c.chartType,
      kind: c.kind,
      sourceName: c.sourceName.trim(),
      points: c.points
        .filter((p) => p.label.trim().length > 0 && p.value.trim() !== '')
        .map((p) => ({ label: p.label.trim(), value: Number(p.value) }))
        .filter((p) => Number.isFinite(p.value)),
    }));

  return (
    <div className="space-y-3 rounded-lg border border-[var(--rp-border-subtle)] bg-[var(--rp-bg-canvas)] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="font-mono text-xs font-medium text-[var(--rp-text-primary)]">
            DATA CHARTS ({charts.length})
          </p>
          <p className="text-xs text-[var(--rp-text-muted)]">
            Build SVG bar or line series from verified figures with explicit Factual vs Forecast
            attribution. Minimum 2 points per chart.
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() =>
            onChange([
              ...charts,
              {
                title: '',
                unit: '',
                chartType: 'bar',
                kind: 'factual',
                sourceName: '',
                points: [
                  { label: 'FY24', value: '' },
                  { label: 'FY25', value: '' },
                ],
              },
            ])
          }
        >
          + Add Chart
        </Button>
      </div>

      {charts.map((chart, cIdx) => (
        <div
          key={`chart-${cIdx}`}
          className="space-y-3 rounded-md border border-[var(--rp-border-subtle)] bg-[var(--rp-bg-surface)] p-3"
        >
          <div className="grid gap-2 sm:grid-cols-[1fr_130px_140px_150px_1fr_auto]">
            <Input
              placeholder="Chart title"
              value={chart.title}
              onChange={(e) => updateChart(cIdx, { title: e.target.value })}
            />
            <Input
              placeholder="Unit (e.g. GW)"
              value={chart.unit}
              onChange={(e) => updateChart(cIdx, { unit: e.target.value })}
            />
            <Select
              value={chart.chartType}
              onChange={(e) =>
                updateChart(cIdx, {
                  chartType: e.target.value === 'line' ? 'line' : 'bar',
                })
              }
            >
              <option value="bar">Bar Chart</option>
              <option value="line">Line Chart</option>
            </Select>
            <Select
              value={chart.kind}
              onChange={(e) =>
                updateChart(cIdx, {
                  kind: e.target.value === 'forecast' ? 'forecast' : 'factual',
                })
              }
            >
              <option value="factual">Factual Series</option>
              <option value="forecast">Forecast Model</option>
            </Select>
            <Input
              placeholder="Source attribution"
              value={chart.sourceName}
              onChange={(e) => updateChart(cIdx, { sourceName: e.target.value })}
            />
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => onChange(charts.filter((_, i) => i !== cIdx))}
            >
              Remove
            </Button>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] text-[var(--rp-text-muted)]">
                DATA POINTS ({chart.points.length})
              </span>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() =>
                  updateChart(cIdx, {
                    points: [...chart.points, { label: '', value: '' }],
                  })
                }
              >
                + Add Point
              </Button>
            </div>
            <div className="grid gap-2 sm:grid-cols-3">
              {chart.points.map((pt, pIdx) => (
                <div key={`pt-${pIdx}`} className="flex items-center gap-1.5">
                  <Input
                    placeholder="Label"
                    value={pt.label}
                    onChange={(e) => {
                      const nextPts = chart.points.map((x, j) =>
                        j === pIdx ? { ...x, label: e.target.value } : x
                      );
                      updateChart(cIdx, { points: nextPts });
                    }}
                  />
                  <Input
                    type="number"
                    step="any"
                    placeholder="Value"
                    value={pt.value}
                    onChange={(e) => {
                      const nextPts = chart.points.map((x, j) =>
                        j === pIdx ? { ...x, value: e.target.value } : x
                      );
                      updateChart(cIdx, { points: nextPts });
                    }}
                  />
                  {chart.points.length > 2 ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() =>
                        updateChart(cIdx, {
                          points: chart.points.filter((_, j) => j !== pIdx),
                        })
                      }
                    >
                      ×
                    </Button>
                  ) : null}
                </div>
              ))}
            </div>
          </div>
        </div>
      ))}

      {previewableCharts.length > 0 ? (
        <div className="space-y-2 border-t border-[var(--rp-border-subtle)] pt-3">
          <div className="flex items-center gap-2">
            <Badge variant="electric">LIVE SVG CHART PREVIEW</Badge>
          </div>
          <ResearchChartsView charts={previewableCharts} />
        </div>
      ) : null}
    </div>
  );
}

export function ReferencesBuilder({
  references,
  onChange,
}: {
  references: ResearchReferenceItem[];
  onChange: (next: ResearchReferenceItem[]) => void;
}) {
  const updateRef = (index: number, patch: Partial<ResearchReferenceItem>) => {
    onChange(references.map((item, i) => (i === index ? { ...item, ...patch } : item)));
  };

  return (
    <div className="space-y-3 rounded-lg border border-[var(--rp-border-subtle)] bg-[var(--rp-bg-canvas)] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="font-mono text-xs font-medium text-[var(--rp-text-primary)]">
            REFERENCES &amp; SOURCE CLASSIFICATION ({references.length})
          </p>
          <p className="text-xs text-[var(--rp-text-muted)]">
            At least 1 verified primary reference is required before publishing. Tag factual primary
            sources separately from forecast/opinion commentary.
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() =>
            onChange([
              ...references,
              {
                title: '',
                url: '',
                sourceType: 'government',
                publishedLabel: '',
                classification: 'factual',
              },
            ])
          }
        >
          + Add Reference
        </Button>
      </div>

      {references.map((ref, idx) => (
        <div
          key={`ref-${idx}`}
          className="grid gap-2 rounded-md border border-[var(--rp-border-subtle)] bg-[var(--rp-bg-surface)] p-3 sm:grid-cols-[1fr_1fr_150px_170px_130px_auto]"
        >
          <Input
            placeholder="Document / Portal title"
            value={ref.title}
            onChange={(e) => updateRef(idx, { title: e.target.value })}
          />
          <Input
            placeholder="Official URL (https://...)"
            value={ref.url}
            onChange={(e) => updateRef(idx, { url: e.target.value })}
          />
          <Select
            value={ref.sourceType}
            onChange={(e) =>
              updateRef(idx, {
                sourceType: e.target.value as ResearchReferenceItem['sourceType'],
              })
            }
          >
            <option value="government">Government</option>
            <option value="regulatory">Regulatory / RBI / SEBI</option>
            <option value="industry_body">Industry Body</option>
            <option value="company_filing">Company Filing</option>
            <option value="academic">Academic / Whitepaper</option>
            <option value="analysis">Editorial Analysis</option>
          </Select>
          <Select
            value={ref.classification}
            onChange={(e) =>
              updateRef(idx, {
                classification:
                  e.target.value === 'forecast_opinion' ? 'forecast_opinion' : 'factual',
              })
            }
          >
            <option value="factual">Factual Primary Source</option>
            <option value="forecast_opinion">Forecast / Opinion</option>
          </Select>
          <Input
            placeholder="Date label (optional)"
            value={ref.publishedLabel ?? ''}
            onChange={(e) => updateRef(idx, { publishedLabel: e.target.value })}
          />
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => onChange(references.filter((_, i) => i !== idx))}
          >
            Remove
          </Button>
        </div>
      ))}
    </div>
  );
}
