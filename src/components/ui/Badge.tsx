import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/utils/cn';

export type BadgeVariant = 'neutral' | 'cyan' | 'emerald' | 'amber' | 'rose';

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  neutral: 'border-slate-700/80 bg-slate-900/70 text-slate-300',
  cyan: 'border-sky-400/35 bg-sky-500/10 text-sky-300',
  emerald: 'border-emerald-400/35 bg-emerald-500/10 text-emerald-300',
  amber: 'border-amber-400/35 bg-amber-500/10 text-amber-200',
  rose: 'border-rose-400/35 bg-rose-500/10 text-rose-300',
};

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
}

export function Badge({ variant = 'neutral', className, children, ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-medium tracking-wider uppercase',
        VARIANT_CLASSES[variant],
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
}
