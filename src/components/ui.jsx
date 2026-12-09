import { Component } from 'react';
import { AlertCircle, ArrowRight, Loader2, RefreshCw, X } from 'lucide-react';

const BUTTON_VARIANTS = {
  primary:
    'border border-sky-600 bg-sky-600 text-white shadow-xs hover:border-sky-700 hover:bg-sky-700 focus-visible:ring-sky-500',
  secondary:
    'border border-slate-200 bg-white text-slate-700 shadow-2xs hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 focus-visible:ring-sky-500',
  ghost:
    'border border-transparent bg-transparent text-slate-600 hover:bg-slate-100 hover:text-slate-900 focus-visible:ring-sky-500',
  danger:
    'border border-rose-200 bg-rose-50 text-rose-700 hover:border-rose-300 hover:bg-rose-100 focus-visible:ring-rose-500',
  dangerSolid:
    'border border-rose-600 bg-rose-600 text-white shadow-xs hover:border-rose-700 hover:bg-rose-700 focus-visible:ring-rose-500',
};

export function ActionButton({
  type = 'button',
  variant = 'primary',
  fullWidth = false,
  className = '',
  disabled = false,
  children,
  ...props
}) {
  const variantClasses = BUTTON_VARIANTS[variant] || BUTTON_VARIANTS.primary;
  return (
    <button
      type={type}
      disabled={disabled}
      className={`inline-flex h-10 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold whitespace-nowrap transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 ${
        fullWidth ? 'w-full' : ''
      } ${variantClasses} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

const ICON_BUTTON_VARIANTS = {
  ghost: 'text-slate-500 hover:bg-slate-100 hover:text-slate-800 focus-visible:ring-sky-500',
  secondary:
    'border border-slate-200 bg-white text-slate-600 shadow-2xs hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 focus-visible:ring-sky-500',
  danger:
    'border border-rose-200 bg-rose-50 text-rose-700 hover:border-rose-300 hover:bg-rose-100 focus-visible:ring-rose-500',
};

export function IconButton({
  type = 'button',
  variant = 'ghost',
  className = '',
  children,
  ...props
}) {
  const variantClasses = ICON_BUTTON_VARIANTS[variant] || ICON_BUTTON_VARIANTS.ghost;
  return (
    <button
      type={type}
      className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 ${variantClasses} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

export function BackButton({
  onClick,
  label = 'חזרה למסך הראשי',
  variant = 'secondary',
  disabled = false,
  className = '',
}) {
  return (
    <ActionButton
      variant={variant}
      onClick={onClick}
      disabled={disabled}
      className={className}
    >
      <ArrowRight className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
      <span>{label}</span>
    </ActionButton>
  );
}

export function ScreenNavBar({ onBack, backLabel = 'חזרה למסך הראשי', locationLabel }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <BackButton onClick={onBack} label={backLabel} />
      {locationLabel && (
        <span className="inline-flex items-center rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-600 shadow-2xs">
          {locationLabel}
        </span>
      )}
    </div>
  );
}

export function ErrorAlert({
  title,
  message,
  guidance,
  onRetry,
  retryLabel = 'נסה שוב',
  isRetrying = false,
  onDismiss,
  className = '',
}) {
  if (!message) return null;

  return (
    <div
      role="alert"
      className={`rounded-2xl border border-rose-200 bg-rose-50 p-4 text-rose-900 ${className}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <AlertCircle
            className="mt-0.5 h-5 w-5 shrink-0 text-rose-600"
            strokeWidth={2}
            aria-hidden="true"
          />
          <div className="space-y-1">
            {title && <p className="text-sm font-bold text-rose-900">{title}</p>}
            <p className="text-sm font-medium leading-relaxed text-rose-800">{message}</p>
            {guidance && (
              <p className="text-xs leading-relaxed text-rose-700">{guidance}</p>
            )}
          </div>
        </div>

        {onDismiss && (
          <IconButton
            onClick={onDismiss}
            aria-label="סגור הודעת שגיאה"
            className="h-8 w-8 text-rose-600 hover:bg-rose-100 hover:text-rose-900"
          >
            <X className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
          </IconButton>
        )}
      </div>

      {onRetry && (
        <div className="mt-3 flex flex-wrap items-center gap-2 pr-8">
          <ActionButton
            variant="danger"
            onClick={onRetry}
            disabled={isRetrying}
          >
            {isRetrying ? (
              <Loader2 className="h-4 w-4 shrink-0 animate-spin" strokeWidth={2} aria-hidden="true" />
            ) : (
              <RefreshCw className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
            )}
            <span>{isRetrying ? 'מנסה שוב...' : retryLabel}</span>
          </ActionButton>
        </div>
      )}
    </div>
  );
}

export class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      errorMessage: error instanceof Error ? error.message : 'שגיאה בלתי צפויה בממשק.',
    };
  }

  handleReload = () => {
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div
          dir="rtl"
          className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-8"
        >
          <div className="w-full max-w-md rounded-2xl border border-rose-200 bg-white p-6 text-center shadow-sm sm:p-8">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
              <AlertCircle className="h-6 w-6" strokeWidth={2} aria-hidden="true" />
            </div>
            <h1 className="mt-4 text-lg font-bold text-slate-900">אירעה תקלה בלתי צפויה</h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              האפליקציה נתקלה בשגיאה לא צפויה. ניתן לטעון מחדש את העמוד כדי להמשיך בבטחה.
            </p>
            {this.state.errorMessage && (
              <p className="mt-3 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-500">
                {this.state.errorMessage}
              </p>
            )}
            <div className="mt-5">
              <ActionButton variant="primary" fullWidth onClick={this.handleReload}>
                <RefreshCw className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
                <span>טען את האפליקציה מחדש</span>
              </ActionButton>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
