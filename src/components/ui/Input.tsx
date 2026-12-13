import type { InputHTMLAttributes } from 'react';
import { cn } from '@/lib/utils/cn';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  hasError?: boolean;
}

export function Input({ hasError, className, ...props }: InputProps) {
  return (
    <input
      aria-invalid={hasError || undefined}
      className={cn(
        'h-10 w-full rounded-[2px] border-2 bg-[var(--rp-bg-surface)] px-3 text-sm text-[var(--rp-text-primary)] placeholder:text-[var(--rp-text-muted)] transition-colors focus:outline-none',
        hasError
          ? 'border-[var(--rp-negative)] focus:border-[var(--rp-negative)]'
          : 'border-[var(--rp-border-box)] focus:border-[#F5C518] focus:ring-2 focus:ring-[#F5C518]/30',
        'disabled:cursor-not-allowed disabled:opacity-60',
        className
      )}
      {...props}
    />
  );
}
