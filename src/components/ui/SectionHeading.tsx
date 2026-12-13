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
    <div className={cn('max-w-3xl space-y-2', className)}>
      <p className="font-mono text-[11px] font-medium tracking-[0.16em] text-[var(--rp-accent-ink)] uppercase">
        {eyebrow}
      </p>
      <h2 className="font-editorial text-2xl font-semibold tracking-tight text-[var(--rp-text-primary)] sm:text-3xl">
        {title}
      </h2>
      {description ? (
        <p className="text-sm leading-relaxed text-[var(--rp-text-secondary)] sm:text-base">
          {description}
        </p>
      ) : null}
    </div>
  );
}
