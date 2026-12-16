import { CheckCircle2, Mail, Phone, ShieldCheck, X } from 'lucide-react';
import { ActionButton, BackButton, IconButton, ModalDialog } from './ui';

const ACCESSIBILITY_FEATURES = [
  'תאימות מלאה לשפה העברית וכיווניות מימין לשמאל (RTL) עם מאפייני פריסה לוגיים (start/end), תוך שמירה על כיווניות משמאל לימין (LTR) עבור כתובות אימייל, מספרי טלפון, קישורים ומספרי רישוי.',
  'ניווט מלא באמצעות מקלדת (Tab, Shift+Tab, Enter, Space, Escape), כולל קישור "דלג לתוכן הראשי", מסגרת מיקוד ברורה (focus-visible) ולכידת מיקוד בחלונות קופצים.',
  'ניגודיות צבעים ברמת WCAG 2.0 AA בין טקסטים, כפתורים, תגי סטטוס ואייקונים לבין הרקע.',
  'גודל גופן קריא במובייל ולפחות 16px בכל שדות הקלט, הבחירה והטקסט למניעת הגדלה (Zoom) אוטומטית.',
  'הודעות שגיאה והתראות תזכורת מפורשות בטקסט ברור ואייקון מתאים — ללא הסתמכות על צבע בלבד.',
  'היררכיית כותרות סמנטית תקינה (h1 ראשי ולאחריו h2 ו-h3), תוויות שדות מקושרות ותיאורי aria-label לכפתורי אייקון.',
];

export default function AccessibilityModal({ isOpen, onClose }) {
  return (
    <ModalDialog
      isOpen={isOpen}
      onClose={onClose}
      labelledBy="accessibility-modal-title"
      maxWidthClass="max-w-lg"
    >
      <div className="flex items-center justify-between gap-2 border-b border-slate-200 pb-4">
        <div className="flex items-center gap-2.5">
          <BackButton
            variant="ghost"
            label="חזרה"
            onClick={onClose}
            className="px-2.5"
          />
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-700">
              <ShieldCheck className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
            </div>
            <h2 id="accessibility-modal-title" className="text-base font-bold text-slate-900">
              הצהרת נגישות — CarCare AI
            </h2>
          </div>
        </div>

        <IconButton onClick={onClose} aria-label="סגור חלון הצהרת נגישות">
          <X className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
        </IconButton>
      </div>

      <div className="mt-5 space-y-5 text-sm leading-relaxed text-slate-800">
        <p>
          אפליקציית <strong>CarCare AI</strong> מונגשת בהתאם לדרישות התקן הישראלי{' '}
          <strong>ת״י 5568</strong> לנגישות תכנים באינטרנט, המבוסס על הנחיות{' '}
          <strong>WCAG 2.0 ברמת AA</strong>, במטרה לאפשר שימוש נוח, עצמאי ושוויוני לכלל הנהגים והמשתמשים.
        </p>

        <section aria-labelledby="acc-features-heading" className="space-y-3">
          <h3 id="acc-features-heading" className="text-sm font-bold text-slate-900">
            התאמות הנגישות המרכזיות במערכת
          </h3>
          <ul className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50 p-4">
            {ACCESSIBILITY_FEATURES.map((item, index) => (
              <li key={index} className="flex items-start gap-2.5 text-xs leading-relaxed text-slate-800">
                <CheckCircle2
                  className="mt-0.5 h-4 w-4 shrink-0 text-teal-700"
                  strokeWidth={2}
                  aria-hidden="true"
                />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="acc-contact-heading" className="space-y-2.5 rounded-xl border border-sky-200 bg-sky-50/70 p-4">
          <h3 id="acc-contact-heading" className="text-sm font-bold text-slate-900">
            פניות ודיווח על תקלות נגישות (פרטים לדוגמה)
          </h3>
          <p className="text-xs leading-relaxed text-slate-700">
            נתקלתם בקושי בגלישה או בפעולה באפליקציה? נשמח לקבל פנייה ולטפל בה בהקדם:
          </p>
          <div className="space-y-1.5 text-xs font-semibold text-slate-800">
            <p className="flex flex-wrap items-center gap-2">
              <Mail className="h-4 w-4 shrink-0 text-sky-700" strokeWidth={2} aria-hidden="true" />
              <span>דוא״ל:</span>
              <a
                href="mailto:accessibility@carcare-ai.example"
                dir="ltr"
                className="inline-block text-sky-800 underline hover:text-sky-950"
              >
                accessibility@carcare-ai.example
              </a>
            </p>
            <p className="flex flex-wrap items-center gap-2">
              <Phone className="h-4 w-4 shrink-0 text-sky-700" strokeWidth={2} aria-hidden="true" />
              <span>טלפון:</span>
              <a
                href="tel:+97235550199"
                dir="ltr"
                className="inline-block text-sky-800 underline hover:text-sky-950"
              >
                +972-3-555-0199
              </a>
            </p>
          </div>
          <p className="pt-1 text-xs text-slate-700">עדכון אחרון של הצהרת הנגישות: דצמבר 2026.</p>
        </section>
      </div>

      <div className="mt-6 flex justify-end border-t border-slate-100 pt-4">
        <ActionButton variant="primary" onClick={onClose}>
          סגור
        </ActionButton>
      </div>
    </ModalDialog>
  );
}
