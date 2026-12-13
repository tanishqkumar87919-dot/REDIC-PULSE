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
      <p className="font-mono text-xs font-medium tracking-[0.16em] text-sky-400 uppercase">
        {eyebrow}
      </p>
      <h2 className="font-display text-2xl font-semibold tracking-tight text-white sm:text-3xl">
        {title}
      </h2>
      {description ? <p className="text-sm leading-relaxed text-slate-400 sm:text-base">{description}</p> : null}
    </div>
  );
}
