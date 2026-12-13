import type { TextareaHTMLAttributes } from 'react';
import { cn } from '@/lib/utils/cn';

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  hasError?: boolean;
}

export function Textarea({ hasError, className, ...props }: TextareaProps) {
  return (
    <textarea
      aria-invalid={hasError || undefined}
      className={cn(
        'min-h-24 w-full rounded-[2px] border bg-[var(--rp-bg-surface)] px-3 py-2 text-sm text-[var(--rp-text-primary)] placeholder:text-[var(--rp-text-muted)] transition-colors focus:outline-none',
        hasError
          ? 'border-[var(--rp-negative)] focus:border-[var(--rp-negative)]'
          : 'border-[var(--rp-border-strong)] focus:border-[var(--rp-text-primary)]',
        'disabled:cursor-not-allowed disabled:opacity-60',
        className
      )}
      {...props}
    />
  );
}
