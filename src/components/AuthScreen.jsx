import { useState } from 'react';
import { AlertCircle, Car, CheckCircle2, Loader2, Lock, Mail } from 'lucide-react';
import { supabase } from '../lib/supabaseClient';
import { translateSupabaseError } from '../utils/supabaseService';
import Footer from './Footer';
import { ActionButton, ErrorAlert } from './ui';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function AuthScreen({ initialError = '', onRetrySession, onOpenAccessibility }) {
  const [mode, setMode] = useState('login'); // 'login' | 'signup'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [errorState, setErrorState] = useState(null); // { message, guidance, canRetry }
  const [infoMessage, setInfoMessage] = useState('');

  const isSignup = mode === 'signup';

  function handleModeSwitch(nextMode) {
    setMode(nextMode);
    setFieldErrors({});
    setErrorState(null);
    setInfoMessage('');
  }

  function clearFieldError(field) {
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  }

  async function submitCredentials() {
    const trimmedEmail = email.trim();
    const errors = {};
    setErrorState(null);
    setInfoMessage('');

    if (!trimmedEmail || !EMAIL_PATTERN.test(trimmedEmail)) {
      errors.email = 'יש להזין כתובת אימייל תקינה (לדוגמה: name@example.com).';
    }
    if (!password || password.length < 6) {
      errors.password = 'הסיסמה חייבת להכיל לפחות 6 תווים.';
    }

    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      return;
    }

    setIsSubmitting(true);
    try {
      if (isSignup) {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: trimmedEmail,
          password,
        });
        if (signUpError) throw signUpError;

        // If email confirmation is enabled in Supabase, session will be null until confirmed.
        if (data?.user && !data?.session) {
          setInfoMessage(
            'החשבון נוצר בהצלחה! נשלח אליך מייל אימות. לאחר אישור הכתובת ניתן להתחבר כאן.'
          );
          setMode('login');
          setPassword('');
        }
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: trimmedEmail,
          password,
        });
        if (signInError) throw signInError;
      }
    } catch (err) {
      const translated = translateSupabaseError(
        err,
        isSignup ? 'לא ניתן להשלים את ההרשמה כרגע.' : 'לא ניתן להתחבר כרגע.'
      );
      setErrorState({
        message: translated,
        guidance: isSignup
          ? 'ודאו שהאימייל תקין ושיש חיבור אינטרנט פעיל, ונסו שוב.'
          : 'בדקו את האימייל והסיסמה או עברו ללשונית "הרשמה" ליצירת חשבון חדש.',
        canRetry: true,
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  function handleSubmit(e) {
    e.preventDefault();
    submitCredentials();
  }

  const activeError =
    errorState ||
    (initialError
      ? {
          message: initialError,
          guidance: 'בדקו את החיבור לאינטרנט ונסו לטעון מחדש את מצב ההתחברות.',
          canRetry: Boolean(onRetrySession),
          isSessionError: true,
        }
      : null);

  return (
    <div dir="rtl" className="flex min-h-screen flex-col bg-slate-50">
      <main
        id="main-content"
        className="flex flex-1 flex-col items-center justify-center px-4 py-8 sm:px-6"
      >
        <div className="w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          {/* Brand Header */}
          <div className="bg-gradient-to-l from-sky-700 to-teal-700 px-6 py-6 text-white sm:px-7">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/20 text-white backdrop-blur-xs">
                <Car className="h-6 w-6" strokeWidth={2} aria-hidden="true" />
              </div>
              <div>
                <h1 className="text-xl font-extrabold leading-tight">CarCare AI</h1>
                <p className="text-xs font-medium text-sky-50">ניהול תחזוקה חכם לרכב פרטי</p>
              </div>
            </div>
            <p className="mt-4 text-sm leading-relaxed text-white">
              התחברו לחשבון האישי שלכם כדי לשמור רכבים, היסטוריית טיפולים ותזכורות בענן.
            </p>
          </div>

          <h2 className="sr-only">{isSignup ? 'הרשמה לחשבון חדש' : 'התחברות לחשבון'}</h2>

          {/* Mode Switch Tabs */}
          <div
            role="tablist"
            aria-label="בחירת מצב כניסה"
            className="grid grid-cols-2 gap-1.5 border-b border-slate-200 bg-slate-100 p-2"
          >
            <button
              type="button"
              role="tab"
              aria-selected={!isSignup}
              onClick={() => handleModeSwitch('login')}
              className={`h-10 rounded-xl text-sm font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-700 ${
                !isSignup
                  ? 'bg-white text-sky-900 shadow-xs'
                  : 'text-slate-700 hover:text-slate-950'
              }`}
            >
              התחברות
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={isSignup}
              onClick={() => handleModeSwitch('signup')}
              className={`h-10 rounded-xl text-sm font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-700 ${
                isSignup
                  ? 'bg-white text-sky-900 shadow-xs'
                  : 'text-slate-700 hover:text-slate-950'
              }`}
            >
              הרשמה
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5 p-6 sm:p-7" noValidate>
            {activeError && (
              <ErrorAlert
                message={activeError.message}
                guidance={activeError.guidance}
                onRetry={
                  activeError.canRetry
                    ? activeError.isSessionError
                      ? onRetrySession
                      : submitCredentials
                    : undefined
                }
                isRetrying={isSubmitting}
                onDismiss={errorState ? () => setErrorState(null) : undefined}
              />
            )}

            {infoMessage && (
              <div
                role="status"
                className="flex items-start gap-2.5 rounded-xl border border-teal-300 bg-teal-50 p-3.5 text-xs font-semibold leading-relaxed text-teal-900"
              >
                <CheckCircle2
                  className="mt-0.5 h-4 w-4 shrink-0 text-teal-700"
                  strokeWidth={2}
                  aria-hidden="true"
                />
                <span>{infoMessage}</span>
              </div>
            )}

            <div>
              <label htmlFor="auth-email" className="mb-1.5 block text-xs font-semibold text-slate-800">
                אימייל *
              </label>
              <div dir="ltr" className="relative">
                <Mail
                  className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-600"
                  strokeWidth={2}
                  aria-hidden="true"
                />
                <input
                  id="auth-email"
                  type="email"
                  autoComplete="email"
                  dir="ltr"
                  placeholder="name@example.com"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    clearFieldError('email');
                  }}
                  disabled={isSubmitting}
                  aria-invalid={Boolean(fieldErrors.email)}
                  aria-describedby={fieldErrors.email ? 'auth-email-error' : undefined}
                  className={`h-12 w-full rounded-xl border ps-10 pe-3.5 text-start text-base text-slate-900 placeholder:text-slate-500 focus:outline-none focus:ring-2 disabled:bg-slate-50 ${
                    fieldErrors.email
                      ? 'border-rose-400 bg-rose-50/40 focus:border-rose-600 focus:ring-rose-500/20'
                      : 'border-slate-300 bg-white focus:border-sky-700 focus:ring-sky-700/20'
                  }`}
                />
              </div>
              {fieldErrors.email && (
                <p id="auth-email-error" role="alert" className="mt-1.5 flex items-start gap-1.5 text-xs font-semibold text-rose-800">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-700" strokeWidth={2} aria-hidden="true" />
                  <span>{fieldErrors.email}</span>
                </p>
              )}
            </div>

            <div>
              <label htmlFor="auth-password" className="mb-1.5 block text-xs font-semibold text-slate-800">
                סיסמה *
              </label>
              <div dir="ltr" className="relative">
                <Lock
                  className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-600"
                  strokeWidth={2}
                  aria-hidden="true"
                />
                <input
                  id="auth-password"
                  type="password"
                  autoComplete={isSignup ? 'new-password' : 'current-password'}
                  dir="ltr"
                  placeholder="לפחות 6 תווים"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    clearFieldError('password');
                  }}
                  disabled={isSubmitting}
                  aria-invalid={Boolean(fieldErrors.password)}
                  aria-describedby={fieldErrors.password ? 'auth-password-error' : undefined}
                  className={`h-12 w-full rounded-xl border ps-10 pe-3.5 text-start text-base text-slate-900 placeholder:text-slate-500 focus:outline-none focus:ring-2 disabled:bg-slate-50 ${
                    fieldErrors.password
                      ? 'border-rose-400 bg-rose-50/40 focus:border-rose-600 focus:ring-rose-500/20'
                      : 'border-slate-300 bg-white focus:border-sky-700 focus:ring-sky-700/20'
                  }`}
                />
              </div>
              {fieldErrors.password && (
                <p id="auth-password-error" role="alert" className="mt-1.5 flex items-start gap-1.5 text-xs font-semibold text-rose-800">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-700" strokeWidth={2} aria-hidden="true" />
                  <span>{fieldErrors.password}</span>
                </p>
              )}
            </div>

            <ActionButton type="submit" variant="primary" fullWidth disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 shrink-0 animate-spin" strokeWidth={2} aria-hidden="true" />
                  <span>{isSignup ? 'יוצר חשבון...' : 'מתחבר...'}</span>
                </>
              ) : (
                <span>{isSignup ? 'צור חשבון חדש' : 'התחבר'}</span>
              )}
            </ActionButton>
          </form>
        </div>
      </main>

      {onOpenAccessibility && <Footer onOpenAccessibility={onOpenAccessibility} />}
    </div>
  );
}
