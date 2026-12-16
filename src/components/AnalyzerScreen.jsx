import { Suspense, lazy, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  ClipboardList,
  Coins,
  Lightbulb,
  Loader2,
  PlusCircle,
  RotateCcw,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { ANALYZER_PRESETS } from '../data/seedData';
import { formatCurrency } from '../utils/formatters';
import { analyzeReceiptWithGemini } from '../utils/supabaseService';
import LoadingFallback from './LoadingFallback';
import { ActionButton, ErrorAlert, ScreenNavBar } from './ui';

const AddTreatmentModal = lazy(() => import('./AddTreatmentModal'));

const URGENCY_STYLES = {
  גבוהה: {
    badge: 'border-rose-300 bg-rose-50 text-rose-900',
    card: 'border-rose-300 bg-rose-50/80',
    title: 'text-rose-950',
    icon: 'text-rose-700',
    hint: 'דורש התייחסות מיידית או בדיקת בטיחות לפני המשך נסיעה רגילה.',
  },
  בינונית: {
    badge: 'border-amber-300 bg-amber-50 text-amber-950',
    card: 'border-amber-300 bg-amber-50/80',
    title: 'text-amber-950',
    icon: 'text-amber-800',
    hint: 'מומלץ לתאם בדיקה או טיפול במוסך בימים הקרובים.',
  },
  נמוכה: {
    badge: 'border-teal-300 bg-teal-50 text-teal-900',
    card: 'border-teal-300 bg-teal-50/80',
    title: 'text-teal-950',
    icon: 'text-teal-800',
    hint: 'תחזוקה שוטפת או טיפול שהושלם — אין סימן לסכנה מיידית.',
  },
};

export default function AnalyzerScreen({
  vehicle,
  onAddTreatment,
  onNavigateHistory,
  onBackToDashboard,
}) {
  const [inputText, setInputText] = useState('');
  const [lastAttemptedText, setLastAttemptedText] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [result, setResult] = useState(null);
  const [errorState, setErrorState] = useState(null); // { message, guidance, canRetry }
  const [isSaveModalOpen, setIsSaveModalOpen] = useState(false);
  const [isManualModalOpen, setIsManualModalOpen] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);

  async function runAnalysis(textToAnalyze) {
    const trimmed = textToAnalyze.trim();
    if (!trimmed) {
      setErrorState({
        message: 'יש להדביק טקסט מחשבונית או לתאר נורת אזהרה / תקלה.',
        guidance: 'ניתן גם לבחור אחת מהדוגמאות המהירות למעלה כדי לנסות.',
        canRetry: false,
      });
      return;
    }

    setLastAttemptedText(trimmed);
    setErrorState(null);
    setSavedSuccess(false);
    setIsAnalyzing(true);

    try {
      const analysis = await analyzeReceiptWithGemini(trimmed, vehicle);
      setResult(analysis);
    } catch (err) {
      setErrorState({
        message: err instanceof Error ? err.message : 'אירעה שגיאה בניתוח מול Gemini AI.',
        guidance:
          'בדקו את החיבור לאינטרנט ונסו שוב. אם התקלה נמשכת, תוכלו לתעד את הטיפול ידנית בהיסטוריית הטיפולים.',
        canRetry: true,
      });
    } finally {
      setIsAnalyzing(false);
    }
  }

  function handlePresetClick(presetText) {
    setInputText(presetText);
    runAnalysis(presetText);
  }

  function handleSubmit(e) {
    e.preventDefault();
    runAnalysis(inputText);
  }

  async function handleSaveTreatment(treatmentPayload) {
    await onAddTreatment(treatmentPayload);
    setSavedSuccess(true);
  }

  const urgencyMeta = URGENCY_STYLES[result?.urgency] || URGENCY_STYLES['בינונית'];

  const buildSaveInitialValues = () => {
    if (!result) return undefined;
    const notesParts = [
      inputText.trim(),
      result.what_was_done ? `סיכום AI: ${result.what_was_done}` : '',
      result.next_steps ? `המלצה להמשך: ${result.next_steps}` : '',
    ].filter(Boolean);

    return {
      category: result.suggested_category,
      title: result.title || 'טיפול / בדיקת רכב',
      cost: result.detected_cost_ils ?? 0,
      notes: notesParts.join('\n\n'),
    };
  };

  return (
    <div className="space-y-6">
      <ScreenNavBar
        onBack={onBackToDashboard}
        backLabel="חזרה למסך הראשי"
        locationLabel={`מנתח AI · ${vehicle.name}`}
      />

      {/* Intro & Input Card */}
      <section
        aria-labelledby="analyzer-screen-heading"
        className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-sky-700 to-teal-700 text-white">
              <Sparkles className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
            </div>
            <div>
              <h2 id="analyzer-screen-heading" className="text-lg font-extrabold text-slate-900 sm:text-xl">
                מנתח חשבונית / תקלה
              </h2>
              <p className="mt-0.5 text-xs font-medium text-slate-600">
                הדביקו טקסט מחשבונית מוסך או תארו נורת אזהרה עבור {vehicle.name}
              </p>
            </div>
          </div>

          <span className="inline-flex items-center rounded-full border border-teal-300 bg-teal-50 px-3 py-1 text-xs font-bold text-teal-900">
            מחובר ל-Gemini AI
          </span>
        </div>

        {/* Quick Examples */}
        <div className="mt-5">
          <p className="mb-2.5 text-xs font-semibold text-slate-700">דוגמאות מהירות לבדיקה:</p>
          <div className="flex flex-wrap gap-2">
            {ANALYZER_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                disabled={isAnalyzing}
                onClick={() => handlePresetClick(preset.text)}
                className="inline-flex h-9 items-center rounded-full border border-slate-300 bg-slate-50 px-3.5 text-xs font-semibold text-slate-800 transition hover:border-sky-700 hover:bg-sky-50 hover:text-sky-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
          <div>
            <label htmlFor="analyzer-input" className="mb-1.5 block text-xs font-semibold text-slate-800">
              טקסט החשבונית או תיאור הבעיה
            </label>
            <textarea
              id="analyzer-input"
              rows={4}
              disabled={isAnalyzing}
              placeholder="לדוגמה: החלפת רפידות וצלחות בלם קדמיות כולל נוזל בלמים 1,680 ש״ח... או: נדלקה נורת מנוע כתומה ויש רעידות ברמזור."
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              aria-invalid={Boolean(errorState && !errorState.canRetry)}
              className={`w-full rounded-xl border px-3.5 py-3 text-base leading-relaxed text-slate-900 placeholder:text-slate-500 focus:outline-none focus:ring-2 disabled:bg-slate-50 ${
                errorState && !errorState.canRetry
                  ? 'border-rose-400 bg-rose-50/40 focus:border-rose-600 focus:ring-rose-500/20'
                  : 'border-slate-300 bg-white focus:border-sky-700 focus:ring-sky-700/20'
              }`}
            />
          </div>

          {errorState && (
            <div className="space-y-3">
              <ErrorAlert
                title="לא ניתן היה להשלים את הניתוח"
                message={errorState.message}
                guidance={errorState.guidance}
                onRetry={
                  errorState.canRetry
                    ? () => runAnalysis(lastAttemptedText || inputText)
                    : undefined
                }
                isRetrying={isAnalyzing}
                onDismiss={() => setErrorState(null)}
              />
              {errorState.canRetry && (
                <div className="flex justify-start">
                  <ActionButton
                    variant="secondary"
                    onClick={() => setIsManualModalOpen(true)}
                  >
                    <PlusCircle className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
                    <span>תעד טיפול ידנית במקום זאת</span>
                  </ActionButton>
                </div>
              )}
            </div>
          )}

          <div className="flex flex-col-reverse gap-3 pt-1 sm:flex-row sm:items-center sm:justify-between">
            <ActionButton
              variant="secondary"
              disabled={isAnalyzing}
              onClick={() => {
                setInputText('');
                setLastAttemptedText('');
                setResult(null);
                setErrorState(null);
                setSavedSuccess(false);
              }}
            >
              <RotateCcw className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
              <span>נקה טקסט</span>
            </ActionButton>

            <ActionButton type="submit" variant="primary" disabled={isAnalyzing}>
              {isAnalyzing ? (
                <>
                  <Loader2 className="h-4 w-4 shrink-0 animate-spin" strokeWidth={2} aria-hidden="true" />
                  <span>מנתח באמצעות Gemini AI...</span>
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
                  <span>נתח באמצעות CarCare AI</span>
                </>
              )}
            </ActionButton>
          </div>
        </form>
      </section>

      {/* Structured Result Cards */}
      {result && !isAnalyzing && (
        <section
          aria-live="polite"
          aria-label="תוצאת ניתוח CarCare AI"
          className="overflow-hidden rounded-2xl border border-sky-300 bg-white shadow-sm"
        >
          {/* Result Header */}
          <div className="border-b border-slate-200 bg-gradient-to-l from-sky-50 to-teal-50/80 px-5 py-4 sm:px-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-sky-800">
                {result.input_type || 'ניתוח CarCare AI'}
              </span>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${urgencyMeta.badge}`}
              >
                <AlertCircle className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
                דחיפות: {result.urgency}
              </span>
            </div>
            <h3 className="mt-2 text-lg font-extrabold text-slate-900">{result.title}</h3>
          </div>

          <div className="space-y-4 p-5 sm:p-6">
            {/* Card 1: What was done / issue meaning */}
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <h4 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <ClipboardList className="h-4 w-4 shrink-0 text-sky-700" strokeWidth={2} aria-hidden="true" />
                <span>מה בוצע / משמעות התקלה</span>
              </h4>
              <p className="mt-2 text-sm leading-relaxed text-slate-800">{result.what_was_done}</p>

              {Array.isArray(result.key_points) && result.key_points.length > 0 && (
                <ul className="mt-3.5 space-y-2 border-t border-slate-200 pt-3">
                  {result.key_points.map((point, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-2 text-xs font-medium leading-relaxed text-slate-800"
                    >
                      <CheckCircle2
                        className="mt-0.5 h-4 w-4 shrink-0 text-teal-700"
                        strokeWidth={2}
                        aria-hidden="true"
                      />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Cards 2 & 3: Urgency + Price Fairness */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className={`rounded-xl border p-4 ${urgencyMeta.card}`}>
                <h4 className={`flex items-center gap-2 text-sm font-bold ${urgencyMeta.title}`}>
                  <ShieldAlert className={`h-4 w-4 shrink-0 ${urgencyMeta.icon}`} strokeWidth={2} aria-hidden="true" />
                  <span>רמת דחיפות: {result.urgency}</span>
                </h4>
                <p className="mt-2 text-xs font-medium leading-relaxed text-slate-800">{urgencyMeta.hint}</p>
              </div>

              <div className="rounded-xl border border-sky-300 bg-sky-50/70 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="flex items-center gap-2 text-sm font-bold text-sky-950">
                    <Coins className="h-4 w-4 shrink-0 text-sky-800" strokeWidth={2} aria-hidden="true" />
                    <span>הערכת הוגנות מחיר</span>
                  </h4>
                  {typeof result.detected_cost_ils === 'number' && result.detected_cost_ils > 0 && (
                    <span className="rounded-full border border-sky-300 bg-white px-2.5 py-0.5 text-xs font-bold text-sky-900 shadow-2xs">
                      זוהה: {formatCurrency(result.detected_cost_ils)}
                    </span>
                  )}
                </div>
                <p className="mt-2 text-xs font-medium leading-relaxed text-slate-800">
                  {result.price_fairness}
                </p>
              </div>
            </div>

            {/* Card 4: Next Steps */}
            <div className="rounded-xl border border-teal-300 bg-teal-50/70 p-4">
              <h4 className="flex items-center gap-2 text-sm font-bold text-teal-950">
                <Lightbulb className="h-4 w-4 shrink-0 text-teal-800" strokeWidth={2} aria-hidden="true" />
                <span>המלצה פרקטית להמשך</span>
              </h4>
              <p className="mt-2 text-xs font-medium leading-relaxed text-slate-800">
                {result.next_steps}
              </p>
            </div>

            {savedSuccess && (
              <div
                role="status"
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-teal-300 bg-teal-50 p-4 text-xs font-bold text-teal-950"
              >
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-teal-700" strokeWidth={2} aria-hidden="true" />
                  <span>הניתוח נשמר בהצלחה בהיסטוריית הטיפולים של {vehicle.name}!</span>
                </div>
                {onNavigateHistory && (
                  <ActionButton variant="secondary" onClick={onNavigateHistory}>
                    <span>צפה בהיסטוריה</span>
                    <ArrowLeft className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
                  </ActionButton>
                )}
              </div>
            )}

            {/* Action to log directly into maintenance_logs */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
              <p className="text-xs font-medium text-slate-600">
                מופעל על ידי Gemini AI דרך שרת מאובטח.
              </p>

              <ActionButton variant="primary" onClick={() => setIsSaveModalOpen(true)}>
                <PlusCircle className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
                <span>שמור בהיסטוריית הטיפולים</span>
              </ActionButton>
            </div>
          </div>
        </section>
      )}

      {(isSaveModalOpen || isManualModalOpen) && (
        <Suspense fallback={<LoadingFallback variant="modal" message="טוען טופס טיפול..." />}>
          <AddTreatmentModal
            vehicle={vehicle}
            initialValues={isSaveModalOpen && result ? buildSaveInitialValues() : undefined}
            onClose={() => {
              setIsSaveModalOpen(false);
              setIsManualModalOpen(false);
            }}
            onSubmitTreatment={handleSaveTreatment}
          />
        </Suspense>
      )}
    </div>
  );
}
