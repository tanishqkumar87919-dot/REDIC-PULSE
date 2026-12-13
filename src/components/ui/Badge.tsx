import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/utils/cn';

export type BadgeVariant =
  | 'neutral'
  | 'electric'
  | 'yellow'
  | 'positive'
  | 'negative'
  | 'warning'
  | 'cyan'
  | 'emerald'
  | 'amber'
  | 'rose';

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  neutral: 'border-[var(--rp-border-subtle)] bg-[var(--rp-bg-subtle)] text-[var(--rp-text-secondary)]',
  electric: 'border-[var(--rp-accent-border)] bg-[var(--rp-accent-soft)] text-[var(--rp-badge-yellow-text)]',
  yellow: 'border-[#F5C518] bg-[#F5C518] text-[#111111]',
  positive: 'border-[var(--rp-positive)]/35 bg-[var(--rp-positive-soft)] text-[var(--rp-positive)]',
  negative: 'border-[var(--rp-negative)]/35 bg-[var(--rp-negative-soft)] text-[var(--rp-negative)]',
  warning: 'border-[var(--rp-warning)]/35 bg-[var(--rp-warning-soft)] text-[var(--rp-warning)]',
  cyan: 'border-[var(--rp-accent-border)] bg-[var(--rp-accent-soft)] text-[var(--rp-badge-yellow-text)]',
  emerald: 'border-[var(--rp-positive)]/35 bg-[var(--rp-positive-soft)] text-[var(--rp-positive)]',
  amber: 'border-[var(--rp-warning)]/35 bg-[var(--rp-warning-soft)] text-[var(--rp-warning)]',
  rose: 'border-[var(--rp-negative)]/35 bg-[var(--rp-negative-soft)] text-[var(--rp-negative)]',
};

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
}

export function Badge({ variant = 'neutral', className, children, ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-[2px] border px-2 py-0.5 font-mono text-[10px] font-medium tracking-[0.1em] uppercase',
        VARIANT_CLASSES[variant],
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
}
