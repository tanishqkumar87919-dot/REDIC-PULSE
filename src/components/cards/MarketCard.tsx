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
  statusTag?: string;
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
  statusTag,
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
        : direction === 'awaiting-feed'
          ? 'warning'
          : 'neutral';

  const deltaColor =
    direction === 'up'
      ? 'text-[var(--rp-positive)]'
      : direction === 'down'
        ? 'text-[var(--rp-negative)]'
        : 'text-[var(--rp-text-muted)]';

  return (
    <Card className={cn('font-sans', className)}>
      <CardHeader className="flex items-center justify-between gap-2">
        <span className="font-mono text-xs font-semibold tracking-wider text-[var(--rp-text-primary)]">
          {symbol}
        </span>
        <Badge variant="neutral">{exchange}</Badge>
      </CardHeader>

      <CardBody className="space-y-2.5">
        <p className="text-xs font-medium text-[var(--rp-text-muted)]">{name}</p>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <span className="font-mono text-2xl font-semibold tracking-tight text-[var(--rp-text-primary)] tabular-nums">
            {valueLabel}
          </span>
          <Badge variant={badgeVariant} className={deltaColor}>
            {deltaLabel}
          </Badge>
        </div>
      </CardBody>

      <CardFooter className="flex items-center justify-between gap-2 font-mono text-[10px] text-[var(--rp-text-muted)]">
        <span>{updatedLabel}</span>
        {statusTag ? <span className="uppercase">{statusTag}</span> : null}
      </CardFooter>
    </Card>
  );
}
