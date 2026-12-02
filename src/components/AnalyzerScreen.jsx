import { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ClipboardList,
  Coins,
  Lightbulb,
  Loader2,
  PlusCircle,
  Sparkles,
} from 'lucide-react';
import { ANALYZER_PRESETS } from '../data/seedData';
import { simulateAnalyzeText } from '../utils/analyzerEngine';

export default function AnalyzerScreen({ vehicle, onLogTreatmentFromAnalysis }) {
  const [inputText, setInputText] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  function runAnalysis(textToAnalyze) {
    const trimmed = textToAnalyze.trim();
    if (!trimmed) {
      setError('יש להדביק טקסט מחשבונית או לתאר נורת אזהרה / תקלה.');
      return;
    }

    setError('');
    setIsAnalyzing(true);

    window.setTimeout(() => {
      const analysis = simulateAnalyzeText(trimmed);
      setResult(analysis);
      setIsAnalyzing(false);
    }, 450);
  }

  function handlePresetClick(presetText) {
    setInputText(presetText);
    runAnalysis(presetText);
  }

  function handleSubmit(e) {
    e.preventDefault();
    runAnalysis(inputText);
  }

  const urgencyBadgeStyle =
    result?.urgencyLevel === 'high'
      ? 'border-rose-200 bg-rose-50 text-rose-800'
      : result?.urgencyLevel === 'medium'
        ? 'border-amber-200 bg-amber-50 text-amber-800'
        : 'border-teal-200 bg-teal-50 text-teal-800';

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

          <span className="rounded-full border border-sky-200 bg-sky-50 px-3 py-1 text-[11px] font-semibold text-sky-800">
            סימולציה חכמה (ללא שרת)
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
                onClick={() => handlePresetClick(preset.text)}
                className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:border-sky-300 hover:bg-sky-50 hover:text-sky-800"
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
              placeholder="לדוגמה: החלפת רפידות וצלחות בלם קדמיות כולל נוזל בלמים 1,680 ש״ח... או: נדלקה נורת מנוע כתומה ויש רעידות ברמזור."
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm leading-relaxed text-slate-900 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
            />
          </div>

          {error && <p className="text-xs font-medium text-rose-700">{error}</p>}

          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => {
                setInputText('');
                setResult(null);
                setError('');
              }}
              className="text-xs font-medium text-slate-500 hover:text-slate-800"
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
                  <span>מנתח...</span>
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

      {/* Structured Result Card */}
      {result && !isAnalyzing && (
        <section
          aria-live="polite"
          aria-label="תוצאת ניתוח CarCare AI"
          className="overflow-hidden rounded-2xl border border-sky-200 bg-white shadow-sm"
        >
          <div className="border-b border-slate-100 bg-gradient-to-l from-sky-50 to-teal-50/70 px-5 py-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-sky-700">{result.inputType}</span>
              <span
                className={`inline-flex items-center gap-1 rounded-full border px-3 py-0.5 text-xs font-bold ${urgencyBadgeStyle}`}
              >
                <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                דחיפות: {result.urgency}
              </span>
            </div>
            <h3 className="mt-1.5 text-lg font-extrabold text-slate-900">{result.title}</h3>
          </div>

          <div className="space-y-4 p-5">
            {/* Plain Hebrew explanation */}
            <div>
              <h4 className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
                <ClipboardList className="h-4 w-4 text-sky-600" aria-hidden="true" />
                <span>הסבר בעברית פשוטה</span>
              </h4>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-700">{result.summary}</p>
            </div>

            {/* Key points */}
            <div className="rounded-xl border border-slate-100 bg-slate-50 p-3.5">
              <h4 className="text-xs font-bold text-slate-800">נקודות עיקריות שכדאי להכיר:</h4>
              <ul className="mt-2 space-y-1.5">
                {result.itemsBreakdown.map((point, idx) => (
                  <li key={idx} className="flex items-start gap-2 text-xs leading-relaxed text-slate-700">
                    <CheckCircle2
                      className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal-600"
                      aria-hidden="true"
                    />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Price assessment */}
            <div className="rounded-xl border border-sky-100 bg-sky-50/60 p-3.5">
              <h4 className="flex items-center gap-1.5 text-xs font-bold text-sky-900">
                <Coins className="h-4 w-4 text-sky-700" aria-hidden="true" />
                <span>הערכת מחיר והוגנות</span>
              </h4>
              <p className="mt-1 text-xs leading-relaxed text-sky-950/90">
                {result.priceAssessment}
              </p>
            </div>

            {/* Next steps */}
            <div className="rounded-xl border border-teal-100 bg-teal-50/60 p-3.5">
              <h4 className="flex items-center gap-1.5 text-xs font-bold text-teal-900">
                <Lightbulb className="h-4 w-4 text-teal-700" aria-hidden="true" />
                <span>המלצה להמשך</span>
              </h4>
              <p className="mt-1 text-xs leading-relaxed text-teal-950/90">
                {result.recommendation}
              </p>
            </div>

            {/* Action to log directly in history */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
              <p className="text-[11px] text-slate-500">
                הניתוח מבוסס על סימולציית דמה מקומית. בגרסה הבאה יחובר ל-Gemini API.
              </p>

              <button
                type="button"
                onClick={() =>
                  onLogTreatmentFromAnalysis({
                    category: result.suggestedCategory,
                    title: result.title,
                    notes: result.analyzedSnippet,
                  })
                }
                className="inline-flex items-center gap-1.5 rounded-xl border border-sky-200 bg-sky-50 px-3.5 py-2 text-xs font-semibold text-sky-800 transition hover:bg-sky-100"
              >
                <PlusCircle className="h-4 w-4" aria-hidden="true" />
                <span>תעד בהיסטוריית הטיפולים</span>
              </button>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
