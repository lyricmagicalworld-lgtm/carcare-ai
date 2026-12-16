import { useState } from 'react';
import { AlertCircle, Loader2, Wrench, X } from 'lucide-react';
import { TREATMENT_CATEGORIES } from '../data/seedData';
import { formatKm } from '../utils/formatters';
import { translateSupabaseError } from '../utils/supabaseService';
import { ActionButton, BackButton, ErrorAlert, IconButton, ModalDialog } from './ui';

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
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState(null); // { message, guidance }

  function clearFieldError(field) {
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  }

  function validateFields() {
    const errors = {};
    const parsedCost = Number(cost);
    const parsedOdometer = Number(odometer);

    if (!date) {
      errors.date = 'יש לבחור את תאריך הטיפול.';
    }

    if (!title.trim()) {
      errors.title = 'יש להזין כותרת או סיכום לטיפול.';
    }

    if (odometer.trim() === '' || Number.isNaN(parsedOdometer)) {
      errors.odometer = 'יש להזין מספר קילומטרים תקין.';
    } else if (parsedOdometer < vehicle.odometer) {
      errors.odometer = `הקילומטראז׳ שהוזן נמוך מהקילומטראז׳ הנוכחי של הרכב (${formatKm(vehicle.odometer)}).`;
    } else if (parsedOdometer > 1500000) {
      errors.odometer = 'יש להזין קילומטראז׳ תקין (עד 1,500,000 ק״מ).';
    }

    if (String(cost).trim() === '' || Number.isNaN(parsedCost)) {
      errors.cost = 'יש להזין עלות תקינה בש״ח.';
    } else if (parsedCost < 0) {
      errors.cost = 'לא ניתן להזין עלות שלילית. יש להזין סכום מ-0 ש״ח ומעלה.';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  }

  async function saveTreatment() {
    setSubmitError(null);
    if (!validateFields()) {
      return;
    }

    const parsedCost = Number(cost);
    const parsedOdometer = Number(odometer);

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
      setSubmitError({
        message: translateSupabaseError(err, 'לא ניתן לשמור את הטיפול כרגע.'),
        guidance: 'בדקו את החיבור לאינטרנט ונסו שוב.',
      });
    } finally {
      setIsSaving(false);
    }
  }

  function handleSubmit(e) {
    e.preventDefault();
    saveTreatment();
  }

  const inputBaseClass =
    'h-12 w-full rounded-xl border px-3.5 text-base text-slate-900 placeholder:text-slate-500 focus:outline-none focus:ring-2 disabled:bg-slate-50';
  const inputNormalClass =
    'border-slate-300 bg-white focus:border-sky-700 focus:ring-sky-700/20';
  const inputErrorClass =
    'border-rose-400 bg-rose-50/40 focus:border-rose-600 focus:ring-rose-500/20';

  return (
    <ModalDialog
      isOpen
      onClose={onClose}
      disableClose={isSaving}
      labelledBy="add-treatment-title"
      maxWidthClass="max-w-lg"
    >
      <div className="flex items-center justify-between gap-2 border-b border-slate-200 pb-4">
        <div className="flex items-center gap-2.5">
          <BackButton
            variant="ghost"
            label="חזרה"
            onClick={onClose}
            disabled={isSaving}
            className="px-2.5"
          />
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-700">
              <Wrench className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
            </div>
            <div>
              <h2 id="add-treatment-title" className="text-base font-bold text-slate-900">
                הוספת טיפול חדש
              </h2>
              <p className="text-xs font-medium text-slate-600">{vehicle.name}</p>
            </div>
          </div>
        </div>

        <IconButton
          onClick={onClose}
          disabled={isSaving}
          aria-label="סגור טופס הוספת טיפול"
        >
          <X className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
        </IconButton>
      </div>

      <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
        {submitError && (
          <ErrorAlert
            message={submitError.message}
            guidance={submitError.guidance}
            onRetry={saveTreatment}
            isRetrying={isSaving}
            onDismiss={() => setSubmitError(null)}
          />
        )}

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <div>
            <label htmlFor="tr-date" className="mb-1.5 block text-xs font-semibold text-slate-800">
              תאריך *
            </label>
            <input
              id="tr-date"
              type="date"
              value={date}
              onChange={(e) => {
                setDate(e.target.value);
                clearFieldError('date');
              }}
              disabled={isSaving}
              aria-invalid={Boolean(fieldErrors.date)}
              aria-describedby={fieldErrors.date ? 'tr-date-error' : undefined}
              className={`${inputBaseClass} ${fieldErrors.date ? inputErrorClass : inputNormalClass}`}
            />
            {fieldErrors.date && (
              <p id="tr-date-error" role="alert" className="mt-1.5 flex items-start gap-1.5 text-xs font-semibold text-rose-800">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-700" strokeWidth={2} aria-hidden="true" />
                <span>{fieldErrors.date}</span>
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="tr-category"
              className="mb-1.5 block text-xs font-semibold text-slate-800"
            >
              קטגוריה *
            </label>
            <select
              id="tr-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              disabled={isSaving}
              className={`${inputBaseClass} ${inputNormalClass}`}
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
          <label htmlFor="tr-title" className="mb-1.5 block text-xs font-semibold text-slate-800">
            מה בוצע בטיפול (סיכום) *
          </label>
          <input
            id="tr-title"
            type="text"
            placeholder="לדוגמה: טיפול 100,000 + החלפת מצתים"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              clearFieldError('title');
            }}
            disabled={isSaving}
            aria-invalid={Boolean(fieldErrors.title)}
            aria-describedby={fieldErrors.title ? 'tr-title-error' : undefined}
            className={`${inputBaseClass} ${fieldErrors.title ? inputErrorClass : inputNormalClass}`}
          />
          {fieldErrors.title && (
            <p id="tr-title-error" role="alert" className="mt-1.5 flex items-start gap-1.5 text-xs font-semibold text-rose-800">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-700" strokeWidth={2} aria-hidden="true" />
              <span>{fieldErrors.title}</span>
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <div>
            <label
              htmlFor="tr-odometer"
              className="mb-1.5 block text-xs font-semibold text-slate-800"
            >
              קילומטראז׳ בטיפול *
            </label>
            <input
              id="tr-odometer"
              type="number"
              min={vehicle.odometer}
              value={odometer}
              onChange={(e) => {
                setOdometer(e.target.value);
                clearFieldError('odometer');
              }}
              disabled={isSaving}
              aria-invalid={Boolean(fieldErrors.odometer)}
              aria-describedby={fieldErrors.odometer ? 'tr-odometer-error' : 'tr-odometer-hint'}
              className={`${inputBaseClass} ${fieldErrors.odometer ? inputErrorClass : inputNormalClass}`}
            />
            {fieldErrors.odometer ? (
              <p id="tr-odometer-error" role="alert" className="mt-1.5 flex items-start gap-1.5 text-xs font-semibold text-rose-800">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-700" strokeWidth={2} aria-hidden="true" />
                <span>{fieldErrors.odometer}</span>
              </p>
            ) : (
              <p id="tr-odometer-hint" className="mt-1.5 text-xs font-medium text-slate-600">
                נוכחי: {formatKm(vehicle.odometer)} (ערך גבוה יותר יעדכן את הרכב)
              </p>
            )}
          </div>

          <div>
            <label htmlFor="tr-cost" className="mb-1.5 block text-xs font-semibold text-slate-800">
              עלות (₪) *
            </label>
            <input
              id="tr-cost"
              type="number"
              min="0"
              placeholder="950"
              value={cost}
              onChange={(e) => {
                setCost(e.target.value);
                clearFieldError('cost');
              }}
              disabled={isSaving}
              aria-invalid={Boolean(fieldErrors.cost)}
              aria-describedby={fieldErrors.cost ? 'tr-cost-error' : undefined}
              className={`${inputBaseClass} ${fieldErrors.cost ? inputErrorClass : inputNormalClass}`}
            />
            {fieldErrors.cost && (
              <p id="tr-cost-error" role="alert" className="mt-1.5 flex items-start gap-1.5 text-xs font-semibold text-rose-800">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-700" strokeWidth={2} aria-hidden="true" />
                <span>{fieldErrors.cost}</span>
              </p>
            )}
          </div>
        </div>

        <div>
          <label htmlFor="tr-notes" className="mb-1.5 block text-xs font-semibold text-slate-800">
            טקסט חשבונית / שם מוסך והערות (אופציונלי)
          </label>
          <textarea
            id="tr-notes"
            rows={3}
            placeholder="מוסך השלום · פירוט חלקים שהוחלפו, טקסט מקורי מהחשבונית או המלצות לטיפול הבא..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            disabled={isSaving}
            className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-base leading-relaxed text-slate-900 placeholder:text-slate-500 focus:border-sky-700 focus:outline-none focus:ring-2 focus:ring-sky-700/20 disabled:bg-slate-50"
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
    </ModalDialog>
  );
}
