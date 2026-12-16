import { useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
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
  Sparkles,
  Wrench,
} from 'lucide-react';
import { CATEGORY_STYLES, TREATMENT_CATEGORIES } from '../data/seedData';
import { formatCurrency, formatKm, getReminderStatus } from '../utils/formatters';
import { translateSupabaseError } from '../utils/supabaseService';
import { ActionButton, ErrorAlert } from './ui';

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
  const [kmError, setKmError] = useState(null); // { message, guidance, canRetry }

  const [showReminderForm, setShowReminderForm] = useState(false);
  const [remTitle, setRemTitle] = useState('');
  const [remType, setRemType] = useState('date');
  const [remDueDate, setRemDueDate] = useState('');
  const [remDueKm, setRemDueKm] = useState('');
  const [remSaving, setRemSaving] = useState(false);
  const [remError, setRemError] = useState(null); // { message, guidance, canRetry }
  const [completingReminderId, setCompletingReminderId] = useState(null);

  const currentYear = CURRENT_YEAR;
  const totalAllTimeCost = treatments.reduce((sum, item) => sum + (Number(item.cost) || 0), 0);
  const totalTreatmentsCount = treatments.length;

  const reminderStatuses = reminders.map((rem) => ({
    reminder: rem,
    status: getReminderStatus(rem, vehicle.odometer),
  }));
  const overdueReminders = reminderStatuses.filter((item) => item.status.urgency === 'high');
  const upcomingReminders = reminderStatuses.filter((item) => item.status.urgency === 'medium');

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

  function scrollToReminders() {
    const el = document.getElementById('upcoming-reminders');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  function openKmEditor() {
    setKmInput(String(vehicle.odometer));
    setKmError(null);
    setIsEditingKm(true);
  }

  async function saveKm() {
    const parsed = Number(kmInput);
    if (kmInput.trim() === '' || Number.isNaN(parsed) || parsed < 0 || parsed > 1500000) {
      setKmError({
        message: 'יש להזין מספר קילומטרים תקין (בין 0 ל-1,500,000).',
        guidance: 'הזינו מספר שלם ללא אותיות או סימנים מיוחדים.',
        canRetry: false,
      });
      return;
    }

    setKmError(null);
    setKmSaving(true);
    try {
      await onUpdateOdometer(vehicle.id, Math.round(parsed));
      setIsEditingKm(false);
    } catch (err) {
      setKmError({
        message: translateSupabaseError(err, 'לא ניתן לעדכן את הקילומטראז׳ כרגע.'),
        guidance: 'בדקו את החיבור לאינטרנט ונסו שוב.',
        canRetry: true,
      });
    } finally {
      setKmSaving(false);
    }
  }

  function handleSaveKm(e) {
    e.preventDefault();
    saveKm();
  }

  async function saveReminder() {
    if (!remTitle.trim()) {
      setRemError({
        message: 'יש להזין כותרת לתזכורת.',
        guidance: 'לדוגמה: חידוש ביטוח מקיף או טיפול תקופתי.',
        canRetry: false,
      });
      return;
    }
    if (remType === 'date' && !remDueDate) {
      setRemError({
        message: 'יש לבחור תאריך יעד לתזכורת.',
        guidance: 'בחרו תאריך בלוח השנה או החליפו לסוג מעקב לפי קילומטראז׳.',
        canRetry: false,
      });
      return;
    }
    if (remType === 'km' && (!remDueKm || Number(remDueKm) <= 0)) {
      setRemError({
        message: 'יש להזין יעד קילומטראז׳ תקין.',
        guidance: 'הזינו מספר קילומטרים גדול מ-0.',
        canRetry: false,
      });
      return;
    }

    setRemError(null);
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
      setRemError(null);
      setShowReminderForm(false);
    } catch (err) {
      setRemError({
        message: translateSupabaseError(err, 'לא ניתן לשמור את התזכורת כרגע.'),
        guidance: 'בדקו את החיבור לאינטרנט ונסו שוב.',
        canRetry: true,
      });
    } finally {
      setRemSaving(false);
    }
  }

  function handleSaveReminder(e) {
    e.preventDefault();
    saveReminder();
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
    <div className="space-y-6">
      {/* Compact Top KPI Summary Bar */}
      <section aria-labelledby="kpi-summary-heading" className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
        <h2 id="kpi-summary-heading" className="sr-only">
          מדדי תחזוקה מרכזיים
        </h2>

        <div className="flex items-center gap-3.5 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-800">
            <Coins className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-slate-700">סך הוצאות מצטברות</p>
            <p className="mt-0.5 truncate text-xl font-extrabold text-slate-900">
              {formatCurrency(totalAllTimeCost)}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3.5 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-800">
            <Wrench className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-slate-700">טיפולים שתועדו</p>
            <p className="mt-0.5 text-xl font-extrabold text-slate-900">
              {totalTreatmentsCount}
            </p>
          </div>
        </div>

        {overdueReminders.length > 0 ? (
          <button
            type="button"
            onClick={scrollToReminders}
            aria-label={`התראה דחופה: ${overdueReminders[0].reminder.title}, ${overdueReminders[0].status.label}. לחץ למעבר לרשימת ההתראות`}
            className="flex items-center gap-3.5 rounded-2xl border border-rose-300 bg-rose-50 p-4 text-start shadow-xs transition hover:bg-rose-100/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-700 focus-visible:ring-offset-2"
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-100 text-rose-800">
              <AlertTriangle className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-rose-900">
                {overdueReminders.length === 1
                  ? 'תזכורת שמועדה עבר'
                  : `${overdueReminders.length} תזכורות שמועדן עבר`}
              </p>
              <p className="mt-0.5 truncate text-sm font-extrabold text-rose-950">
                {overdueReminders[0].reminder.title}
              </p>
              <p className="truncate text-xs font-semibold text-rose-800">
                {overdueReminders[0].status.label}
              </p>
            </div>
          </button>
        ) : upcomingReminders.length > 0 ? (
          <button
            type="button"
            onClick={scrollToReminders}
            aria-label={`תזכורת מתקרבת: ${upcomingReminders[0].reminder.title}, ${upcomingReminders[0].status.label}. לחץ למעבר לרשימת ההתראות`}
            className="flex items-center gap-3.5 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-start shadow-xs transition hover:bg-amber-100/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-700 focus-visible:ring-offset-2"
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-900">
              <Bell className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-amber-900">
                {upcomingReminders.length === 1
                  ? 'תזכורת טיפול מתקרבת'
                  : `${upcomingReminders.length} תזכורות מתקרבות`}
              </p>
              <p className="mt-0.5 truncate text-sm font-extrabold text-amber-950">
                {upcomingReminders[0].reminder.title}
              </p>
              <p className="truncate text-xs font-semibold text-amber-900">
                {upcomingReminders[0].status.label}
              </p>
            </div>
          </button>
        ) : (
          <div className="flex items-center gap-3.5 rounded-2xl border border-teal-300 bg-teal-50/80 p-4 shadow-xs">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-100 text-teal-800">
              <CheckCircle2 className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-teal-900">סטטוס תזכורות</p>
              <p className="mt-0.5 text-sm font-extrabold text-teal-950">
                הכל תקין · אין התראות דחופות
              </p>
            </div>
          </div>
        )}
      </section>

      {/* Vehicle Details Hero Card */}
      <section
        aria-labelledby="vehicle-hero-heading"
        className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs"
      >
        <div className="bg-gradient-to-l from-sky-700 to-teal-700 px-5 py-5 text-white sm:px-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-xs font-semibold text-white backdrop-blur-xs">
                <ShieldCheck className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
                <span>רכב פעיל</span>
              </div>
              <h2 id="vehicle-hero-heading" className="mt-2.5 text-xl font-extrabold leading-snug">
                {vehicle.name}
              </h2>
              <p className="mt-1 text-xs font-medium text-sky-50">
                {vehicle.makeModel ? `${vehicle.makeModel} · ` : ''}שנת {vehicle.year} · מס׳ רישוי{' '}
                <span dir="ltr" className="inline-block">
                  {vehicle.plate}
                </span>
              </p>
            </div>

            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/20 text-white">
              <Car className="h-6 w-6" strokeWidth={2} aria-hidden="true" />
            </div>
          </div>
        </div>

        <div className="p-5 sm:p-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="flex items-center gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-800">
                <Gauge className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-600">מד אוץ נוכחי (קילומטראז׳)</p>
                <p className="mt-0.5 text-2xl font-extrabold tracking-tight text-slate-900">
                  {formatKm(vehicle.odometer)}
                </p>
              </div>
            </div>

            {!isEditingKm && (
              <ActionButton variant="secondary" onClick={openKmEditor}>
                <Pencil className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
                <span>עדכן קילומטראז׳</span>
              </ActionButton>
            )}
          </div>

          {isEditingKm && (
            <form
              onSubmit={handleSaveKm}
              noValidate
              className="mt-5 space-y-3.5 rounded-xl border border-sky-200 bg-sky-50/70 p-4"
            >
              <div>
                <label
                  htmlFor="odometer-update-input"
                  className="mb-1.5 block text-xs font-semibold text-slate-800"
                >
                  הזן קילומטראז׳ מעודכן (ק״מ)
                </label>
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                  <input
                    id="odometer-update-input"
                    type="number"
                    min="0"
                    value={kmInput}
                    onChange={(e) => {
                      setKmInput(e.target.value);
                      if (kmError && !kmError.canRetry) setKmError(null);
                    }}
                    disabled={kmSaving}
                    aria-invalid={Boolean(kmError)}
                    className={`h-11 w-full rounded-xl border bg-white px-3.5 text-base font-semibold text-slate-900 focus:outline-none focus:ring-2 disabled:bg-slate-50 ${
                      kmError
                        ? 'border-rose-400 focus:border-rose-600 focus:ring-rose-500/20'
                        : 'border-slate-300 focus:border-sky-700 focus:ring-sky-700/20'
                    }`}
                  />
                  <div className="flex shrink-0 gap-2.5">
                    <ActionButton type="submit" variant="primary" disabled={kmSaving} className="flex-1 sm:flex-none">
                      {kmSaving && <Loader2 className="h-4 w-4 shrink-0 animate-spin" strokeWidth={2} aria-hidden="true" />}
                      <span>{kmSaving ? 'שומר...' : 'שמור'}</span>
                    </ActionButton>
                    <ActionButton
                      variant="secondary"
                      disabled={kmSaving}
                      onClick={() => {
                        setIsEditingKm(false);
                        setKmError(null);
                      }}
                      className="flex-1 sm:flex-none"
                    >
                      ביטול
                    </ActionButton>
                  </div>
                </div>
              </div>

              {kmError && (
                <ErrorAlert
                  message={kmError.message}
                  guidance={kmError.guidance}
                  onRetry={kmError.canRetry ? saveKm : undefined}
                  isRetrying={kmSaving}
                  onDismiss={() => setKmError(null)}
                />
              )}
            </form>
          )}

          {/* Quick Product Paths */}
          <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-slate-100 pt-4">
            <ActionButton variant="primary" onClick={() => onNavigateTab('analyzer')}>
              <Sparkles className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
              <span>נתח חשבונית / תקלה</span>
            </ActionButton>
            <ActionButton variant="secondary" onClick={() => onNavigateTab('history')}>
              <Wrench className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
              <span>היסטוריית טיפולים</span>
            </ActionButton>
          </div>
        </div>
      </section>

      {/* Upcoming Reminders / Alerts */}
      <section
        id="upcoming-reminders"
        aria-labelledby="upcoming-reminders-heading"
        className="scroll-mt-24 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-900">
              <Bell className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
            </div>
            <div>
              <h2 id="upcoming-reminders-heading" className="text-base font-bold text-slate-900">
                התראות קרובות
              </h2>
              <p className="text-xs font-medium text-slate-600">מעקב לפי תאריך או קילומטראז׳</p>
            </div>
          </div>

          <ActionButton
            variant="secondary"
            onClick={() => {
              setRemError(null);
              setShowReminderForm((prev) => !prev);
            }}
          >
            <Plus className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
            <span>{showReminderForm ? 'סגור טופס' : 'הוסף תזכורת'}</span>
          </ActionButton>
        </div>

        {showReminderForm && (
          <form
            onSubmit={handleSaveReminder}
            noValidate
            className="mt-5 space-y-4 rounded-xl border border-slate-200 bg-slate-50 p-4"
          >
            {remError && (
              <ErrorAlert
                message={remError.message}
                guidance={remError.guidance}
                onRetry={remError.canRetry ? saveReminder : undefined}
                isRetrying={remSaving}
                onDismiss={() => setRemError(null)}
              />
            )}

            <div>
              <label htmlFor="rem-title" className="mb-1.5 block text-xs font-semibold text-slate-800">
                נושא התזכורת *
              </label>
              <input
                id="rem-title"
                type="text"
                placeholder="לדוגמה: חידוש ביטוח מקיף / החלפת צמיגים"
                value={remTitle}
                onChange={(e) => setRemTitle(e.target.value)}
                disabled={remSaving}
                className="h-12 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base text-slate-900 placeholder:text-slate-500 focus:border-sky-700 focus:outline-none focus:ring-2 focus:ring-sky-700/20"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="rem-type" className="mb-1.5 block text-xs font-semibold text-slate-800">
                  סוג מעקב
                </label>
                <select
                  id="rem-type"
                  value={remType}
                  onChange={(e) => setRemType(e.target.value)}
                  disabled={remSaving}
                  className="h-12 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base text-slate-900 focus:border-sky-700 focus:outline-none focus:ring-2 focus:ring-sky-700/20"
                >
                  <option value="date">לפי תאריך</option>
                  <option value="km">לפי קילומטראז׳</option>
                </select>
              </div>
              {remType === 'date' ? (
                <div>
                  <label htmlFor="rem-date" className="mb-1.5 block text-xs font-semibold text-slate-800">
                    תאריך יעד *
                  </label>
                  <input
                    id="rem-date"
                    type="date"
                    value={remDueDate}
                    onChange={(e) => setRemDueDate(e.target.value)}
                    disabled={remSaving}
                    className="h-12 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base text-slate-900 focus:border-sky-700 focus:outline-none focus:ring-2 focus:ring-sky-700/20"
                  />
                </div>
              ) : (
                <div>
                  <label htmlFor="rem-km" className="mb-1.5 block text-xs font-semibold text-slate-800">
                    יעד בק״מ *
                  </label>
                  <input
                    id="rem-km"
                    type="number"
                    min="1"
                    placeholder={String(vehicle.odometer + 10000)}
                    value={remDueKm}
                    onChange={(e) => setRemDueKm(e.target.value)}
                    disabled={remSaving}
                    className="h-12 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base text-slate-900 placeholder:text-slate-500 focus:border-sky-700 focus:outline-none focus:ring-2 focus:ring-sky-700/20"
                  />
                </div>
              )}
            </div>

            <div className="flex flex-wrap justify-end gap-2.5 pt-1">
              <ActionButton
                variant="secondary"
                disabled={remSaving}
                onClick={() => {
                  setShowReminderForm(false);
                  setRemError(null);
                }}
              >
                ביטול
              </ActionButton>
              <ActionButton type="submit" variant="primary" disabled={remSaving}>
                {remSaving && <Loader2 className="h-4 w-4 shrink-0 animate-spin" strokeWidth={2} aria-hidden="true" />}
                <span>{remSaving ? 'מוסיף...' : 'שמור תזכורת'}</span>
              </ActionButton>
            </div>
          </form>
        )}

        <div className="mt-5 space-y-3.5">
          {reminders.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center">
              <CheckCircle2 className="mx-auto h-7 w-7 text-teal-700" strokeWidth={2} aria-hidden="true" />
              <p className="mt-2 text-sm font-bold text-slate-800">אין התראות פתוחות כרגע</p>
              <p className="mt-1 text-xs font-medium text-slate-600">כל התזכורות לרכב זה טופלו.</p>
            </div>
          ) : (
            reminders.map((rem) => {
              const status = getReminderStatus(rem, vehicle.odometer);
              const urgencyStyles =
                status.urgency === 'high'
                  ? 'border-rose-300 bg-rose-50/80'
                  : status.urgency === 'medium'
                    ? 'border-amber-300 bg-amber-50/70'
                    : 'border-slate-200 bg-slate-50/80';

              const badgeStyles =
                status.urgency === 'high'
                  ? 'border border-rose-300 bg-rose-100 text-rose-900'
                  : status.urgency === 'medium'
                    ? 'border border-amber-300 bg-amber-100 text-amber-950'
                    : 'border border-teal-300 bg-teal-100 text-teal-900';

              return (
                <div
                  key={rem.id}
                  className={`flex flex-col justify-between gap-3.5 rounded-xl border p-4 sm:flex-row sm:items-center ${urgencyStyles}`}
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      {status.urgency === 'high' ? (
                        <AlertTriangle className="h-4 w-4 shrink-0 text-rose-700" strokeWidth={2} aria-hidden="true" />
                      ) : status.urgency === 'medium' ? (
                        <AlertCircle className="h-4 w-4 shrink-0 text-amber-800" strokeWidth={2} aria-hidden="true" />
                      ) : rem.type === 'date' ? (
                        <Calendar className="h-4 w-4 shrink-0 text-teal-800" strokeWidth={2} aria-hidden="true" />
                      ) : (
                        <Gauge className="h-4 w-4 shrink-0 text-sky-800" strokeWidth={2} aria-hidden="true" />
                      )}
                      <h3 className="text-sm font-bold text-slate-900">{rem.title}</h3>
                      <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${badgeStyles}`}>
                        {status.label}
                      </span>
                    </div>
                    <p className="text-xs font-medium text-slate-700">
                      {status.targetText}
                      {rem.notes ? ` · ${rem.notes}` : ''}
                    </p>
                  </div>

                  <ActionButton
                    variant="secondary"
                    disabled={completingReminderId === rem.id}
                    onClick={() => handleCompleteReminderClick(rem.id)}
                    className="shrink-0 hover:border-teal-400 hover:bg-teal-50 hover:text-teal-900"
                  >
                    {completingReminderId === rem.id ? (
                      <Loader2 className="h-4 w-4 shrink-0 animate-spin" strokeWidth={2} aria-hidden="true" />
                    ) : (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-teal-700" strokeWidth={2} aria-hidden="true" />
                    )}
                    <span>{completingReminderId === rem.id ? 'מעדכן...' : 'סמן כבוצע'}</span>
                  </ActionButton>
                </div>
              );
            })
          )}
        </div>
      </section>

      {/* Annual Maintenance Expense Summary */}
      <section
        aria-labelledby="annual-expenses-heading"
        className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-800">
              <Coins className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
            </div>
            <div>
              <h2 id="annual-expenses-heading" className="text-base font-bold text-slate-900">
                סיכום הוצאות תחזוקה ({currentYear})
              </h2>
              <p className="text-xs font-medium text-slate-600">מחושב אוטומטית מהיסטוריית הטיפולים</p>
            </div>
          </div>

          <ActionButton variant="ghost" onClick={() => onNavigateTab('history')}>
            <span>לכל הטיפולים</span>
            <ArrowLeft className="h-4 w-4 shrink-0 text-sky-700" strokeWidth={2} aria-hidden="true" />
          </ActionButton>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
          <div className="col-span-2 rounded-xl border border-slate-200 bg-slate-50 p-3.5 sm:col-span-1">
            <p className="text-xs font-semibold text-slate-600">סה״כ השנה</p>
            <p className="mt-1 text-lg font-extrabold text-slate-900 sm:text-xl">
              {formatCurrency(annualTotalCost)}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
            <p className="text-xs font-semibold text-slate-600">טיפולים השנה</p>
            <p className="mt-1 text-lg font-extrabold text-slate-900 sm:text-xl">
              {annualTreatments.length}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
            <p className="text-xs font-semibold text-slate-600">ממוצע לטיפול</p>
            <p className="mt-1 text-lg font-extrabold text-slate-900 sm:text-xl">
              {formatCurrency(averageCost)}
            </p>
          </div>
        </div>

        <div className="mt-5 space-y-3.5">
          {categoryBreakdown.map(({ category, total, pct }) => {
            const style = CATEGORY_STYLES[category];
            return (
              <div key={category}>
                <div className="mb-1.5 flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-800">{category}</span>
                  <span className="font-semibold text-slate-700">
                    {formatCurrency(total)} ({pct}%)
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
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
