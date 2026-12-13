import { Badge } from '@/components/ui/Badge';
import { Card, CardBody, CardFooter, CardHeader } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import { cn } from '@/lib/utils/cn';

export type MarketDirection = 'up' | 'down' | 'flat' | 'awaiting-feed';

export interface MarketCardProps {
  symbol: string;
  name: string;
  exchange: string;
  valueLabel: string;
  deltaLabel: string;
  direction: MarketDirection;
  updatedLabel: string;
  recordedAtLabel?: string;
  statusTag?: string;
  dataStatus?: 'live' | 'delayed' | 'unavailable';
  sparkline?: number[];
  projectedTargetLabel?: string;
  projectedDeltaLabel?: string;
  tone?: 'auto' | 'dark';
  loading?: boolean;
  className?: string;
}

function MarketCardSparkline({
  points,
  direction,
  isDark,
}: {
  points: number[];
  direction: MarketDirection;
  isDark: boolean;
}) {
  if (points.length < 4) return null;

  const minVal = Math.min(...points);
  const maxVal = Math.max(...points);
  const span = Math.max(maxVal - minVal, 1e-6);
  const w = 92;
  const h = 30;
  const padY = 3;

  const splitIdx = Math.max(2, points.length - 4);
  const toX = (i: number) => (i / (points.length - 1)) * w;
  const toY = (v: number) => h - padY - ((v - minVal) / span) * (h - padY * 2);

  const observedPath = points
    .slice(0, splitIdx)
    .map((v, i) => `${toX(i).toFixed(1)},${toY(v).toFixed(1)}`)
    .join(' ');

  const forecastPath = points
    .slice(splitIdx - 1)
    .map((v, idx) => `${toX(splitIdx - 1 + idx).toFixed(1)},${toY(v).toFixed(1)}`)
    .join(' ');

  const strokeColor =
    direction === 'up'
      ? isDark
        ? '#3CC48D'
        : '#1F7A52'
      : direction === 'down'
        ? isDark
          ? '#EF6868'
          : '#C43E3E'
        : isDark
          ? '#FFFFFF'
          : '#111111';

  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      className="h-8 w-24 shrink-0"
      role="img"
      aria-label="Recent trend and predicted trajectory sparkline"
    >
      <polyline
        fill="none"
        stroke={strokeColor}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={observedPath}
      />
      <polyline
        fill="none"
        stroke="#F5C518"
        strokeWidth="2"
        strokeDasharray="3 2"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={forecastPath}
      />
      <circle
        cx={toX(points.length - 1)}
        cy={toY(points[points.length - 1]!)}
        r="2.5"
        fill="#F5C518"
      />
    </svg>
  );
}

export function MarketCardSkeleton({ className }: { className?: string }) {
  return (
    <Card className={className}>
      <CardHeader className="flex items-center justify-between">
        <Skeleton className="h-4 w-20" />
        <Skeleton className="h-4 w-12" />
      </CardHeader>
      <CardBody className="space-y-3">
        <Skeleton className="h-3.5 w-32" />
        <div className="flex items-baseline justify-between">
          <Skeleton className="h-7 w-28" />
          <Skeleton className="h-5 w-16" />
        </div>
      </CardBody>
      <CardFooter className="flex items-center justify-between">
        <Skeleton className="h-3 w-24" />
        <Skeleton className="h-3 w-16" />
      </CardFooter>
    </Card>
  );
}

export function MarketCard({
  symbol,
  name,
  exchange,
  valueLabel,
  deltaLabel,
  direction,
  updatedLabel,
  recordedAtLabel,
  statusTag,
  dataStatus,
  sparkline,
  projectedTargetLabel,
  projectedDeltaLabel,
  tone = 'auto',
  loading = false,
  className,
}: MarketCardProps) {
  if (loading) {
    return <MarketCardSkeleton className={className} />;
  }

  const isDark = tone === 'dark';

  const badgeVariant =
    direction === 'up'
      ? 'positive'
      : direction === 'down'
        ? 'negative'
        : direction === 'awaiting-feed' || dataStatus === 'unavailable'
          ? 'electric'
          : 'neutral';

  const leftRuleClass =
    direction === 'up'
      ? isDark
        ? 'border-l-[6px] border-l-[#3CC48D]'
        : 'border-l-[6px] border-l-[var(--rp-positive)]'
      : direction === 'down'
        ? isDark
          ? 'border-l-[6px] border-l-[#EF6868]'
          : 'border-l-[6px] border-l-[var(--rp-negative)]'
        : direction === 'awaiting-feed' || dataStatus === 'unavailable'
          ? 'border-l-[6px] border-l-[#F5C518]'
          : 'border-l-[6px] border-l-[var(--rp-border-strong)]';

  const darkDeltaClasses =
    direction === 'up'
      ? 'border-[#3CC48D]/50 bg-[#3CC48D]/15 text-[#3CC48D]'
      : direction === 'down'
        ? 'border-[#EF6868]/50 bg-[#EF6868]/15 text-[#EF6868]'
        : 'border-[#F5C518]/50 bg-[#F5C518]/15 text-[#FFD84D]';

  const autoDeltaColor =
    direction === 'up'
      ? 'text-[var(--rp-positive)]'
      : direction === 'down'
        ? 'text-[var(--rp-negative)]'
        : 'text-[var(--rp-text-muted)]';

  const isUnavailable = dataStatus === 'unavailable' || valueLabel === 'Unavailable';

  return (
    <Card tone={tone} className={cn('min-w-0 overflow-hidden font-sans', leftRuleClass, className)}>
      <CardHeader
        className={cn(
          'flex min-w-0 items-center justify-between gap-2 py-2.5',
          isDark && 'border-b-[#3A3A37]'
        )}
      >
        <span
          className={cn(
            'min-w-0 truncate font-mono text-xs font-bold tracking-[0.06em]',
            isDark ? 'text-[#FFD84D]' : 'text-[var(--rp-text-primary)]'
          )}
        >
          {symbol}
        </span>
        <Badge
          variant="neutral"
          className={cn(
            'shrink-0 border',
            isDark && 'border-[#4A4A46] bg-[#171717] text-[#E5E2D8]'
          )}
        >
          {exchange}
        </Badge>
      </CardHeader>

      <CardBody className="min-w-0 space-y-2.5 py-4">
        <div className="flex items-start justify-between gap-2">
          <p
            className={cn(
              'font-display text-xs font-semibold',
              isDark ? 'text-[#DEDCD4]' : 'text-[var(--rp-text-secondary)]'
            )}
          >
            {name}
          </p>
          {sparkline && sparkline.length >= 4 ? (
            <MarketCardSparkline points={sparkline} direction={direction} isDark={isDark} />
          ) : null}
        </div>

        <div className="flex min-w-0 flex-wrap items-baseline justify-between gap-2">
          <span
            className={cn(
              'min-w-0 break-words font-mono tracking-tight tabular-nums',
              isUnavailable
                ? cn(
                    'text-base font-medium',
                    isDark ? 'text-[#A3A198]' : 'text-[var(--rp-text-muted)]'
                  )
                : cn(
                    'text-2xl font-bold',
                    isDark ? 'text-white' : 'text-[var(--rp-text-primary)]'
                  )
            )}
          >
            {valueLabel}
          </span>
          <Badge
            variant={badgeVariant}
            className={cn('max-w-full font-bold', isDark ? darkDeltaClasses : autoDeltaColor)}
          >
            {deltaLabel}
          </Badge>
        </div>

        {projectedTargetLabel ? (
          <div
            className={cn(
              'flex items-center justify-between gap-2 rounded-[2px] border px-2.5 py-1.5 font-mono text-[10px] tabular-nums',
              isDark
                ? 'border-[#3A3A37] bg-[#171717] text-[#CFCCC2]'
                : 'border-[var(--rp-border-subtle)] bg-[var(--rp-bg-canvas)] text-[var(--rp-text-secondary)]'
            )}
          >
            <span>+7D MODEL TARGET</span>
            <span className="font-semibold text-[#FFD84D]">
              {projectedTargetLabel} {projectedDeltaLabel ? `(${projectedDeltaLabel})` : ''}
            </span>
          </div>
        ) : null}
      </CardBody>

      <CardFooter
        className={cn(
          'flex min-w-0 flex-col items-start gap-1 py-2.5 font-mono text-[10px]',
          isDark
            ? 'border-t-[#3A3A37] bg-[#171717] text-[#A3A198]'
            : 'bg-[var(--rp-bg-canvas)]/60 text-[var(--rp-text-muted)]'
        )}
      >
        <div className="flex w-full min-w-0 items-center justify-between gap-2">
          <span className="min-w-0 flex-1 truncate">{updatedLabel}</span>
          {statusTag ? (
            <span
              className={cn(
                'shrink-0 font-semibold uppercase',
                isDark && (dataStatus === 'live' ? 'text-[#FFD84D]' : 'text-[#DEDCD4]')
              )}
            >
              {statusTag}
            </span>
          ) : null}
        </div>
        {recordedAtLabel ? (
          <span
            className={cn(
              'max-w-full break-words text-[10px]',
              isDark ? 'text-[#9A9890]' : 'text-[var(--rp-text-muted)]'
            )}
          >
            {recordedAtLabel}
          </span>
        ) : null}
      </CardFooter>
    </Card>
  );
}
