import { Car, Loader2, Plus, Sparkles } from 'lucide-react';
import { ActionButton } from './ui';

export default function EmptyVehiclesState({
  isSeeding,
  onSeedDemoData,
  onOpenAddVehicle,
}) {
  return (
    <section
      aria-label="אין רכבים בחשבון"
      className="mx-auto mt-6 max-w-xl rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-xs sm:p-8"
    >
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-sky-50 text-sky-600">
        <Car className="h-7 w-7" strokeWidth={2} aria-hidden="true" />
      </div>

      <h2 className="mt-4 text-xl font-extrabold text-slate-900">
        ברוכים הבאים ל-CarCare AI!
      </h2>
      <p className="mt-2 text-sm leading-relaxed text-slate-600">
        עדיין אין רכבים רשומים בחשבון שלך. אפשר להוסיף רכב חדש ידנית, או לטעון בלחיצה אחת נתוני
        דמה מלאים הכוללים רכב לדוגמה, 3 טיפולים ו-2 תזכורות.
      </p>

      <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
        <ActionButton
          variant="primary"
          onClick={onSeedDemoData}
          disabled={isSeeding}
        >
          {isSeeding ? (
            <>
              <Loader2 className="h-4 w-4 shrink-0 animate-spin" strokeWidth={2} aria-hidden="true" />
              <span>טוען נתוני דמה...</span>
            </>
          ) : (
            <>
              <Sparkles className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
              <span>טען נתוני דמה לרכב</span>
            </>
          )}
        </ActionButton>

        <ActionButton
          variant="secondary"
          onClick={onOpenAddVehicle}
          disabled={isSeeding}
        >
          <Plus className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
          <span>הוסף רכב משלך</span>
        </ActionButton>
      </div>
    </section>
  );
}
