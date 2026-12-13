'use client';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body className="flex min-h-screen items-center justify-center bg-[#050a12] px-6 text-slate-100">
        <div className="max-w-md space-y-4 rounded-2xl border border-slate-800 bg-slate-950 p-8">
          <p className="font-mono text-xs tracking-widest text-rose-400 uppercase">
            REDIC PULSE // GLOBAL RECOVERY
          </p>
          <h1 className="text-2xl font-semibold text-white">Application Recovery</h1>
          <p className="text-sm text-slate-400">
            {error.message || 'A root-level rendering error occurred.'}
          </p>
          <button
            type="button"
            onClick={() => reset()}
            className="rounded-full border border-sky-400/50 bg-sky-500/20 px-4 py-2 text-sm font-medium text-white hover:bg-sky-500/30"
          >
            Reload Application
          </button>
        </div>
      </body>
    </html>
  );
}
