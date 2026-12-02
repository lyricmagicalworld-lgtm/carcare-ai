import { useState } from 'react';
import {
  AlertTriangle,
  Bell,
  Calendar,
  Car,
  CheckCircle2,
  Coins,
  Gauge,
  Loader2,
  Pencil,
  Plus,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import { CATEGORY_STYLES, TREATMENT_CATEGORIES } from '../data/seedData';
import { formatCurrency, formatKm, getReminderStatus } from '../utils/formatters';
import { translateSupabaseError } from '../utils/supabaseService';

const CURRENT_YEAR = new Date().getFullYear();

export default function DashboardScreen({
  vehicle,
  treatments,
  reminders,
  onUpdateOdometer,
  onAddReminder,
  onCompleteReminder,
  onNavigateTab,
}) {
  const [isEditingKm, setIsEditingKm] = useState(false);
  const [kmInput, setKmInput] = useState(String(vehicle.odometer));
  const [kmSaving, setKmSaving] = useState(false);
  const [kmError, setKmError] = useState('');

  const [showReminderForm, setShowReminderForm] = useState(false);
  const [remTitle, setRemTitle] = useState('');
  const [remType, setRemType] = useState('date');
  const [remDueDate, setRemDueDate] = useState('');
  const [remDueKm, setRemDueKm] = useState('');
  const [remSaving, setRemSaving] = useState(false);
  const [remError, setRemError] = useState('');
  const [completingReminderId, setCompletingReminderId] = useState(null);

  const currentYear = CURRENT_YEAR;
  const annualTreatments = treatments.filter((t) => {
    const year = Number(String(t.date).slice(0, 4));
    return year === currentYear;
  });

  const annualTotalCost = annualTreatments.reduce((sum, item) => sum + (Number(item.cost) || 0), 0);
  const averageCost =
    annualTreatments.length > 0 ? Math.round(annualTotalCost / annualTreatments.length) : 0;

  const categoryBreakdown = TREATMENT_CATEGORIES.map((category) => {
    const total = annualTreatments
      .filter((t) => t.category === category)
      .reduce((sum, t) => sum + (Number(t.cost) || 0), 0);
    const pct = annualTotalCost > 0 ? Math.round((total / annualTotalCost) * 100) : 0;
    return { category, total, pct };
  });

  function openKmEditor() {
    setKmInput(String(vehicle.odometer));
    setKmError('');
    setIsEditingKm(true);
  }

  async function handleSaveKm(e) {
    e.preventDefault();
    const parsed = Number(kmInput);
    if (Number.isNaN(parsed) || parsed < 0 || parsed > 1500000) {
      setKmError('יש להזין מספר קילומטרים תקין.');
      return;
    }
    setKmError('');
    setKmSaving(true);
    try {
      await onUpdateOdometer(vehicle.id, Math.round(parsed));
      setIsEditingKm(false);
    } catch (err) {
      setKmError(translateSupabaseError(err, 'לא ניתן לעדכן את הקילומטראז׳. נסו שוב.'));
    } finally {
      setKmSaving(false);
    }
  }

  async function handleSaveReminder(e) {
    e.preventDefault();
    if (!remTitle.trim()) {
      setRemError('יש להזין כותרת לתזכורת.');
      return;
    }
    if (remType === 'date' && !remDueDate) {
      setRemError('יש לבחור תאריך יעד.');
      return;
    }
    if (remType === 'km' && (!remDueKm || Number(remDueKm) <= 0)) {
      setRemError('יש להזין יעד קילומטראז׳ תקין.');
      return;
    }

    setRemError('');
    setRemSaving(true);
    try {
      await onAddReminder({
        vehicleId: vehicle.id,
        title: remTitle.trim(),
        type: remType,
        dueDate: remType === 'date' ? remDueDate : null,
        dueKm: remType === 'km' ? Number(remDueKm) : null,
      });

      setRemTitle('');
      setRemDueDate('');
      setRemDueKm('');
      setRemError('');
      setShowReminderForm(false);
    } catch (err) {
      setRemError(translateSupabaseError(err, 'לא ניתן לשמור את התזכורת. נסו שוב.'));
    } finally {
      setRemSaving(false);
    }
  }

  async function handleCompleteReminderClick(reminderId) {
    setCompletingReminderId(reminderId);
    try {
      await onCompleteReminder(reminderId);
    } finally {
      setCompletingReminderId(null);
    }
  }

  return (
    <div className="space-y-5">
      {/* Vehicle Details Hero Card */}
      <section
        aria-label="פרטי רכב נוכחי"
        className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs"
      >
        <div className="bg-gradient-to-l from-sky-600 to-teal-600 px-5 py-4 text-white">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-0.5 text-xs font-medium text-white backdrop-blur-xs">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                <span>רכב פעיל</span>
              </div>
              <h2 className="mt-2 text-xl font-bold leading-snug">{vehicle.name}</h2>
              <p className="mt-0.5 text-xs text-sky-100">
                {vehicle.makeModel ? `${vehicle.makeModel} · ` : ''}שנת {vehicle.year} · מס׳ רישוי {vehicle.plate}
              </p>
            </div>

            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/15 text-white">
              <Car className="h-6 w-6" aria-hidden="true" />
            </div>
          </div>
        </div>

        <div className="p-5">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-sky-50 text-sky-700">
                <Gauge className="h-6 w-6" aria-hidden="true" />
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500">מד אוץ נוכחי (קילומטראז׳)</p>
                <p className="text-2xl font-extrabold tracking-tight text-slate-900">
                  {formatKm(vehicle.odometer)}
                </p>
              </div>
            </div>

            {!isEditingKm && (
              <button
                type="button"
                onClick={openKmEditor}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-sky-200 bg-sky-50 px-4 py-2.5 text-sm font-semibold text-sky-800 transition hover:bg-sky-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
              >
                <Pencil className="h-4 w-4" aria-hidden="true" />
                <span>עדכן קילומטראז׳</span>
              </button>
            )}
          </div>

          {isEditingKm && (
            <form
              onSubmit={handleSaveKm}
              className="mt-4 rounded-xl border border-sky-200 bg-sky-50/60 p-3.5"
            >
              <label
                htmlFor="odometer-update-input"
                className="mb-1.5 block text-xs font-semibold text-slate-700"
              >
                הזן קילומטראז׳ מעודכן (ק״מ)
              </label>
              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  id="odometer-update-input"
                  type="number"
                  value={kmInput}
                  onChange={(e) => setKmInput(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-900 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
                />
                <div className="flex gap-2">
                  <button
                    type="submit"
                    disabled={kmSaving}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-sky-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-sky-700 disabled:opacity-70 sm:flex-none"
                  >
                    {kmSaving && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
                    <span>{kmSaving ? 'שומר...' : 'שמור'}</span>
                  </button>
                  <button
                    type="button"
                    disabled={kmSaving}
                    onClick={() => setIsEditingKm(false)}
                    className="flex-1 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 sm:flex-none"
                  >
                    ביטול
                  </button>
                </div>
              </div>
              {kmError && <p className="mt-1.5 text-xs font-medium text-rose-700">{kmError}</p>}
            </form>
          )}
        </div>
      </section>

      {/* Upcoming Reminders / Alerts */}
      <section
        aria-label="התראות ותזכורות קרובות"
        className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
              <Bell className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">התראות קרובות</h3>
              <p className="text-xs text-slate-500">מעקב לפי תאריך או קילומטראז׳</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowReminderForm((prev) => !prev)}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>תזכורת</span>
          </button>
        </div>

        {showReminderForm && (
          <form
            onSubmit={handleSaveReminder}
            className="mt-4 space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5"
          >
            {remError && <p className="text-xs font-medium text-rose-700">{remError}</p>}
            <div>
              <label htmlFor="rem-title" className="mb-1 block text-xs font-semibold text-slate-700">
                נושא התזכורת
              </label>
              <input
                id="rem-title"
                type="text"
                placeholder="לדוגמה: חידוש ביטוח מקיף / החלפת צמיגים"
                value={remTitle}
                onChange={(e) => setRemTitle(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-sky-500 focus:outline-none"
              />
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="rem-type" className="mb-1 block text-xs font-semibold text-slate-700">
                  סוג מעקב
                </label>
                <select
                  id="rem-type"
                  value={remType}
                  onChange={(e) => setRemType(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-sky-500 focus:outline-none"
                >
                  <option value="date">לפי תאריך</option>
                  <option value="km">לפי קילומטראז׳</option>
                </select>
              </div>
              {remType === 'date' ? (
                <div>
                  <label htmlFor="rem-date" className="mb-1 block text-xs font-semibold text-slate-700">
                    תאריך יעד
                  </label>
                  <input
                    id="rem-date"
                    type="date"
                    value={remDueDate}
                    onChange={(e) => setRemDueDate(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-sky-500 focus:outline-none"
                  />
                </div>
              ) : (
                <div>
                  <label htmlFor="rem-km" className="mb-1 block text-xs font-semibold text-slate-700">
                    יעד בק״מ
                  </label>
                  <input
                    id="rem-km"
                    type="number"
                    placeholder={String(vehicle.odometer + 10000)}
                    value={remDueKm}
                    onChange={(e) => setRemDueKm(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-sky-500 focus:outline-none"
                  />
                </div>
              )}
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                disabled={remSaving}
                onClick={() => setShowReminderForm(false)}
                className="rounded-lg px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-200/60 disabled:opacity-50"
              >
                ביטול
              </button>
              <button
                type="submit"
                disabled={remSaving}
                className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-sky-700 disabled:opacity-70"
              >
                {remSaving && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
                <span>{remSaving ? 'מוסיף...' : 'הוסף תזכורת'}</span>
              </button>
            </div>
          </form>
        )}

        <div className="mt-4 space-y-3">
          {reminders.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-5 text-center">
              <CheckCircle2 className="mx-auto h-6 w-6 text-teal-600" aria-hidden="true" />
              <p className="mt-1.5 text-sm font-semibold text-slate-700">אין התראות פתוחות כרגע</p>
              <p className="text-xs text-slate-500">כל התזכורות לרכב זה טופלו.</p>
            </div>
          ) : (
            reminders.map((rem) => {
              const status = getReminderStatus(rem, vehicle.odometer);
              const urgencyStyles =
                status.urgency === 'high'
                  ? 'border-rose-200 bg-rose-50/70'
                  : status.urgency === 'medium'
                    ? 'border-amber-200 bg-amber-50/60'
                    : 'border-slate-200 bg-slate-50/70';

              const badgeStyles =
                status.urgency === 'high'
                  ? 'bg-rose-100 text-rose-800'
                  : status.urgency === 'medium'
                    ? 'bg-amber-100 text-amber-800'
                    : 'bg-teal-100 text-teal-800';

              return (
                <div
                  key={rem.id}
                  className={`flex flex-col justify-between gap-3 rounded-xl border p-3.5 sm:flex-row sm:items-center ${urgencyStyles}`}
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {status.urgency === 'high' ? (
                        <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
                      ) : rem.type === 'date' ? (
                        <Calendar className="h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
                      ) : (
                        <Gauge className="h-4 w-4 shrink-0 text-sky-700" aria-hidden="true" />
                      )}
                      <span className="text-sm font-bold text-slate-900">{rem.title}</span>
                      <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${badgeStyles}`}>
                        {status.label}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600">
                      {status.targetText}
                      {rem.notes ? ` · ${rem.notes}` : ''}
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={completingReminderId === rem.id}
                    onClick={() => handleCompleteReminderClick(rem.id)}
                    className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-2xs transition hover:border-teal-300 hover:bg-teal-50 hover:text-teal-800 disabled:opacity-60"
                  >
                    {completingReminderId === rem.id ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    <span>{completingReminderId === rem.id ? 'מעדכן...' : 'סמן כבוצע'}</span>
                  </button>
                </div>
              );
            })
          )}
        </div>
      </section>

      {/* Annual Maintenance Expense Summary */}
      <section
        aria-label="סיכום הוצאות תחזוקה שנתי"
        className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
              <Coins className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">
                סיכום הוצאות תחזוקה ({currentYear})
              </h3>
              <p className="text-xs text-slate-500">מחושב אוטומטית מהיסטוריית הטיפולים</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigateTab('history')}
            className="inline-flex items-center gap-1 text-xs font-semibold text-sky-700 hover:text-sky-800 hover:underline"
          >
            <TrendingUp className="h-3.5 w-3.5" aria-hidden="true" />
            <span>לכל הטיפולים</span>
          </button>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2.5 sm:gap-3">
          <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
            <p className="text-[11px] font-medium text-slate-500">סה״כ השנה</p>
            <p className="mt-1 text-base font-extrabold text-slate-900 sm:text-xl">
              {formatCurrency(annualTotalCost)}
            </p>
          </div>
          <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
            <p className="text-[11px] font-medium text-slate-500">טיפולים השנה</p>
            <p className="mt-1 text-base font-extrabold text-slate-900 sm:text-xl">
              {annualTreatments.length}
            </p>
          </div>
          <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
            <p className="text-[11px] font-medium text-slate-500">ממוצע לטיפול</p>
            <p className="mt-1 text-base font-extrabold text-slate-900 sm:text-xl">
              {formatCurrency(averageCost)}
            </p>
          </div>
        </div>

        <div className="mt-5 space-y-3">
          {categoryBreakdown.map(({ category, total, pct }) => {
            const style = CATEGORY_STYLES[category];
            return (
              <div key={category}>
                <div className="mb-1 flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-700">{category}</span>
                  <span className="font-medium text-slate-600">
                    {formatCurrency(total)} ({pct}%)
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${style.bar}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
