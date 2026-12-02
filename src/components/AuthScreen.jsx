import { useState } from 'react';
import { Car, Loader2, Lock, Mail, CheckCircle2, AlertCircle } from 'lucide-react';
import { supabase } from '../lib/supabaseClient';
import { translateSupabaseError } from '../utils/supabaseService';

export default function AuthScreen() {
  const [mode, setMode] = useState('login'); // 'login' | 'signup'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [infoMessage, setInfoMessage] = useState('');

  const isSignup = mode === 'signup';

  function handleModeSwitch(nextMode) {
    setMode(nextMode);
    setError('');
    setInfoMessage('');
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const trimmedEmail = email.trim();
    setError('');
    setInfoMessage('');

    if (!trimmedEmail) {
      setError('יש להזין כתובת אימייל.');
      return;
    }
    if (!password || password.length < 6) {
      setError('הסיסמה חייבת להכיל לפחות 6 תווים.');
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
            'החשבון נוצר! נשלח אליך מייל אימות. לאחר אישור הכתובת ניתן להתחבר כאן.'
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
      setError(
        translateSupabaseError(
          err,
          isSignup ? 'לא ניתן להשלים את ההרשמה כרגע.' : 'לא ניתן להתחבר כרגע.'
        )
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div
      dir="rtl"
      className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 py-8"
    >
      <div className="w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {/* Brand Header */}
        <div className="bg-gradient-to-l from-sky-600 to-teal-600 px-6 py-6 text-white">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/15 text-white backdrop-blur-xs">
              <Car className="h-6 w-6" aria-hidden="true" />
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
        <div className="grid grid-cols-2 border-b border-slate-100 bg-slate-50/70 p-1.5">
          <button
            type="button"
            onClick={() => handleModeSwitch('login')}
            className={`rounded-xl py-2 text-sm font-bold transition ${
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
            className={`rounded-xl py-2 text-sm font-bold transition ${
              isSignup
                ? 'bg-white text-sky-700 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            הרשמה
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          {infoMessage && (
            <div
              role="status"
              className="flex items-start gap-2 rounded-xl border border-teal-200 bg-teal-50 px-3.5 py-2.5 text-xs font-medium text-teal-800"
            >
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" aria-hidden="true" />
              <span>{infoMessage}</span>
            </div>
          )}

          <div>
            <label htmlFor="auth-email" className="mb-1.5 block text-xs font-semibold text-slate-700">
              אימייל
            </label>
            <div className="relative">
              <Mail
                className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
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
                className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pr-10 pl-3 text-left text-sm text-slate-900 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20 disabled:bg-slate-50"
              />
            </div>
          </div>

          <div>
            <label htmlFor="auth-password" className="mb-1.5 block text-xs font-semibold text-slate-700">
              סיסמה
            </label>
            <div className="relative">
              <Lock
                className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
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
                className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pr-10 pl-3 text-left text-sm text-slate-900 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20 disabled:bg-slate-50"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-sky-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-sky-700 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>{isSignup ? 'יוצר חשבון...' : 'מתחבר...'}</span>
              </>
            ) : (
              <span>{isSignup ? 'צור חשבון חדש' : 'התחבר'}</span>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
