import { useEffect, useState } from 'react';
import { Car, Loader2, X } from 'lucide-react';
import { translateSupabaseError } from '../utils/supabaseService';
import { ActionButton, BackButton, ErrorAlert, IconButton } from './ui';

const CURRENT_YEAR = new Date().getFullYear();

export default function AddVehicleModal({ isOpen, onClose, onAddVehicle }) {
  const [nickname, setNickname] = useState('');
  const [makeModel, setMakeModel] = useState('');
  const [year, setYear] = useState(String(CURRENT_YEAR - 4));
  const [plate, setPlate] = useState('');
  const [odometer, setOdometer] = useState('45000');
  const [isSaving, setIsSaving] = useState(false);
  const [errorState, setErrorState] = useState(null); // { message, guidance, canRetry }

  useEffect(() => {
    if (!isOpen) return undefined;
    function handleKeyDown(e) {
      if (e.key === 'Escape' && !isSaving) {
        onClose();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isSaving, onClose]);

  if (!isOpen) return null;

  async function saveVehicle() {
    const trimmedMakeModel = makeModel.trim();
    const trimmedNickname = nickname.trim();
    const parsedYear = Number(year);
    const parsedOdometer = Number(odometer);

    if (!trimmedMakeModel && !trimmedNickname) {
      setErrorState({
        message: 'יש להזין יצרן ודגם או כינוי לרכב.',
        guidance: 'לדוגמה: טויוטה קורולה או מאזדה 3.',
        canRetry: false,
      });
      return;
    }
    if (!parsedYear || parsedYear < 1985 || parsedYear > new Date().getFullYear() + 1) {
      setErrorState({
        message: 'יש להזין שנת ייצור תקינה.',
        guidance: `שנת הייצור צריכה להיות בין 1985 ל-${new Date().getFullYear() + 1}.`,
        canRetry: false,
      });
      return;
    }
    if (odometer.trim() === '' || Number.isNaN(parsedOdometer) || parsedOdometer < 0) {
      setErrorState({
        message: 'יש להזין קילומטראז׳ תקין (0 ומעלה).',
        guidance: 'הזינו את קריאת מד האוץ הנוכחית של הרכב.',
        canRetry: false,
      });
      return;
    }

    setErrorState(null);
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
      setErrorState(null);
      onClose();
    } catch (err) {
      setErrorState({
        message: translateSupabaseError(err, 'לא ניתן לשמור את הרכב כרגע.'),
        guidance: 'בדקו את החיבור לאינטרנט ונסו שוב.',
        canRetry: true,
      });
    } finally {
      setIsSaving(false);
    }
  }

  function handleSubmit(e) {
    e.preventDefault();
    saveVehicle();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-vehicle-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSaving) onClose();
      }}
    >
      <div className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-t-2xl border border-slate-200 bg-white p-5 shadow-xl sm:rounded-2xl sm:p-6">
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
                <Car className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
              </div>
              <h2 id="add-vehicle-title" className="text-base font-bold text-slate-900">
                הוספת רכב חדש
              </h2>
            </div>
          </div>

          <IconButton
            onClick={onClose}
            disabled={isSaving}
            aria-label="סגור חלון"
          >
            <X className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
          </IconButton>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {errorState && (
            <ErrorAlert
              message={errorState.message}
              guidance={errorState.guidance}
              onRetry={errorState.canRetry ? saveVehicle : undefined}
              isRetrying={isSaving}
              onDismiss={() => setErrorState(null)}
            />
          )}

          <div>
            <label htmlFor="vehicle-make-model" className="mb-1.5 block text-xs font-semibold text-slate-700">
              יצרן ודגם *
            </label>
            <input
              id="vehicle-make-model"
              type="text"
              placeholder="לדוגמה: טויוטה קורולה / מאזדה 3"
              value={makeModel}
              onChange={(e) => setMakeModel(e.target.value)}
              disabled={isSaving}
              className="h-11 w-full rounded-xl border border-slate-300 px-3.5 text-sm text-slate-900 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20 disabled:bg-slate-50"
            />
          </div>

          <div>
            <label htmlFor="vehicle-nickname" className="mb-1.5 block text-xs font-semibold text-slate-700">
              כינוי לרכב (אופציונלי)
            </label>
            <input
              id="vehicle-nickname"
              type="text"
              placeholder="לדוגמה: רכב משפחתי"
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              disabled={isSaving}
              className="h-11 w-full rounded-xl border border-slate-300 px-3.5 text-sm text-slate-900 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20 disabled:bg-slate-50"
            />
          </div>

          <div className="grid grid-cols-2 gap-3.5">
            <div>
              <label htmlFor="vehicle-year" className="mb-1.5 block text-xs font-semibold text-slate-700">
                שנת ייצור *
              </label>
              <input
                id="vehicle-year"
                type="number"
                value={year}
                onChange={(e) => setYear(e.target.value)}
                disabled={isSaving}
                className="h-11 w-full rounded-xl border border-slate-300 px-3.5 text-sm text-slate-900 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20 disabled:bg-slate-50"
              />
            </div>

            <div>
              <label htmlFor="vehicle-odometer" className="mb-1.5 block text-xs font-semibold text-slate-700">
                קילומטראז׳ נוכחי *
              </label>
              <input
                id="vehicle-odometer"
                type="number"
                value={odometer}
                onChange={(e) => setOdometer(e.target.value)}
                disabled={isSaving}
                className="h-11 w-full rounded-xl border border-slate-300 px-3.5 text-sm text-slate-900 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20 disabled:bg-slate-50"
              />
            </div>
          </div>

          <div>
            <label htmlFor="vehicle-plate" className="mb-1.5 block text-xs font-semibold text-slate-700">
              מספר רישוי (דמה)
            </label>
            <input
              id="vehicle-plate"
              type="text"
              placeholder="00-999-00 (דמה)"
              value={plate}
              onChange={(e) => setPlate(e.target.value)}
              disabled={isSaving}
              className="h-11 w-full rounded-xl border border-slate-300 px-3.5 text-sm text-slate-900 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20 disabled:bg-slate-50"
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
              <span>{isSaving ? 'שומר...' : 'שמור רכב'}</span>
            </ActionButton>
          </div>
        </form>
      </div>
    </div>
  );
}
