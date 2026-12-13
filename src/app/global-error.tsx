'use client';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en" data-theme="dark">
      <body className="flex min-h-screen items-center justify-center bg-[#08111f] px-6 text-slate-100">
        <div className="max-w-md space-y-4 rounded-lg border border-slate-800 bg-[#0e1726] p-8">
          <p className="font-mono text-xs tracking-widest text-rose-400 uppercase">
            REDIC PULSE // GLOBAL RECOVERY
          </p>
          <h1 className="text-2xl font-semibold text-white">Application Recovery</h1>
          <p className="text-sm text-slate-300">
            {error.message || 'A root-level rendering error occurred.'}
          </p>
          <button
            type="button"
            onClick={() => reset()}
            className="rounded-md border border-blue-500 bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
          >
            Reload Application
          </button>
        </div>
      </body>
    </html>
  );
}
