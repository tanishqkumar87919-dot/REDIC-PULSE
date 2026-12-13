import { Badge } from '@/components/ui/Badge';
import { Card, CardBody, CardFooter, CardHeader } from '@/components/ui/Card';
import type { ResearchChartSeries } from '@/types/content';

export function ResearchChartsView({ charts }: { charts: readonly ResearchChartSeries[] }) {
  if (!charts || charts.length === 0) {
    return null;
  }

  return (
    <div className="grid gap-6 md:grid-cols-2">
      {charts.map((chart, idx) => {
        const points = chart.points.filter((p) => Number.isFinite(p.value));
        if (points.length === 0) return null;

        const maxVal = Math.max(...points.map((p) => Math.abs(p.value)), 1);
        const isForecast = chart.kind === 'forecast';
        const svgHeight = 180;
        const svgWidth = 420;
        const padLeft = 20;
        const padRight = 20;
        const padBottom = 34;
        const usableW = svgWidth - padLeft - padRight;
        const usableH = svgHeight - padBottom - 20;

        return (
          <Card key={`${chart.title}-${idx}`}>
            <CardHeader className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-xs font-medium text-[var(--rp-text-primary)]">
                {chart.title}
              </span>
              <Badge variant={isForecast ? 'warning' : 'positive'}>
                {isForecast ? 'FORECAST MODEL' : 'VERIFIED FACTUAL SERIES'}
              </Badge>
            </CardHeader>

            <CardBody className="space-y-3">
              {chart.chartType === 'line' && points.length >= 2 ? (
                <svg
                  viewBox={`0 0 ${svgWidth} ${svgHeight}`}
                  className="h-44 w-full"
                  role="img"
                  aria-label={`${chart.title} (${chart.unit})`}
                >
                  <line
                    x1={padLeft}
                    y1={svgHeight - padBottom}
                    x2={svgWidth - padRight}
                    y2={svgHeight - padBottom}
                    stroke="var(--rp-border-strong)"
                    strokeWidth="1"
                  />
                  <polyline
                    fill="none"
                    stroke={isForecast ? 'var(--rp-accent)' : 'var(--rp-text-primary)'}
                    strokeWidth="2.5"
                    strokeDasharray={isForecast ? '5 4' : undefined}
                    points={points
                      .map((p, i) => {
                        const x =
                          padLeft + (i / Math.max(1, points.length - 1)) * usableW;
                        const y =
                          svgHeight -
                          padBottom -
                          Math.max(0, p.value / maxVal) * usableH;
                        return `${x},${y}`;
                      })
                      .join(' ')}
                  />
                  {points.map((p, i) => {
                    const x = padLeft + (i / Math.max(1, points.length - 1)) * usableW;
                    const y =
                      svgHeight - padBottom - Math.max(0, p.value / maxVal) * usableH;
                    return (
                      <g key={`${p.label}-${i}`}>
                        <circle
                          cx={x}
                          cy={y}
                          r="4"
                          fill={isForecast ? 'var(--rp-accent)' : 'var(--rp-text-primary)'}
                        />
                        <text
                          x={x}
                          y={y - 8}
                          textAnchor="middle"
                          fontSize="10"
                          fill="var(--rp-text-primary)"
                        >
                          {p.value}
                        </text>
                        <text
                          x={x}
                          y={svgHeight - 10}
                          textAnchor="middle"
                          fontSize="10"
                          fill="var(--rp-text-muted)"
                        >
                          {p.label.slice(0, 10)}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              ) : (
                <svg
                  viewBox={`0 0 ${svgWidth} ${svgHeight}`}
                  className="h-44 w-full"
                  role="img"
                  aria-label={`${chart.title} (${chart.unit})`}
                >
                  <line
                    x1={padLeft}
                    y1={svgHeight - padBottom}
                    x2={svgWidth - padRight}
                    y2={svgHeight - padBottom}
                    stroke="var(--rp-border-strong)"
                    strokeWidth="1"
                  />
                  {points.map((p, i) => {
                    const slotW = usableW / points.length;
                    const barW = Math.min(44, slotW * 0.6);
                    const x = padLeft + i * slotW + (slotW - barW) / 2;
                    const barH = Math.max(4, (Math.max(0, p.value) / maxVal) * usableH);
                    const y = svgHeight - padBottom - barH;
                    return (
                      <g key={`${p.label}-${i}`}>
                        <rect
                          x={x}
                          y={y}
                          width={barW}
                          height={barH}
                          rx="2"
                          fill={isForecast ? 'var(--rp-accent)' : 'var(--rp-text-primary)'}
                          fillOpacity={isForecast ? 0.88 : 0.92}
                        />
                        <text
                          x={x + barW / 2}
                          y={y - 6}
                          textAnchor="middle"
                          fontSize="10"
                          fill="var(--rp-text-primary)"
                        >
                          {p.value}
                        </text>
                        <text
                          x={x + barW / 2}
                          y={svgHeight - 10}
                          textAnchor="middle"
                          fontSize="10"
                          fill="var(--rp-text-muted)"
                        >
                          {p.label.slice(0, 10)}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              )}
            </CardBody>

            <CardFooter className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-[var(--rp-text-muted)]">
              <span>Unit: {chart.unit}</span>
              <span>Source: {chart.sourceName}</span>
            </CardFooter>
          </Card>
        );
      })}
    </div>
  );
}
