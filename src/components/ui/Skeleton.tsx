import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/utils/cn';

export interface SkeletonProps extends HTMLAttributes<HTMLDivElement> {
  rounded?: 'sm' | 'md' | 'full';
}

const ROUNDED_MAP = {
  sm: 'rounded',
  md: 'rounded-lg',
  full: 'rounded-full',
};

export function Skeleton({ rounded = 'sm', className, ...props }: SkeletonProps) {
  return (
    <div
      aria-hidden="true"
      className={cn('rp-skeleton bg-[var(--rp-skeleton-base)]', ROUNDED_MAP[rounded], className)}
      {...props}
    />
  );
}

export function SkeletonText({ lines = 3, className }: { lines?: number; className?: string }) {
  return (
    <div className={cn('space-y-2', className)} aria-hidden="true">
      {Array.from({ length: lines }).map((_, idx) => (
        <Skeleton
          key={idx}
          className={cn('h-3.5', idx === lines - 1 ? 'w-3/5' : 'w-full')}
        />
      ))}
    </div>
  );
}
