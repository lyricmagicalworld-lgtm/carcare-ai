import { useState } from 'react';
import { Car, CheckCircle2, Loader2, Lock, Mail } from 'lucide-react';
import { supabase } from '../lib/supabaseClient';
import { translateSupabaseError } from '../utils/supabaseService';
import { ActionButton, ErrorAlert } from './ui';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function AuthScreen({ initialError = '', onRetrySession }) {
  const [mode, setMode] = useState('login'); // 'login' | 'signup'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorState, setErrorState] = useState(null); // { message, guidance, canRetry }
  const [infoMessage, setInfoMessage] = useState('');

  const isSignup = mode === 'signup';

  function handleModeSwitch(nextMode) {
    setMode(nextMode);
    setErrorState(null);
    setInfoMessage('');
  }

  async function submitCredentials() {
    const trimmedEmail = email.trim();
    setErrorState(null);
    setInfoMessage('');

    if (!trimmedEmail || !EMAIL_PATTERN.test(trimmedEmail)) {
      setErrorState({
        message: 'יש להזין כתובת אימייל תקינה.',
        guidance: 'לדוגמה: name@example.com',
        canRetry: false,
      });
      return;
    }
    if (!password || password.length < 6) {
      setErrorState({
        message: 'הסיסמה חייבת להכיל לפחות 6 תווים.',
        guidance: 'בדקו שהזנתם סיסמה מלאה ללא רווחים מיותרים.',
        canRetry: false,
      });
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

  const activeError = errorState || (initialError ? {
    message: initialError,
    guidance: 'בדקו את החיבור לאינטרנט ונסו לטעון מחדש את מצב ההתחברות.',
    canRetry: Boolean(onRetrySession),
    isSessionError: true,
  } : null);

  return (
    <div
      dir="rtl"
      className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 py-8 sm:px-6"
    >
      <div className="w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {/* Brand Header */}
        <div className="bg-gradient-to-l from-sky-600 to-teal-600 px-6 py-6 text-white sm:px-7">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/15 text-white backdrop-blur-xs">
              <Car className="h-6 w-6" strokeWidth={2} aria-hidden="true" />
            </div>
            <div>
              <h1 className="text-xl font-extrabold leading-tight">CarCare AI</h1>
              <p className="text-xs text-sky-100">ניהול תחזוקה חכם לרכב פרטי</p>
            </div>
          </div>
          <p className="mt-4 text-sm leading-relaxed text-sky-50">
            התחברו לחשבון האישי שלכם כדי לשמור רכבים, היסטוריית טיפולים ותזכורות בענן.
          </p>
        </div>

        {/* Mode Switch Tabs */}
        <div className="grid grid-cols-2 gap-1.5 border-b border-slate-100 bg-slate-50 p-2">
          <button
            type="button"
            onClick={() => handleModeSwitch('login')}
            className={`h-10 rounded-xl text-sm font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
              !isSignup
                ? 'bg-white text-sky-700 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            התחברות
          </button>
          <button
            type="button"
            onClick={() => handleModeSwitch('signup')}
            className={`h-10 rounded-xl text-sm font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
              isSignup
                ? 'bg-white text-sky-700 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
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
              className="flex items-start gap-2.5 rounded-xl border border-teal-200 bg-teal-50 p-3.5 text-xs font-medium leading-relaxed text-teal-800"
            >
              <CheckCircle2
                className="mt-0.5 h-4 w-4 shrink-0 text-teal-600"
                strokeWidth={2}
                aria-hidden="true"
              />
              <span>{infoMessage}</span>
            </div>
          )}

          <div>
            <label htmlFor="auth-email" className="mb-1.5 block text-xs font-semibold text-slate-700">
              אימייל
            </label>
            <div className="relative">
              <Mail
                className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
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
                onChange={(e) => setEmail(e.target.value)}
                disabled={isSubmitting}
                className="h-11 w-full rounded-xl border border-slate-300 bg-white pr-10 pl-3.5 text-left text-sm text-slate-900 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20 disabled:bg-slate-50"
              />
            </div>
          </div>

          <div>
            <label htmlFor="auth-password" className="mb-1.5 block text-xs font-semibold text-slate-700">
              סיסמה
            </label>
            <div className="relative">
              <Lock
                className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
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
                onChange={(e) => setPassword(e.target.value)}
                disabled={isSubmitting}
                className="h-11 w-full rounded-xl border border-slate-300 bg-white pr-10 pl-3.5 text-left text-sm text-slate-900 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20 disabled:bg-slate-50"
              />
            </div>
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
    </div>
  );
}
