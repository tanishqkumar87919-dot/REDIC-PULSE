import { SITE_CONFIG } from '@/config/site';
import { cn } from '@/lib/utils/cn';

export interface BrandLogoProps {
  variant?: 'horizontal' | 'stacked' | 'mark';
  showTagline?: boolean;
  tone?: 'auto' | 'dark-surface';
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export function BrandLogo({
  variant = 'horizontal',
  showTagline = true,
  tone = 'auto',
  size = 'md',
  className,
}: BrandLogoProps) {
  const markSizes = {
    sm: 'h-7 w-7',
    md: 'h-8 w-8',
    lg: 'h-10 w-10',
  };

  const titleSizes = {
    sm: 'text-xs',
    md: 'text-sm',
    lg: 'text-base',
  };

  const textPrimary = tone === 'dark-surface' ? 'text-white' : 'text-[var(--rp-text-primary)]';
  const textMuted = tone === 'dark-surface' ? 'text-slate-300' : 'text-[var(--rp-text-muted)]';
  const markBorder =
    tone === 'dark-surface'
      ? 'border-blue-500/50 bg-blue-600/20 text-blue-400'
      : 'border-[var(--rp-accent)]/40 bg-[var(--rp-accent-soft)] text-[var(--rp-accent)]';

  const mark = (
    <span
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-md border',
        markSizes[size],
        markBorder
      )}
      aria-hidden="true"
    >
      <svg viewBox="0 0 24 24" className="h-[58%] w-[58%]" fill="none">
        <rect x="3" y="3" width="18" height="18" rx="3" stroke="currentColor" strokeWidth="1.6" />
        <path
          d="M6.5 13h2.8l1.9-4.5 2.4 7 1.7-3.5h2.2"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );

  if (variant === 'mark') {
    return <span className={cn('inline-flex', className)}>{mark}</span>;
  }

  return (
    <span
      className={cn(
        'inline-flex items-center gap-2.5',
        variant === 'stacked' && 'flex-col items-start gap-2',
        className
      )}
    >
      {mark}
      <span className="flex flex-col leading-none">
        <span
          className={cn(
            'font-display font-bold tracking-[0.16em] whitespace-nowrap uppercase',
            titleSizes[size],
            textPrimary
          )}
        >
          {SITE_CONFIG.name}
        </span>
        {showTagline ? (
          <span
            className={cn(
              'mt-1 hidden font-mono text-[10px] tracking-[0.11em] sm:inline',
              textMuted
            )}
          >
            {SITE_CONFIG.tagline}
          </span>
        ) : null}
      </span>
    </span>
  );
}
