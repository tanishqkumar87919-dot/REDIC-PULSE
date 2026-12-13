import type { ReactNode } from 'react';
import { cn } from '@/lib/utils/cn';

export interface FormFieldProps {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  required?: boolean;
  className?: string;
  children: ReactNode;
}

export function FormField({
  id,
  label,
  hint,
  error,
  required,
  className,
  children,
}: FormFieldProps) {
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <label
        htmlFor={id}
        className="flex items-center gap-1 font-display text-xs font-semibold tracking-[0.02em] text-[var(--rp-text-primary)]"
      >
        <span>{label}</span>
        {required ? <span className="text-[var(--rp-negative)]" aria-hidden="true">*</span> : null}
      </label>

      {children}

      {error ? (
        <p id={`${id}-error`} role="alert" className="font-mono text-xs text-[var(--rp-negative)]">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-xs text-[var(--rp-text-muted)]">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
