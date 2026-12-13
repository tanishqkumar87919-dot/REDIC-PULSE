import { ScrollSequenceShowcase } from '@/components/showcase/ScrollSequenceShowcase';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardBody, CardFooter, CardHeader } from '@/components/ui/Card';
import { Container } from '@/components/ui/Container';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { SITE_CONFIG } from '@/config/site';
import { INTELLIGENCE_VERTICALS } from '@/config/verticals';
import { checkSupabaseHealth } from '@/lib/supabase/health';

export const dynamic = 'force-dynamic';

const TONE_TO_BADGE: Record<
  (typeof INTELLIGENCE_VERTICALS)[number]['accentTone'],
  'cyan' | 'emerald' | 'amber' | 'rose' | 'neutral'
> = {
  cyan: 'cyan',
  emerald: 'emerald',
  indigo: 'cyan',
  amber: 'amber',
  rose: 'rose',
  sky: 'cyan',
  violet: 'neutral',
};

export default async function HomePage() {
  const supabaseHealth = await checkSupabaseHealth();

  const supabaseBadgeVariant =
    supabaseHealth.status === 'connected'
      ? 'emerald'
      : supabaseHealth.status === 'unconfigured'
        ? 'amber'
        : 'rose';

  return (
    <div className="bg-[#050a12]">
      {/* Preserved 141-Frame Smooth Scroll-Scrubbed Animation Hero */}
      <ScrollSequenceShowcase supabaseStatus={supabaseHealth.status} />

      {/* Seven Core Coverage Verticals */}
      <section
        id="verticals"
        className="scroll-mt-16 border-t border-slate-800/80 bg-[radial-gradient(ellipse_at_top,rgba(56,189,248,0.10),transparent_55%)] py-16 sm:py-20"
      >
        <Container className="space-y-10">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <SectionHeading
              eyebrow="CORE COVERAGE ARCHITECTURE"
              title="Seven Intelligence Verticals"
              description="Canonical domain modules configured for India-first business, capital market, technology, policy, infrastructure, developer, and research coverage."
            />
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="cyan">{SITE_CONFIG.regionFocus}</Badge>
              <Badge variant={supabaseBadgeVariant}>
                Supabase: {supabaseHealth.status.toUpperCase()}
              </Badge>
            </div>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {INTELLIGENCE_VERTICALS.map((vertical) => (
              <Card key={vertical.slug}>
                <CardHeader className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs text-slate-400">VERTICAL {vertical.code}</span>
                  <Badge variant={TONE_TO_BADGE[vertical.accentTone]}>{vertical.shortLabel}</Badge>
                </CardHeader>

                <CardBody className="space-y-3">
                  <h3 className="font-display text-lg font-semibold text-white">{vertical.name}</h3>
                  <p className="text-sm leading-relaxed text-slate-400">{vertical.summary}</p>
                  <ul className="space-y-1.5 pt-2 font-mono text-[11px] text-slate-300">
                    {vertical.coverageFocus.map((item) => (
                      <li key={item} className="flex items-center gap-2">
                        <span className="h-1 w-1 rounded-full bg-sky-400" aria-hidden="true" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </CardBody>

                <CardFooter className="flex items-center justify-between">
                  <span className="font-mono text-[11px] text-slate-500">
                    /verticals/{vertical.slug}
                  </span>
                  <Button href={`/verticals/${vertical.slug}`} variant="ghost" size="sm">
                    Open Module →
                  </Button>
                </CardFooter>
              </Card>
            ))}
          </div>
        </Container>
      </section>

      {/* Foundation & Integration Readiness */}
      <section className="border-t border-slate-800/80 py-16 sm:py-20">
        <Container className="space-y-10">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <SectionHeading
              eyebrow="PHASE 01 // ENGINEERING FOUNDATION"
              title="System Readiness & Architecture Boundaries"
              description="Real runtime verification across Next.js App Router, strict TypeScript, Tailwind CSS v4, Supabase SSR/Storage, API error handling, and the 141-frame canvas animation."
            />
            <Button href="/#sequence" variant="secondary" size="sm">
              Replay Scroll Sequence ↑
            </Button>
          </div>

          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            <Card>
              <CardHeader className="flex items-center justify-between">
                <span className="font-mono text-xs text-slate-400">SUPABASE INTEGRATION</span>
                <Badge variant={supabaseBadgeVariant}>{supabaseHealth.status}</Badge>
              </CardHeader>
              <CardBody className="space-y-3 text-sm text-slate-300">
                <p>{supabaseHealth.message}</p>
                <dl className="grid grid-cols-2 gap-3 border-t border-slate-800/80 pt-3 font-mono text-xs">
                  <div>
                    <dt className="text-slate-500">PUBLIC ENV</dt>
                    <dd className="text-white">
                      {supabaseHealth.publicConfigured ? 'Configured' : 'Awaiting Keys'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">ADMIN KEY</dt>
                    <dd className="text-white">
                      {supabaseHealth.adminConfigured ? 'Server-Only Ready' : 'Not Set'}
                    </dd>
                  </div>
                </dl>
              </CardBody>
            </Card>

            <Card>
              <CardHeader className="flex items-center justify-between">
                <span className="font-mono text-xs text-slate-400">API &amp; ERROR BOUNDARY</span>
                <Badge variant="emerald">Active</Badge>
              </CardHeader>
              <CardBody className="space-y-2 text-sm text-slate-300">
                <p>
                  Typed <code className="font-mono text-sky-300">AppError</code> hierarchy, safe
                  client request wrapper with timeouts, and standardized JSON envelopes at{' '}
                  <code className="font-mono text-sky-300">/api/health</code>.
                </p>
                <p className="font-mono text-xs text-slate-500">
                  Stack traces and service keys are never leaked to client responses.
                </p>
              </CardBody>
            </Card>

            <Card>
              <CardHeader className="flex items-center justify-between">
                <span className="font-mono text-xs text-slate-400">141-FRAME CANVAS ENGINE</span>
                <Badge variant="cyan">Active</Badge>
              </CardHeader>
              <CardBody className="space-y-3 text-sm text-slate-300">
                <p>
                  Prioritized bitmap caching, inertial scroll damping, sub-frame optical blending,
                  and interactive chapter scrubbing preserved natively in Next.js and{' '}
                  <code className="font-mono text-sky-300">server.mjs</code>.
                </p>
                <a
                  href="/index.html"
                  className="inline-block font-mono text-xs text-sky-300 hover:text-sky-200"
                >
                  Open standalone HTML showcase →
                </a>
              </CardBody>
            </Card>
          </div>
        </Container>
      </section>
    </div>
  );
}
