import { ShieldCheck } from 'lucide-react';

export default function Footer({ onOpenAccessibility, className = '' }) {
  return (
    <footer
      className={`border-t border-slate-200 bg-white/90 text-slate-700 ${className}`}
    >
      <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-3 px-4 py-4 text-xs sm:px-6">
        <p className="font-medium text-slate-700">
          CarCare AI · ניהול תחזוקת רכב חכם בעברית (ת״י 5568 / WCAG 2.0 AA)
        </p>

        <button
          type="button"
          onClick={onOpenAccessibility}
          className="inline-flex h-10 items-center gap-2 rounded-xl border border-slate-300 bg-white px-3.5 text-xs font-bold text-slate-800 underline-offset-4 transition hover:border-sky-700 hover:bg-sky-50 hover:text-sky-900 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-700 focus-visible:ring-offset-2"
        >
          <ShieldCheck className="h-4 w-4 shrink-0 text-sky-700" strokeWidth={2} aria-hidden="true" />
          <span>הצהרת נגישות</span>
        </button>
      </div>
    </footer>
  );
}
