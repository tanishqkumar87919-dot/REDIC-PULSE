import Link from 'next/link';
import { SITE_CONFIG } from '@/config/site';
import { Badge } from '@/components/ui/Badge';
import { Container } from '@/components/ui/Container';

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-[#050a12]/90 backdrop-blur-md">
      <Container className="flex h-16 items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link href="/" className="flex items-center gap-2.5 text-white">
            <span
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-sky-400/40 bg-sky-500/15 text-sky-300"
              aria-hidden="true"
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none">
                <path
                  d="M12 2.5L20.5 7.25V16.75L12 21.5L3.5 16.75V7.25L12 2.5Z"
                  stroke="currentColor"
                  strokeWidth="1.6"
                />
                <path
                  d="M12 12L20.5 7.25M12 12L3.5 7.25M12 12V21.5"
                  stroke="currentColor"
                  strokeWidth="1.2"
                  opacity="0.7"
                />
              </svg>
            </span>
            <span className="flex flex-col">
              <span className="font-display text-sm font-bold tracking-[0.16em] text-white whitespace-nowrap">
                {SITE_CONFIG.name}
              </span>
              <span className="hidden font-mono text-[10px] tracking-[0.12em] text-slate-400 sm:inline">
                {SITE_CONFIG.tagline}
              </span>
            </span>
          </Link>
        </div>

        <nav className="hidden items-center gap-6 md:flex" aria-label="Primary Navigation">
          {SITE_CONFIG.navigation.map((item) =>
            item.href.endsWith('.html') ? (
              <a
                key={item.href}
                href={item.href}
                className="text-sm font-medium text-slate-300 transition-colors hover:text-white"
              >
                {item.label}
              </a>
            ) : (
              <Link
                key={item.href}
                href={item.href}
                className="text-sm font-medium text-slate-300 transition-colors hover:text-white"
              >
                {item.label}
              </Link>
            )
          )}
        </nav>

        <div className="flex items-center gap-2">
          <Badge variant="cyan" className="hidden sm:inline-flex">
            Phase 01
          </Badge>
          <a
            href="/api/health"
            className="rounded-full border border-slate-700 bg-slate-900/70 px-3 py-1 font-mono text-[11px] text-slate-300 transition-colors hover:border-sky-400/50 hover:text-white"
          >
            /api/health
          </a>
        </div>
      </Container>
    </header>
  );
}
