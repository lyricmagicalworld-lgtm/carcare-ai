import { useState } from 'react';
import { X } from 'lucide-react';
import { TREATMENT_CATEGORIES } from '../data/seedData';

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
  const [cost, setCost] = useState('');
  const [garage, setGarage] = useState('');
  const [notes, setNotes] = useState(() => initialValues?.notes || '');
  const [formError, setFormError] = useState('');

  function handleSubmit(e) {
    e.preventDefault();
    if (!title.trim()) {
      setFormError('יש להזין כותרת או תיאור לטיפול.');
      return;
    }
    const parsedCost = Number(cost);
    const parsedOdometer = Number(odometer);
    if (cost === '' || Number.isNaN(parsedCost) || parsedCost < 0) {
      setFormError('יש להזין עלות תקינה בש״ח.');
      return;
    }
    if (Number.isNaN(parsedOdometer) || parsedOdometer < 0) {
      setFormError('יש להזין קילומטראז׳ תקין.');
      return;
    }

    onSubmitTreatment({
      vehicleId: vehicle.id,
      date,
      category,
      title: title.trim(),
      odometer: Math.round(parsedOdometer),
      cost: Math.round(parsedCost),
      garage: garage.trim(),
      notes: notes.trim(),
    });

    onClose();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 p-0 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-treatment-title"
    >
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-t-2xl bg-white p-5 shadow-xl sm:rounded-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h3 id="add-treatment-title" className="text-base font-bold text-slate-900">
            הוספת טיפול חדש · {vehicle.name}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="סגור טופס"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
          {formError && (
            <p className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
              {formError}
            </p>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="tr-date" className="mb-1 block text-xs font-semibold text-slate-700">
                תאריך *
              </label>
              <input
                id="tr-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm text-slate-900 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
              />
            </div>

            <div>
              <label
                htmlFor="tr-category"
                className="mb-1 block text-xs font-semibold text-slate-700"
              >
                קטגוריה *
              </label>
              <select
                id="tr-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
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
            <label htmlFor="tr-title" className="mb-1 block text-xs font-semibold text-slate-700">
              מה בוצע בטיפול *
            </label>
            <input
              id="tr-title"
              type="text"
              placeholder="לדוגמה: טיפול 100,000 + החלפת מצתים"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm text-slate-900 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="tr-odometer"
                className="mb-1 block text-xs font-semibold text-slate-700"
              >
                קילומטראז׳ בטיפול *
              </label>
              <input
                id="tr-odometer"
                type="number"
                value={odometer}
                onChange={(e) => setOdometer(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm text-slate-900 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
              />
            </div>

            <div>
              <label htmlFor="tr-cost" className="mb-1 block text-xs font-semibold text-slate-700">
                עלות (₪) *
              </label>
              <input
                id="tr-cost"
                type="number"
                placeholder="950"
                value={cost}
                onChange={(e) => setCost(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm text-slate-900 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
              />
            </div>
          </div>

          <div>
            <label htmlFor="tr-garage" className="mb-1 block text-xs font-semibold text-slate-700">
              שם מוסך / מכון (אופציונלי)
            </label>
            <input
              id="tr-garage"
              type="text"
              placeholder="לדוגמה: מוסך השלום"
              value={garage}
              onChange={(e) => setGarage(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm text-slate-900 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
            />
          </div>

          <div>
            <label htmlFor="tr-notes" className="mb-1 block text-xs font-semibold text-slate-700">
              הערות (אופציונלי)
            </label>
            <textarea
              id="tr-notes"
              rows={2}
              placeholder="פירוט חלקים שהוחלפו, אחריות או המלצות לטיפול הבא..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              ביטול
            </button>
            <button
              type="submit"
              className="rounded-xl bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-sky-700"
            >
              שמור טיפול
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
