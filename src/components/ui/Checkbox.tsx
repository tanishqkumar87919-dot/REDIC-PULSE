import type { InputHTMLAttributes } from 'react';
import { cn } from '@/lib/utils/cn';

export interface CheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label: string;
  description?: string;
}

export function Checkbox({ id, label, description, className, ...props }: CheckboxProps) {
  return (
    <label
      htmlFor={id}
      className={cn(
        'flex cursor-pointer items-start gap-2.5 rounded-[2px] border border-[var(--rp-border-subtle)] bg-[var(--rp-bg-surface)] px-3 py-2.5 transition-colors hover:border-[var(--rp-border-strong)]',
        className
      )}
    >
      <input
        id={id}
        type="checkbox"
        className="mt-0.5 h-4 w-4 rounded-[2px] border-[var(--rp-border-strong)] accent-[var(--rp-btn-primary-bg)]"
        {...props}
      />
      <span className="flex flex-col">
        <span className="text-sm font-medium text-[var(--rp-text-primary)]">{label}</span>
        {description ? (
          <span className="text-xs text-[var(--rp-text-muted)]">{description}</span>
        ) : null}
      </span>
    </label>
  );
}
