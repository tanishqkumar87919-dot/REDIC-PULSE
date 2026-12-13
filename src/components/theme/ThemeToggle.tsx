'use client';

import { useTheme } from '@/components/theme/ThemeProvider';
import { cn } from '@/lib/utils/cn';

export function ThemeToggle({ className }: { className?: string }) {
  const { theme, toggleTheme, mounted } = useTheme();
  const isLight = mounted && theme === 'light';

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isLight ? 'Switch to Deep Navy Dark Edition' : 'Switch to Warm Editorial Light Edition'}
      aria-pressed={!isLight}
      className={cn(
        'inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-[2px] border border-[var(--rp-border-strong)] bg-[var(--rp-bg-surface)] px-2.5 font-mono text-[10px] font-medium tracking-[0.08em] text-[var(--rp-text-secondary)] uppercase transition-colors hover:border-[var(--rp-text-primary)] hover:text-[var(--rp-text-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--rp-accent)]',
        className
      )}
    >
      {isLight ? (
        <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 text-[var(--rp-text-primary)]" fill="none" aria-hidden="true">
          <circle cx="8" cy="8" r="3" stroke="currentColor" strokeWidth="1.4" />
          <path
            d="M8 1.5v1.6M8 12.9v1.6M1.5 8h1.6M12.9 8h1.6M3.4 3.4l1.1 1.1M11.5 11.5l1.1 1.1M12.6 3.4l-1.1 1.1M4.5 11.5l-1.1 1.1"
            stroke="currentColor"
            strokeWidth="1.3"
            strokeLinecap="round"
          />
        </svg>
      ) : (
        <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 text-[var(--rp-accent-ink)]" fill="none" aria-hidden="true">
          <path
            d="M13.5 9.8A5.7 5.7 0 0 1 6.2 2.5a5.8 5.8 0 1 0 7.3 7.3Z"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
        </svg>
      )}
      <span>{mounted ? (isLight ? 'LIGHT' : 'DARK') : 'LIGHT'}</span>
    </button>
  );
}
