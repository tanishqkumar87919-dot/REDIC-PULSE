import { cn } from '@/lib/utils/cn';

export interface SectionHeadingProps {
  eyebrow: string;
  title: string;
  description?: string;
  className?: string;
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  className,
}: SectionHeadingProps) {
  return (
    <div className={cn('max-w-3xl space-y-1.5', className)}>
      <p className="inline-flex items-center gap-2 font-mono text-[11px] font-medium tracking-[0.14em] text-[var(--rp-text-muted)] uppercase">
        <span className="inline-block h-2 w-2 bg-[var(--rp-accent)]" aria-hidden="true" />
        <span>{eyebrow}</span>
      </p>
      <h2 className="font-display text-2xl font-semibold tracking-[-0.02em] text-[var(--rp-text-primary)] sm:text-[1.75rem]">
        {title}
      </h2>
      {description ? (
        <p className="text-sm leading-relaxed text-[var(--rp-text-secondary)]">
          {description}
        </p>
      ) : null}
    </div>
  );
}
