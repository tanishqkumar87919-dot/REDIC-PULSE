import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import type { AdminOverviewStats } from '@/lib/data/admin-queries';

export function AdminCharts({ stats }: { stats: AdminOverviewStats }) {
  const maxCat = Math.max(1, ...stats.categoryDistribution.map((c) => c.count));
  const maxMod = Math.max(1, ...stats.moduleBreakdown.map((m) => m.count));

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {/* Category Content Distribution SVG Bar Chart */}
      <Card>
        <CardHeader className="flex items-center justify-between gap-2">
          <span className="font-mono text-xs text-[var(--rp-text-muted)] uppercase">
            Content Performance · Articles by Vertical
          </span>
          <span className="font-mono text-[11px] text-[var(--rp-accent-ink)]">
            Live DB Counts
          </span>
        </CardHeader>
        <CardBody className="space-y-4">
          <svg
            viewBox="0 0 560 220"
            className="h-52 w-full"
            role="img"
            aria-label="Bar chart showing published and draft article counts by vertical"
          >
            {[0, 0.5, 1].map((tick) => {
              const y = 175 - tick * 140;
              return (
                <line
                  key={tick}
                  x1="28"
                  x2="545"
                  y1={y}
                  y2={y}
                  stroke="currentColor"
                  className="text-[var(--rp-border-subtle)]"
                  strokeDasharray="3 3"
                />
              );
            })}

            {stats.categoryDistribution.map((item, idx) => {
              const slotWidth = 510 / Math.max(1, stats.categoryDistribution.length);
              const barW = Math.min(36, slotWidth * 0.56);
              const barX = 34 + idx * slotWidth + (slotWidth - barW) / 2;
              const barH = Math.max(4, (item.count / maxCat) * 140);
              const barY = 175 - barH;

              return (
                <g key={item.slug}>
                  <rect
                    x={barX}
                    y={barY}
                    width={barW}
                    height={barH}
                    rx="4"
                    className="fill-[var(--rp-accent)]"
                  />
                  <text
                    x={barX + barW / 2}
                    y={barY - 6}
                    textAnchor="middle"
                    className="fill-[var(--rp-text-primary)] font-mono text-[11px]"
                  >
                    {item.count}
                  </text>
                  <text
                    x={barX + barW / 2}
                    y={198}
                    textAnchor="middle"
                    className="fill-[var(--rp-text-muted)] font-mono text-[10px]"
                  >
                    {item.label}
                  </text>
                </g>
              );
            })}
          </svg>
        </CardBody>
      </Card>

      {/* Module Inventory Breakdown */}
      <Card>
        <CardHeader className="flex items-center justify-between gap-2">
          <span className="font-mono text-xs text-[var(--rp-text-muted)] uppercase">
            Platform Module Coverage
          </span>
          <span className="font-mono text-[11px] text-[var(--rp-text-muted)]">
            PostgreSQL Tables
          </span>
        </CardHeader>
        <CardBody className="space-y-3.5">
          {stats.moduleBreakdown.map((entry) => {
            const pct = Math.round((entry.count / maxMod) * 100);
            return (
              <div key={entry.module} className="space-y-1">
                <div className="flex items-center justify-between font-mono text-xs">
                  <span className="text-[var(--rp-text-secondary)]">{entry.module}</span>
                  <span className="text-[var(--rp-text-primary)] tabular-nums">{entry.count}</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--rp-bg-subtle)]">
                  <div
                    className="h-full rounded-full bg-[var(--rp-accent)] transition-all"
                    style={{ width: `${Math.max(4, pct)}%` }}
                  />
                </div>
              </div>
            );
          })}
        </CardBody>
      </Card>
    </div>
  );
}
