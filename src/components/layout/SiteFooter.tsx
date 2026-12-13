import Link from 'next/link';
import { SITE_CONFIG } from '@/config/site';
import { Container } from '@/components/ui/Container';

export function SiteFooter() {
  return (
    <footer className="border-t border-slate-800/80 bg-[#04080f] py-8">
      <Container className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <span className="font-display text-sm font-bold tracking-[0.16em] text-white">
              {SITE_CONFIG.name}
            </span>
            <span className="text-slate-600">·</span>
            <span className="font-mono text-xs text-sky-300">{SITE_CONFIG.tagline}</span>
          </div>
          <p className="font-mono text-[11px] text-slate-500">
            {SITE_CONFIG.phase} · Next.js App Router · TypeScript · Tailwind CSS · Supabase
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs text-slate-400">
          <Link href="/" className="hover:text-white">
            Platform Foundation
          </Link>
          <a href="/index.html" className="hover:text-white">
            Spatial 3D Showcase
          </a>
          <a href="/api/health" className="hover:text-white">
            API Health
          </a>
        </div>
      </Container>
    </footer>
  );
}
