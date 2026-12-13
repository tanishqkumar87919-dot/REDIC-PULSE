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
    sm: 'text-sm',
    md: 'text-[17px]',
    lg: 'text-xl',
  };

  const textPrimary = tone === 'dark-surface' ? 'text-[#FFFFFF]' : 'text-[var(--rp-text-primary)]';
  const textMuted = tone === 'dark-surface' ? 'text-[#CFCCC2]' : 'text-[var(--rp-text-muted)]';
  const markStyle =
    tone === 'dark-surface'
      ? 'border-[#3A3A38] bg-[#222222] text-[#FFFFFF]'
      : 'border-[#111111] bg-[#111111] text-[#FFFFFF] dark:border-[#3A3A38] dark:bg-[#222222]';

  const mark = (
    <span
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-[2px] border',
        markSizes[size],
        markStyle
      )}
      aria-hidden="true"
    >
      <svg viewBox="0 0 24 24" className="h-[62%] w-[62%]" fill="none">
        <path
          d="M4 13.5h3.5l2.1-5.5 2.7 8.5 2.1-4.5H20"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="square"
          strokeLinejoin="miter"
        />
        <line x1="4" y1="19" x2="20" y2="19" stroke="#F5C518" strokeWidth="1.75" />
      </svg>
    </span>
  );

  if (variant === 'mark') {
    return <span className={cn('inline-flex', className)}>{mark}</span>;
  }

  return (
    <span
      className={cn(
        'inline-flex items-center gap-3',
        variant === 'stacked' && 'flex-col items-start gap-2.5',
        className
      )}
    >
      {mark}
      <span className="flex flex-col leading-none">
        <span
          className={cn(
            'font-display font-bold tracking-[0.14em] whitespace-nowrap uppercase',
            titleSizes[size],
            textPrimary
          )}
        >
          {SITE_CONFIG.name}
        </span>
        {showTagline ? (
          <span
            className={cn(
              'mt-1 hidden font-editorial text-[11px] italic tracking-[0.02em] sm:inline',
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
