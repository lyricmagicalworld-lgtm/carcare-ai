import { useState } from 'react';
import { Car, Loader2, X } from 'lucide-react';
import { translateSupabaseError } from '../utils/supabaseService';

const CURRENT_YEAR = new Date().getFullYear();

export default function AddVehicleModal({ isOpen, onClose, onAddVehicle }) {
  const [nickname, setNickname] = useState('');
  const [makeModel, setMakeModel] = useState('');
  const [year, setYear] = useState(String(CURRENT_YEAR - 4));
  const [plate, setPlate] = useState('');
  const [odometer, setOdometer] = useState('45000');
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  async function handleSubmit(e) {
    e.preventDefault();
    const trimmedMakeModel = makeModel.trim();
    const trimmedNickname = nickname.trim();
    const parsedYear = Number(year);
    const parsedOdometer = Number(odometer);

    if (!trimmedMakeModel && !trimmedNickname) {
      setError('יש להזין יצרן ודגם או כינוי לרכב.');
      return;
    }
    if (!parsedYear || parsedYear < 1985 || parsedYear > new Date().getFullYear() + 1) {
      setError('יש להזין שנת ייצור תקינה.');
      return;
    }
    if (Number.isNaN(parsedOdometer) || parsedOdometer < 0) {
      setError('יש להזין קילומטראז׳ תקין.');
      return;
    }

    setError('');
    setIsSaving(true);
    try {
      await onAddVehicle({
        nickname: trimmedNickname || trimmedMakeModel,
        makeModel: trimmedMakeModel || trimmedNickname,
        year: parsedYear,
        plate: plate.trim() || '00-999-00 (דמה)',
        odometer: Math.round(parsedOdometer),
      });

      setNickname('');
      setMakeModel('');
      setPlate('');
      setError('');
      onClose();
    } catch (err) {
      setError(translateSupabaseError(err, 'לא ניתן לשמור את הרכב. נסו שוב.'));
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 p-0 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-vehicle-title"
    >
      <div className="w-full max-w-md rounded-t-2xl bg-white p-5 shadow-xl sm:rounded-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-50 text-sky-600">
              <Car className="h-4 w-4" aria-hidden="true" />
            </div>
            <h2 id="add-vehicle-title" className="text-base font-bold text-slate-900">
              הוספת רכב חדש
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSaving}
            aria-label="סגור חלון"
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
          {error && (
            <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
              {error}
            </p>
          )}

          <div>
            <label htmlFor="vehicle-make-model" className="mb-1 block text-xs font-semibold text-slate-700">
              יצרן ודגם *
            </label>
            <input
              id="vehicle-make-model"
              type="text"
              placeholder="לדוגמה: טויוטה קורולה / מאזדה 3"
              value={makeModel}
              onChange={(e) => setMakeModel(e.target.value)}
              disabled={isSaving}
              className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm text-slate-900 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
            />
          </div>

          <div>
            <label htmlFor="vehicle-nickname" className="mb-1 block text-xs font-semibold text-slate-700">
              כינוי לרכב (אופציונלי)
            </label>
            <input
              id="vehicle-nickname"
              type="text"
              placeholder="לדוגמה: רכב משפחתי"
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              disabled={isSaving}
              className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm text-slate-900 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="vehicle-year" className="mb-1 block text-xs font-semibold text-slate-700">
                שנת ייצור *
              </label>
              <input
                id="vehicle-year"
                type="number"
                value={year}
                onChange={(e) => setYear(e.target.value)}
                disabled={isSaving}
                className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm text-slate-900 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
              />
            </div>

            <div>
              <label htmlFor="vehicle-odometer" className="mb-1 block text-xs font-semibold text-slate-700">
                קילומטראז׳ נוכחי *
              </label>
              <input
                id="vehicle-odometer"
                type="number"
                value={odometer}
                onChange={(e) => setOdometer(e.target.value)}
                disabled={isSaving}
                className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm text-slate-900 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
              />
            </div>
          </div>

          <div>
            <label htmlFor="vehicle-plate" className="mb-1 block text-xs font-semibold text-slate-700">
              מספר רישוי (דמה)
            </label>
            <input
              id="vehicle-plate"
              type="text"
              placeholder="00-999-00 (דמה)"
              value={plate}
              onChange={(e) => setPlate(e.target.value)}
              disabled={isSaving}
              className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm text-slate-900 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
            >
              ביטול
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="inline-flex items-center gap-2 rounded-xl bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {isSaving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              <span>{isSaving ? 'שומר...' : 'שמור רכב'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
