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
  loading?: boolean;
  className?: string;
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
  loading = false,
  className,
}: MarketCardProps) {
  if (loading) {
    return <MarketCardSkeleton className={className} />;
  }

  const badgeVariant =
    direction === 'up'
      ? 'positive'
      : direction === 'down'
        ? 'negative'
        : direction === 'awaiting-feed' || dataStatus === 'unavailable'
          ? 'warning'
          : 'neutral';

  const leftRuleClass =
    direction === 'up'
      ? 'border-l-2 border-l-[var(--rp-positive)]'
      : direction === 'down'
        ? 'border-l-2 border-l-[var(--rp-negative)]'
        : direction === 'awaiting-feed' || dataStatus === 'unavailable'
          ? 'border-l-2 border-l-[var(--rp-warning)]'
          : 'border-l-2 border-l-[var(--rp-border-strong)]';

  const deltaColor =
    direction === 'up'
      ? 'text-[var(--rp-positive)]'
      : direction === 'down'
        ? 'text-[var(--rp-negative)]'
        : 'text-[var(--rp-text-muted)]';

  const isUnavailable = dataStatus === 'unavailable' || valueLabel === 'Unavailable';

  return (
    <Card className={cn('min-w-0 overflow-hidden font-sans', leftRuleClass, className)}>
      <CardHeader className="flex min-w-0 items-center justify-between gap-2 py-2.5">
        <span className="min-w-0 truncate font-mono text-xs font-semibold tracking-[0.06em] text-[var(--rp-text-primary)]">
          {symbol}
        </span>
        <Badge variant="neutral" className="shrink-0">
          {exchange}
        </Badge>
      </CardHeader>

      <CardBody className="min-w-0 space-y-2 py-4">
        <p className="font-display text-xs font-medium text-[var(--rp-text-secondary)]">{name}</p>
        <div className="flex min-w-0 flex-wrap items-baseline justify-between gap-2">
          <span
            className={cn(
              'min-w-0 break-words font-mono tracking-tight tabular-nums',
              isUnavailable
                ? 'text-base font-medium text-[var(--rp-text-muted)]'
                : 'text-2xl font-semibold text-[var(--rp-text-primary)]'
            )}
          >
            {valueLabel}
          </span>
          <Badge variant={badgeVariant} className={cn('max-w-full', deltaColor)}>
            {deltaLabel}
          </Badge>
        </div>
      </CardBody>

      <CardFooter className="flex min-w-0 flex-col items-start gap-1 bg-[var(--rp-bg-canvas)]/60 py-2.5 font-mono text-[10px] text-[var(--rp-text-muted)]">
        <div className="flex w-full min-w-0 items-center justify-between gap-2">
          <span className="min-w-0 flex-1 truncate">{updatedLabel}</span>
          {statusTag ? <span className="shrink-0 font-semibold uppercase">{statusTag}</span> : null}
        </div>
        {recordedAtLabel ? (
          <span className="max-w-full break-words text-[10px] text-[var(--rp-text-muted)]">
            {recordedAtLabel}
          </span>
        ) : null}
      </CardFooter>
    </Card>
  );
}
