import { useState } from 'react';
import { AlertCircle, Car, CheckCircle2, Loader2, Search, X } from 'lucide-react';
import { translateSupabaseError } from '../utils/supabaseService';
import { ActionButton, BackButton, ErrorAlert, IconButton, ModalDialog } from './ui';

const CURRENT_YEAR = new Date().getFullYear();
const GOV_VEHICLE_RESOURCE_ID = '053cea08-09bc-40ec-8f7a-156f0677aff3';

export default function AddVehicleModal({ isOpen, onClose, onAddVehicle }) {
  const [nickname, setNickname] = useState('');
  const [makeModel, setMakeModel] = useState('');
  const [year, setYear] = useState(String(CURRENT_YEAR - 4));
  const [plate, setPlate] = useState('');
  const [odometer, setOdometer] = useState('45000');
  const [isSaving, setIsSaving] = useState(false);
  const [isLookingUp, setIsLookingUp] = useState(false);
  const [lookupError, setLookupError] = useState('');
  const [lookupSuccess, setLookupSuccess] = useState('');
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
    const trimmedMakeModel = makeModel.trim();
    const trimmedPlate = plate.trim();
    const cleanPlate = trimmedPlate.replace(/[-\s]/g, '');
    const parsedYear = Number(year);
    const parsedOdometer = Number(odometer);

    if (trimmedMakeModel.length < 2 || /^\d+$/.test(trimmedMakeModel)) {
      errors.makeModel = 'יש להזין יצרן ודגם תקין (לפחות 2 תווים, לא ספרות בלבד).';
    }
    if (
      year.trim() === '' ||
      Number.isNaN(parsedYear) ||
      !Number.isInteger(parsedYear) ||
      parsedYear < 1950 ||
      parsedYear > CURRENT_YEAR + 1
    ) {
      errors.year = `שנת הייצור חייבת להיות בין 1950 ל-${CURRENT_YEAR + 1}.`;
    }
    if (odometer.trim() === '' || Number.isNaN(parsedOdometer) || parsedOdometer < 0) {
      errors.odometer = 'יש להזין קילומטראז׳ תקין (0 ומעלה).';
    }
    if (trimmedPlate !== '' && !/^\d{7,8}$/.test(cleanPlate)) {
      errors.plate = 'מספר רישוי חייב להכיל 7 או 8 ספרות בלבד (ניתן להזין עם מקפים או רווחים).';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  }

  async function saveVehicle() {
    setSubmitError(null);
    if (!validateFields()) {
      return;
    }

    const trimmedMakeModel = makeModel.trim();
    const trimmedNickname = nickname.trim();
    const parsedYear = Number(year);
    const parsedOdometer = Number(odometer);

    setIsSaving(true);
    try {
      await onAddVehicle({
        nickname: trimmedNickname || trimmedMakeModel,
        makeModel: trimmedMakeModel,
        year: parsedYear,
        plate: plate.trim() || 'ללא מספר רישוי',
        odometer: Math.round(parsedOdometer),
      });

      setNickname('');
      setMakeModel('');
      setPlate('');
      setFieldErrors({});
      setSubmitError(null);
      onClose();
    } catch (err) {
      setSubmitError({
        message: translateSupabaseError(err, 'לא ניתן לשמור את הרכב כרגע.'),
        guidance: 'בדקו את החיבור לאינטרנט ונסו שוב.',
      });
    } finally {
      setIsSaving(false);
    }
  }

  function handleSubmit(e) {
    e.preventDefault();
    saveVehicle();
  }

  async function handleLookupVehicle() {
    setLookupError('');
    setLookupSuccess('');

    const cleanPlate = plate.replace(/[-\s]/g, '').trim();
    if (!/^\d{7,8}$/.test(cleanPlate)) {
      setLookupError('יש להזין מספר רישוי ישראלי תקין (7 או 8 ספרות, ניתן עם מקפים או רווחים).');
      return;
    }

    const baseUrl = import.meta.env.VITE_GOV_VEHICLE_API_URL;
    if (!baseUrl) {
      setLookupError('כתובת ה-API של משרד התחבורה אינה מוגדרת בקובץ הסביבה.');
      return;
    }
    const params = new URLSearchParams({
      resource_id: GOV_VEHICLE_RESOURCE_ID,
      filters: JSON.stringify({ mispar_rechev: Number.parseInt(cleanPlate, 10) }),
    });

    setIsLookingUp(true);
    try {
      const response = await fetch(`${baseUrl}?${params.toString()}`);
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const data = await response.json();
      const record = data?.success ? data?.result?.records?.[0] : null;

      if (!record) {
        setLookupError('לא נמצאו נתונים עבור מספר רישוי זה במאגר משרד התחבורה.');
        return;
      }

      const fullModel = [record.tozeret_nm, record.kinuy_mishari]
        .filter(Boolean)
        .join(' ')
        .trim();
      if (fullModel) {
        setMakeModel(fullModel);
        clearFieldError('makeModel');
      }
      if (record.shnat_yitzur) {
        setYear(String(record.shnat_yitzur));
        clearFieldError('year');
      }

      const fuelText = record.sug_delek_nm ? `סוג דלק: ${record.sug_delek_nm}` : 'סוג דלק: לא צוין';
      const testDateText = record.tokef_dt
        ? `תוקף טסט: ${String(record.tokef_dt).split('T')[0]}`
        : 'תוקף טסט: לא צוין';
      setLookupSuccess(`פרטי הרכב נשלפו בהצלחה! ${fuelText} · ${testDateText}`);
    } catch {
      setLookupError('אירעה שגיאת תקשורת מול מאגר משרד התחבורה. בדקו את החיבור לאינטרנט ונסו שוב.');
    } finally {
      setIsLookingUp(false);
    }
  }

  const inputBaseClass =
    'h-12 w-full rounded-xl border px-3.5 text-base text-slate-900 placeholder:text-slate-500 focus:outline-none focus:ring-2 disabled:bg-slate-50';
  const inputNormalClass =
    'border-slate-300 bg-white focus:border-sky-700 focus:ring-sky-700/20';
  const inputErrorClass =
    'border-rose-400 bg-rose-50/40 focus:border-rose-600 focus:ring-rose-500/20';

  return (
    <ModalDialog
      isOpen={isOpen}
      onClose={onClose}
      disableClose={isSaving}
      labelledBy="add-vehicle-title"
      maxWidthClass="max-w-md"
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
          aria-label="סגור חלון הוספת רכב"
        >
          <X className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
        </IconButton>
      </div>

      <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
        {submitError && (
          <ErrorAlert
            message={submitError.message}
            guidance={submitError.guidance}
            onRetry={saveVehicle}
            isRetrying={isSaving}
            onDismiss={() => setSubmitError(null)}
          />
        )}

        <div>
          <label htmlFor="vehicle-make-model" className="mb-1.5 block text-xs font-semibold text-slate-800">
            יצרן ודגם *
          </label>
          <input
            id="vehicle-make-model"
            type="text"
            placeholder="לדוגמה: טויוטה קורולה / מאזדה 3"
            value={makeModel}
            onChange={(e) => {
              setMakeModel(e.target.value);
              clearFieldError('makeModel');
            }}
            disabled={isSaving}
            aria-invalid={Boolean(fieldErrors.makeModel)}
            aria-describedby={fieldErrors.makeModel ? 'vehicle-make-model-error' : undefined}
            className={`${inputBaseClass} ${fieldErrors.makeModel ? inputErrorClass : inputNormalClass}`}
          />
          {fieldErrors.makeModel && (
            <p id="vehicle-make-model-error" role="alert" className="mt-1.5 flex items-start gap-1.5 text-xs font-semibold text-rose-800">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-700" strokeWidth={2} aria-hidden="true" />
              <span>{fieldErrors.makeModel}</span>
            </p>
          )}
        </div>

        <div>
          <label htmlFor="vehicle-nickname" className="mb-1.5 block text-xs font-semibold text-slate-800">
            כינוי לרכב (אופציונלי)
          </label>
          <input
            id="vehicle-nickname"
            type="text"
            placeholder="לדוגמה: רכב משפחתי"
            value={nickname}
            onChange={(e) => {
              setNickname(e.target.value);
            }}
            disabled={isSaving}
            className={`${inputBaseClass} ${inputNormalClass}`}
          />
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <div>
            <label htmlFor="vehicle-year" className="mb-1.5 block text-xs font-semibold text-slate-800">
              שנת ייצור *
            </label>
            <input
              id="vehicle-year"
              type="number"
              min="1950"
              max={CURRENT_YEAR + 1}
              value={year}
              onChange={(e) => {
                setYear(e.target.value);
                clearFieldError('year');
              }}
              disabled={isSaving}
              aria-invalid={Boolean(fieldErrors.year)}
              aria-describedby={fieldErrors.year ? 'vehicle-year-error' : undefined}
              className={`${inputBaseClass} ${fieldErrors.year ? inputErrorClass : inputNormalClass}`}
            />
            {fieldErrors.year && (
              <p id="vehicle-year-error" role="alert" className="mt-1.5 flex items-start gap-1.5 text-xs font-semibold text-rose-800">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-700" strokeWidth={2} aria-hidden="true" />
                <span>{fieldErrors.year}</span>
              </p>
            )}
          </div>

          <div>
            <label htmlFor="vehicle-odometer" className="mb-1.5 block text-xs font-semibold text-slate-800">
              קילומטראז׳ נוכחי *
            </label>
            <input
              id="vehicle-odometer"
              type="number"
              min="0"
              value={odometer}
              onChange={(e) => {
                setOdometer(e.target.value);
                clearFieldError('odometer');
              }}
              disabled={isSaving}
              aria-invalid={Boolean(fieldErrors.odometer)}
              aria-describedby={fieldErrors.odometer ? 'vehicle-odometer-error' : undefined}
              className={`${inputBaseClass} ${fieldErrors.odometer ? inputErrorClass : inputNormalClass}`}
            />
            {fieldErrors.odometer && (
              <p id="vehicle-odometer-error" role="alert" className="mt-1.5 flex items-start gap-1.5 text-xs font-semibold text-rose-800">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-700" strokeWidth={2} aria-hidden="true" />
                <span>{fieldErrors.odometer}</span>
              </p>
            )}
          </div>
        </div>

        <div>
          <label htmlFor="vehicle-plate" className="mb-1.5 block text-xs font-semibold text-slate-800">
            מספר רישוי
          </label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              id="vehicle-plate"
              type="text"
              dir="ltr"
              placeholder="00-999-00"
              value={plate}
              onChange={(e) => {
                setPlate(e.target.value);
                clearFieldError('plate');
                if (lookupError) setLookupError('');
                if (lookupSuccess) setLookupSuccess('');
              }}
              disabled={isSaving || isLookingUp}
              aria-invalid={Boolean(fieldErrors.plate || lookupError)}
              aria-describedby={fieldErrors.plate || lookupError ? 'vehicle-plate-error' : undefined}
              className={`${inputBaseClass} ${fieldErrors.plate || lookupError ? inputErrorClass : inputNormalClass} text-start sm:flex-1`}
            />
            <ActionButton
              type="button"
              variant="secondary"
              onClick={handleLookupVehicle}
              disabled={isSaving || isLookingUp}
              className="h-12 shrink-0"
            >
              {isLookingUp ? (
                <Loader2 className="h-4 w-4 shrink-0 animate-spin" strokeWidth={2} aria-hidden="true" />
              ) : (
                <Search className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
              )}
              <span>{isLookingUp ? 'שולף נתונים...' : 'שלוף פרטים לפי לוחית'}</span>
            </ActionButton>
          </div>
          {(fieldErrors.plate || lookupError) && (
            <p id="vehicle-plate-error" role="alert" className="mt-1.5 flex items-start gap-1.5 text-xs font-semibold text-rose-800">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-700" strokeWidth={2} aria-hidden="true" />
              <span>{fieldErrors.plate || lookupError}</span>
            </p>
          )}
          {lookupSuccess && (
            <p role="status" className="mt-1.5 flex items-start gap-1.5 text-xs font-semibold text-emerald-800">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" strokeWidth={2} aria-hidden="true" />
              <span>{lookupSuccess}</span>
            </p>
          )}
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
    </ModalDialog>
  );
}
