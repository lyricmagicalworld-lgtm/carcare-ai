import { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ClipboardList,
  Coins,
  Lightbulb,
  Loader2,
  PlusCircle,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { ANALYZER_PRESETS } from '../data/seedData';
import { formatCurrency } from '../utils/formatters';
import { analyzeReceiptWithGemini } from '../utils/supabaseService';
import AddTreatmentModal from './AddTreatmentModal';

const URGENCY_STYLES = {
  גבוהה: {
    badge: 'border-rose-200 bg-rose-50 text-rose-800',
    card: 'border-rose-200 bg-rose-50/70',
    title: 'text-rose-900',
    icon: 'text-rose-600',
    hint: 'דורש התייחסות מיידית או בדיקת בטיחות לפני המשך נסיעה רגילה.',
  },
  בינונית: {
    badge: 'border-amber-200 bg-amber-50 text-amber-800',
    card: 'border-amber-200 bg-amber-50/70',
    title: 'text-amber-900',
    icon: 'text-amber-600',
    hint: 'מומלץ לתאם בדיקה או טיפול במוסך בימים הקרובים.',
  },
  נמוכה: {
    badge: 'border-teal-200 bg-teal-50 text-teal-800',
    card: 'border-teal-200 bg-teal-50/70',
    title: 'text-teal-900',
    icon: 'text-teal-600',
    hint: 'תחזוקה שוטפת או טיפול שהושלם — אין סימן לסכנה מיידית.',
  },
};

export default function AnalyzerScreen({ vehicle, onAddTreatment, onNavigateHistory }) {
  const [inputText, setInputText] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [isSaveModalOpen, setIsSaveModalOpen] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);

  async function runAnalysis(textToAnalyze) {
    const trimmed = textToAnalyze.trim();
    if (!trimmed) {
      setError('יש להדביק טקסט מחשבונית או לתאר נורת אזהרה / תקלה.');
      return;
    }

    setError('');
    setSavedSuccess(false);
    setIsAnalyzing(true);

    try {
      const analysis = await analyzeReceiptWithGemini(trimmed, vehicle);
      setResult(analysis);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'אירעה שגיאה בניתוח מול Gemini AI.');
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
    <div className="space-y-5">
      {/* Intro & Input Card */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-sky-600 to-teal-500 text-white">
              <Sparkles className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">מנתח חשבונית / תקלה</h2>
              <p className="text-xs text-slate-500">
                הדביקו טקסט מחשבונית מוסך או תארו נורת אזהרה עבור {vehicle.name}
              </p>
            </div>
          </div>

          <span className="rounded-full border border-teal-200 bg-teal-50 px-3 py-1 text-[11px] font-semibold text-teal-800">
            מחובר ל-Gemini AI (צד שרת)
          </span>
        </div>

        {/* Quick Examples */}
        <div className="mt-4">
          <p className="mb-2 text-xs font-semibold text-slate-600">דוגמאות מהירות לבדיקה:</p>
          <div className="flex flex-wrap gap-2">
            {ANALYZER_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                disabled={isAnalyzing}
                onClick={() => handlePresetClick(preset.text)}
                className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:border-sky-300 hover:bg-sky-50 hover:text-sky-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          <div>
            <label htmlFor="analyzer-input" className="mb-1.5 block text-xs font-semibold text-slate-700">
              טקסט החשבונית או תיאור הבעיה
            </label>
            <textarea
              id="analyzer-input"
              rows={4}
              disabled={isAnalyzing}
              placeholder="לדוגמה: החלפת רפידות וצלחות בלם קדמיות כולל נוזל בלמים 1,680 ש״ח... או: נדלקה נורת מנוע כתומה ויש רעידות ברמזור."
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm leading-relaxed text-slate-900 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20 disabled:bg-slate-50"
            />
          </div>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              disabled={isAnalyzing}
              onClick={() => {
                setInputText('');
                setResult(null);
                setError('');
                setSavedSuccess(false);
              }}
              className="text-xs font-medium text-slate-500 hover:text-slate-800 disabled:opacity-50"
            >
              נקה טקסט
            </button>

            <button
              type="submit"
              disabled={isAnalyzing}
              className="inline-flex items-center gap-2 rounded-xl bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {isAnalyzing ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>מנתח באמצעות Gemini AI...</span>
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                  <span>נתח באמצעות CarCare AI</span>
                </>
              )}
            </button>
          </div>
        </form>
      </section>

      {/* Structured Result Cards */}
      {result && !isAnalyzing && (
        <section
          aria-live="polite"
          aria-label="תוצאת ניתוח CarCare AI"
          className="overflow-hidden rounded-2xl border border-sky-200 bg-white shadow-sm"
        >
          {/* Result Header */}
          <div className="border-b border-slate-100 bg-gradient-to-l from-sky-50 to-teal-50/70 px-5 py-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-sky-700">
                {result.input_type || 'ניתוח CarCare AI'}
              </span>
              <span
                className={`inline-flex items-center gap-1 rounded-full border px-3 py-0.5 text-xs font-bold ${urgencyMeta.badge}`}
              >
                <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                דחיפות: {result.urgency}
              </span>
            </div>
            <h3 className="mt-1.5 text-lg font-extrabold text-slate-900">{result.title}</h3>
          </div>

          <div className="space-y-4 p-5">
            {/* Card 1: What was done / issue meaning */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4">
              <h4 className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
                <ClipboardList className="h-4 w-4 text-sky-600" aria-hidden="true" />
                <span>מה בוצע / משמעות התקלה</span>
              </h4>
              <p className="mt-2 text-sm leading-relaxed text-slate-700">{result.what_was_done}</p>

              {Array.isArray(result.key_points) && result.key_points.length > 0 && (
                <ul className="mt-3 space-y-1.5 border-t border-slate-200/70 pt-3">
                  {result.key_points.map((point, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-2 text-xs leading-relaxed text-slate-700"
                    >
                      <CheckCircle2
                        className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal-600"
                        aria-hidden="true"
                      />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Cards 2 & 3: Urgency + Price Fairness */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className={`rounded-xl border p-4 ${urgencyMeta.card}`}>
                <h4 className={`flex items-center gap-1.5 text-xs font-bold ${urgencyMeta.title}`}>
                  <ShieldAlert className={`h-4 w-4 ${urgencyMeta.icon}`} aria-hidden="true" />
                  <span>רמת דחיפות: {result.urgency}</span>
                </h4>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-700">{urgencyMeta.hint}</p>
              </div>

              <div className="rounded-xl border border-sky-200 bg-sky-50/60 p-4">
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <h4 className="flex items-center gap-1.5 text-xs font-bold text-sky-900">
                    <Coins className="h-4 w-4 text-sky-700" aria-hidden="true" />
                    <span>הערכת הוגנות מחיר / עלות משוערת</span>
                  </h4>
                  {typeof result.detected_cost_ils === 'number' && result.detected_cost_ils > 0 && (
                    <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-bold text-sky-800 shadow-2xs">
                      זוהה: {formatCurrency(result.detected_cost_ils)}
                    </span>
                  )}
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-sky-950/90">
                  {result.price_fairness}
                </p>
              </div>
            </div>

            {/* Card 4: Next Steps */}
            <div className="rounded-xl border border-teal-200 bg-teal-50/60 p-4">
              <h4 className="flex items-center gap-1.5 text-xs font-bold text-teal-900">
                <Lightbulb className="h-4 w-4 text-teal-700" aria-hidden="true" />
                <span>המלצה פרקטית להמשך</span>
              </h4>
              <p className="mt-1.5 text-xs leading-relaxed text-teal-950/90">
                {result.next_steps}
              </p>
            </div>

            {savedSuccess && (
              <div
                role="status"
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-teal-200 bg-teal-50 px-4 py-3 text-xs font-semibold text-teal-900"
              >
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-teal-600" aria-hidden="true" />
                  <span>הניתוח נשמר בהצלחה בהיסטוריית הטיפולים של {vehicle.name}!</span>
                </div>
                {onNavigateHistory && (
                  <button
                    type="button"
                    onClick={onNavigateHistory}
                    className="rounded-lg bg-teal-700 px-3 py-1 text-[11px] font-bold text-white transition hover:bg-teal-800"
                  >
                    צפה בהיסטוריה
                  </button>
                )}
              </div>
            )}

            {/* Action to log directly into maintenance_logs */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
              <p className="text-[11px] text-slate-500">
                מופעל על ידי Gemini AI דרך Supabase Edge Function מאובטח.
              </p>

              <button
                type="button"
                onClick={() => setIsSaveModalOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-sky-700"
              >
                <PlusCircle className="h-4 w-4" aria-hidden="true" />
                <span>שמור בהיסטוריית הטיפולים</span>
              </button>
            </div>
          </div>
        </section>
      )}

      {isSaveModalOpen && result && (
        <AddTreatmentModal
          vehicle={vehicle}
          initialValues={buildSaveInitialValues()}
          onClose={() => setIsSaveModalOpen(false)}
          onSubmitTreatment={handleSaveTreatment}
        />
      )}
    </div>
  );
}
