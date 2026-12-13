import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/utils/cn';

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  tone?: 'auto' | 'dark';
}

export function Card({ tone = 'auto', className, children, ...props }: CardProps) {
  return (
    <div
      className={cn(
        'flex flex-col rounded-[2px] border transition-colors',
        tone === 'dark'
          ? 'border-[#353533] bg-[#222222] text-white hover:border-[#F5C518]'
          : 'border-[var(--rp-border-subtle)] bg-[var(--rp-bg-surface)] hover:border-[var(--rp-border-strong)]',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export function CardHeader({ className, children, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn('border-b border-[var(--rp-border-subtle)] px-5 py-3.5', className)}
      {...props}
    >
      {children}
    </div>
  );
}

export function CardBody({ className, children, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn('flex-1 px-5 py-5', className)} {...props}>
      {children}
    </div>
  );
}

export function CardFooter({ className, children, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn('border-t border-[var(--rp-border-subtle)] px-5 py-3.5', className)}
      {...props}
    >
      {children}
    </div>
  );
}
