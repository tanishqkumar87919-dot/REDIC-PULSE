import Link from 'next/link';
import { Badge } from '@/components/ui/Badge';
import type { DataOrigin } from '@/types/content';

export function SampleContentBanner({
  dataOrigin,
  className = '',
}: {
  dataOrigin: DataOrigin;
  className?: string;
}) {
  if (dataOrigin !== 'sample') {
    return null;
  }

  return (
    <div
      role="note"
      aria-label="Development Sample Content Notice"
      className={`flex flex-wrap items-center justify-between gap-3 rounded-[2px] border-2 border-[var(--rp-border-box)] border-l-[6px] border-l-[#F5C518] bg-[var(--rp-bg-surface)] px-4 py-3 text-xs shadow-[2px_2px_0_0_var(--rp-box-shadow)] ${className}`}
    >
      <div className="flex flex-wrap items-center gap-2.5">
        <Badge variant="warning">DEVELOPMENT SAMPLE CONTENT</Badge>
        <span className="text-[var(--rp-text-secondary)]">
          Showing clearly labeled sample data for local development. Connect and seed Supabase
          PostgreSQL to render live database records automatically.
        </span>
      </div>
      <Link
        href="/api/db-status"
        className="font-mono text-[11px] font-medium text-[var(--rp-accent-ink)] hover:underline"
      >
        Check DB Status →
      </Link>
    </div>
  );
}
