import Link from 'next/link';
import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from 'react';
import { Spinner } from '@/components/ui/Spinner';
import { cn } from '@/lib/utils/cn';

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

const VARIANT_STYLES: Record<ButtonVariant, string> = {
  primary:
    'border border-[var(--rp-btn-primary-bg)] bg-[var(--rp-btn-primary-bg)] text-[var(--rp-btn-primary-text)] hover:border-[var(--rp-btn-primary-hover)] hover:bg-[var(--rp-btn-primary-hover)]',
  secondary:
    'border border-[var(--rp-btn-secondary-bg)] bg-[var(--rp-btn-secondary-bg)] text-[var(--rp-btn-secondary-text)] hover:border-[var(--rp-btn-secondary-hover)] hover:bg-[var(--rp-btn-secondary-hover)]',
  outline:
    'border border-[var(--rp-btn-outline-border)] bg-transparent text-[var(--rp-btn-outline-text)] hover:bg-[var(--rp-bg-subtle)]',
  ghost:
    'border border-transparent bg-transparent text-[var(--rp-text-secondary)] hover:bg-[var(--rp-bg-subtle)] hover:text-[var(--rp-text-primary)]',
  danger:
    'border border-[var(--rp-negative)]/45 bg-[var(--rp-negative-soft)] text-[var(--rp-negative)] hover:bg-[var(--rp-negative)] hover:text-white',
};

const SIZE_STYLES: Record<ButtonSize, string> = {
  sm: 'h-8 px-3 text-xs',
  md: 'h-9.5 px-4 text-sm',
  lg: 'h-11 px-5 text-sm',
};

interface SharedProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  className?: string;
  children: ReactNode;
}

export type ButtonProps = SharedProps &
  (
    | ({ href?: undefined } & ButtonHTMLAttributes<HTMLButtonElement>)
    | ({ href: string; external?: boolean } & AnchorHTMLAttributes<HTMLAnchorElement>)
  );

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  className,
  children,
  ...props
}: ButtonProps) {
  const classes = cn(
    'inline-flex cursor-pointer items-center justify-center gap-2 rounded-[2px] font-display font-semibold tracking-[-0.01em] whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--rp-accent)] disabled:pointer-events-none disabled:opacity-50',
    VARIANT_STYLES[variant],
    SIZE_STYLES[size],
    className
  );

  if ('href' in props && props.href !== undefined) {
    const { href, external, ...anchorProps } = props;
    if (external) {
      return (
        <a href={href} className={classes} {...anchorProps}>
          {children}
        </a>
      );
    }
    return (
      <Link href={href} className={classes} {...anchorProps}>
        {children}
      </Link>
    );
  }

  const { disabled, ...buttonProps } = props as ButtonHTMLAttributes<HTMLButtonElement>;

  return (
    <button
      className={classes}
      disabled={Boolean(disabled || loading)}
      aria-busy={loading || undefined}
      {...buttonProps}
    >
      {loading ? <Spinner size="sm" label="Submitting" /> : null}
      {children}
    </button>
  );
}
