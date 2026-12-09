import { useEffect, useState } from 'react';
import { Loader2, Wrench, X } from 'lucide-react';
import { TREATMENT_CATEGORIES } from '../data/seedData';
import { translateSupabaseError } from '../utils/supabaseService';
import { ActionButton, BackButton, ErrorAlert, IconButton } from './ui';

export default function AddTreatmentModal({
  vehicle,
  initialValues,
  onClose,
  onSubmitTreatment,
}) {
  const [date, setDate] = useState(
    () => initialValues?.date || new Date().toISOString().split('T')[0]
  );
  const [category, setCategory] = useState(
    () => initialValues?.category || TREATMENT_CATEGORIES[0]
  );
  const [title, setTitle] = useState(() => initialValues?.title || '');
  const [odometer, setOdometer] = useState(() => String(vehicle.odometer));
  const [cost, setCost] = useState(() =>
    initialValues?.cost !== undefined && initialValues?.cost !== null
      ? String(initialValues.cost)
      : ''
  );
  const [notes, setNotes] = useState(() => initialValues?.notes || '');
  const [isSaving, setIsSaving] = useState(false);
  const [errorState, setErrorState] = useState(null); // { message, guidance, canRetry }

  useEffect(() => {
    function handleKeyDown(e) {
      if (e.key === 'Escape' && !isSaving) {
        onClose();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isSaving, onClose]);

  async function saveTreatment() {
    if (!date) {
      setErrorState({
        message: 'יש לבחור את תאריך הטיפול.',
        guidance: 'בחרו תאריך בלוח השנה.',
        canRetry: false,
      });
      return;
    }
    if (!title.trim()) {
      setErrorState({
        message: 'יש להזין כותרת או סיכום לטיפול.',
        guidance: 'לדוגמה: טיפול 100,000 + החלפת מצתים.',
        canRetry: false,
      });
      return;
    }
    const parsedCost = Number(cost);
    const parsedOdometer = Number(odometer);
    if (cost === '' || Number.isNaN(parsedCost) || parsedCost < 0) {
      setErrorState({
        message: 'יש להזין עלות תקינה בש״ח (0 ומעלה).',
        guidance: 'הזינו את הסכום הכולל מהחשבונית.',
        canRetry: false,
      });
      return;
    }
    if (odometer.trim() === '' || Number.isNaN(parsedOdometer) || parsedOdometer < 0) {
      setErrorState({
        message: 'יש להזין קילומטראז׳ תקין.',
        guidance: 'הזינו את מד האוץ בעת ביצוע הטיפול.',
        canRetry: false,
      });
      return;
    }

    setErrorState(null);
    setIsSaving(true);
    try {
      await onSubmitTreatment({
        vehicleId: vehicle.id,
        date,
        category,
        title: title.trim(),
        odometer: Math.round(parsedOdometer),
        cost: Math.round(parsedCost),
        notes: notes.trim(),
      });
      onClose();
    } catch (err) {
      setErrorState({
        message: translateSupabaseError(err, 'לא ניתן לשמור את הטיפול כרגע.'),
        guidance: 'בדקו את החיבור לאינטרנט ונסו שוב.',
        canRetry: true,
      });
    } finally {
      setIsSaving(false);
    }
  }

  function handleSubmit(e) {
    e.preventDefault();
    saveTreatment();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-treatment-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSaving) onClose();
      }}
    >
      <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-2xl border border-slate-200 bg-white p-5 shadow-xl sm:rounded-2xl sm:p-6">
        <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2.5">
            <BackButton
              variant="ghost"
              label="חזרה"
              onClick={onClose}
              disabled={isSaving}
              className="px-2.5"
            />
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
                <Wrench className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
              </div>
              <div>
                <h3 id="add-treatment-title" className="text-base font-bold text-slate-900">
                  הוספת טיפול חדש
                </h3>
                <p className="text-xs text-slate-500">{vehicle.name}</p>
              </div>
            </div>
          </div>

          <IconButton
            onClick={onClose}
            disabled={isSaving}
            aria-label="סגור טופס"
          >
            <X className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
          </IconButton>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {errorState && (
            <ErrorAlert
              message={errorState.message}
              guidance={errorState.guidance}
              onRetry={errorState.canRetry ? saveTreatment : undefined}
              isRetrying={isSaving}
              onDismiss={() => setErrorState(null)}
            />
          )}

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div>
              <label htmlFor="tr-date" className="mb-1.5 block text-xs font-semibold text-slate-700">
                תאריך *
              </label>
              <input
                id="tr-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                disabled={isSaving}
                className="h-11 w-full rounded-xl border border-slate-300 px-3.5 text-sm text-slate-900 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20 disabled:bg-slate-50"
              />
            </div>

            <div>
              <label
                htmlFor="tr-category"
                className="mb-1.5 block text-xs font-semibold text-slate-700"
              >
                קטגוריה *
              </label>
              <select
                id="tr-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                disabled={isSaving}
                className="h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20 disabled:bg-slate-50"
              >
                {TREATMENT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="tr-title" className="mb-1.5 block text-xs font-semibold text-slate-700">
              מה בוצע בטיפול (סיכום) *
            </label>
            <input
              id="tr-title"
              type="text"
              placeholder="לדוגמה: טיפול 100,000 + החלפת מצתים"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              disabled={isSaving}
              className="h-11 w-full rounded-xl border border-slate-300 px-3.5 text-sm text-slate-900 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20 disabled:bg-slate-50"
            />
          </div>

          <div className="grid grid-cols-2 gap-3.5">
            <div>
              <label
                htmlFor="tr-odometer"
                className="mb-1.5 block text-xs font-semibold text-slate-700"
              >
                קילומטראז׳ בטיפול *
              </label>
              <input
                id="tr-odometer"
                type="number"
                value={odometer}
                onChange={(e) => setOdometer(e.target.value)}
                disabled={isSaving}
                className="h-11 w-full rounded-xl border border-slate-300 px-3.5 text-sm text-slate-900 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20 disabled:bg-slate-50"
              />
            </div>

            <div>
              <label htmlFor="tr-cost" className="mb-1.5 block text-xs font-semibold text-slate-700">
                עלות (₪) *
              </label>
              <input
                id="tr-cost"
                type="number"
                placeholder="950"
                value={cost}
                onChange={(e) => setCost(e.target.value)}
                disabled={isSaving}
                className="h-11 w-full rounded-xl border border-slate-300 px-3.5 text-sm text-slate-900 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20 disabled:bg-slate-50"
              />
            </div>
          </div>

          <div>
            <label htmlFor="tr-notes" className="mb-1.5 block text-xs font-semibold text-slate-700">
              טקסט חשבונית / שם מוסך והערות (אופציונלי)
            </label>
            <textarea
              id="tr-notes"
              rows={3}
              placeholder="מוסך השלום · פירוט חלקים שהוחלפו, טקסט מקורי מהחשבונית או המלצות לטיפול הבא..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              disabled={isSaving}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm leading-relaxed text-slate-900 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20 disabled:bg-slate-50"
            />
          </div>

          <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end">
            <ActionButton
              variant="secondary"
              onClick={onClose}
              disabled={isSaving}
            >
              ביטול
            </ActionButton>
            <ActionButton
              type="submit"
              variant="primary"
              disabled={isSaving}
            >
              {isSaving && <Loader2 className="h-4 w-4 shrink-0 animate-spin" strokeWidth={2} aria-hidden="true" />}
              <span>{isSaving ? 'שומר...' : 'שמור טיפול'}</span>
            </ActionButton>
          </div>
        </form>
      </div>
    </div>
  );
}
