import { Loader2 } from 'lucide-react';

/**
 * Shared Hebrew loading indicator for React.Suspense boundaries.
 */
export default function LoadingFallback({
  variant = 'screen',
  message = 'טוען מסך...',
}) {
  if (variant === 'fullscreen') {
    return (
      <div
        dir="rtl"
        role="status"
        aria-live="polite"
        className="flex min-h-screen flex-col items-center justify-center bg-slate-50 p-4"
      >
        <Loader2 className="h-8 w-8 animate-spin text-sky-600" strokeWidth={2} aria-hidden="true" />
        <p className="mt-3 text-sm font-semibold text-slate-700">{message}</p>
      </div>
    );
  }

  if (variant === 'modal') {
    return (
      <div
        dir="rtl"
        role="status"
        aria-live="polite"
        className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
      >
        <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-4 shadow-xl">
          <Loader2 className="h-5 w-5 animate-spin text-sky-600" strokeWidth={2} aria-hidden="true" />
          <span className="text-sm font-semibold text-slate-700">{message}</span>
        </div>
      </div>
    );
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white py-16 text-center shadow-xs"
    >
      <Loader2 className="h-8 w-8 animate-spin text-sky-600" strokeWidth={2} aria-hidden="true" />
      <p className="mt-3 text-sm font-semibold text-slate-700">{message}</p>
    </div>
  );
}
