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
  tone?: 'auto' | 'dark';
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
        ? 'border-l-2 border-l-[#3CC48D]'
        : 'border-l-2 border-l-[var(--rp-positive)]'
      : direction === 'down'
        ? isDark
          ? 'border-l-2 border-l-[#EF6868]'
          : 'border-l-2 border-l-[var(--rp-negative)]'
        : direction === 'awaiting-feed' || dataStatus === 'unavailable'
          ? 'border-l-2 border-l-[#F5C518]'
          : 'border-l-2 border-l-[var(--rp-border-strong)]';

  const darkDeltaClasses =
    direction === 'up'
      ? 'border-[#3CC48D]/45 bg-[#3CC48D]/15 text-[#3CC48D]'
      : direction === 'down'
        ? 'border-[#EF6868]/45 bg-[#EF6868]/15 text-[#EF6868]'
        : 'border-[#F5C518]/45 bg-[#F5C518]/15 text-[#FFD84D]';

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
          isDark && 'border-b-[#333331]'
        )}
      >
        <span
          className={cn(
            'min-w-0 truncate font-mono text-xs font-semibold tracking-[0.06em]',
            isDark ? 'text-[#FFD84D]' : 'text-[var(--rp-text-primary)]'
          )}
        >
          {symbol}
        </span>
        <Badge
          variant="neutral"
          className={cn(
            'shrink-0',
            isDark && 'border-[#40403C] bg-[#171717] text-[#E5E2D8]'
          )}
        >
          {exchange}
        </Badge>
      </CardHeader>

      <CardBody className="min-w-0 space-y-2 py-4">
        <p
          className={cn(
            'font-display text-xs font-medium',
            isDark ? 'text-[#CFCCC2]' : 'text-[var(--rp-text-secondary)]'
          )}
        >
          {name}
        </p>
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
                    'text-2xl font-semibold',
                    isDark ? 'text-white' : 'text-[var(--rp-text-primary)]'
                  )
            )}
          >
            {valueLabel}
          </span>
          <Badge
            variant={badgeVariant}
            className={cn('max-w-full', isDark ? darkDeltaClasses : autoDeltaColor)}
          >
            {deltaLabel}
          </Badge>
        </div>
      </CardBody>

      <CardFooter
        className={cn(
          'flex min-w-0 flex-col items-start gap-1 py-2.5 font-mono text-[10px]',
          isDark
            ? 'border-t-[#333331] bg-[#171717] text-[#A3A198]'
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
