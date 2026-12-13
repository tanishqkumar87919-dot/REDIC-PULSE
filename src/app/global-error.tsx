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
      <body className="flex min-h-screen items-center justify-center bg-[#171717] px-6 text-white">
        <div className="max-w-md space-y-4 rounded-[2px] border border-[#333331] bg-[#222222] p-8">
          <p className="font-mono text-xs tracking-widest text-[#FFD84D] uppercase">
            REDIC PULSE // GLOBAL RECOVERY
          </p>
          <h1 className="text-2xl font-semibold text-white">Application Recovery</h1>
          <p className="text-sm text-[#DEDCD4]">
            {error.message || 'A root-level rendering error occurred.'}
          </p>
          <button
            type="button"
            onClick={() => reset()}
            className="cursor-pointer rounded-[2px] border border-[#F5C518] bg-[#F5C518] px-4 py-2 text-sm font-semibold text-[#111111] transition-colors hover:bg-[#DDA80E]"
          >
            Reload Application
          </button>
        </div>
      </body>
    </html>
  );
}
