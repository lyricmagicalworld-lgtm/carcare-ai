import { Component, useEffect, useId, useRef } from 'react';
import { AlertCircle, ArrowRight, CheckCircle2, Loader2, RefreshCw, X } from 'lucide-react';

const BUTTON_VARIANTS = {
  primary:
    'border border-sky-700 bg-sky-700 text-white shadow-xs hover:border-sky-800 hover:bg-sky-800 focus-visible:ring-sky-700',
  secondary:
    'border border-slate-300 bg-white text-slate-800 shadow-2xs hover:border-slate-400 hover:bg-slate-50 hover:text-slate-950 focus-visible:ring-sky-700',
  ghost:
    'border border-transparent bg-transparent text-slate-700 hover:bg-slate-100 hover:text-slate-950 focus-visible:ring-sky-700',
  danger:
    'border border-rose-300 bg-rose-50 text-rose-800 hover:border-rose-400 hover:bg-rose-100 focus-visible:ring-rose-700',
  dangerSolid:
    'border border-rose-700 bg-rose-700 text-white shadow-xs hover:border-rose-800 hover:bg-rose-800 focus-visible:ring-rose-700',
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
  ghost: 'text-slate-600 hover:bg-slate-100 hover:text-slate-950 focus-visible:ring-sky-700',
  secondary:
    'border border-slate-300 bg-white text-slate-700 shadow-2xs hover:border-slate-400 hover:bg-slate-50 hover:text-slate-950 focus-visible:ring-sky-700',
  danger:
    'border border-rose-300 bg-rose-50 text-rose-800 hover:border-rose-400 hover:bg-rose-100 focus-visible:ring-rose-700',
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
        <span className="inline-flex items-center rounded-full border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 shadow-2xs">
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
      className={`rounded-2xl border border-rose-300 bg-rose-50 p-4 text-rose-950 ${className}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <AlertCircle
            className="mt-0.5 h-5 w-5 shrink-0 text-rose-700"
            strokeWidth={2}
            aria-hidden="true"
          />
          <div className="space-y-1">
            {title && <p className="text-sm font-bold text-rose-950">{title}</p>}
            <p className="text-sm font-medium leading-relaxed text-rose-900">{message}</p>
            {guidance && (
              <p className="text-xs leading-relaxed text-rose-800">{guidance}</p>
            )}
          </div>
        </div>

        {onDismiss && (
          <IconButton
            onClick={onDismiss}
            aria-label="סגור הודעת שגיאה"
            className="h-9 w-9 text-rose-700 hover:bg-rose-100 hover:text-rose-950"
          >
            <X className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
          </IconButton>
        )}
      </div>

      {onRetry && (
        <div className="mt-3 flex flex-wrap items-center gap-2 ps-8">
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

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(',');

export function ModalDialog({
  isOpen = true,
  onClose,
  disableClose = false,
  labelledBy,
  maxWidthClass = 'max-w-md',
  children,
}) {
  const panelRef = useRef(null);
  const previousFocusRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return undefined;

    previousFocusRef.current = document.activeElement;
    const panel = panelRef.current;

    if (panel) {
      const focusables = panel.querySelectorAll(FOCUSABLE_SELECTOR);
      if (focusables.length > 0) {
        focusables[0].focus();
      } else {
        panel.focus();
      }
    }

    function handleKeyDown(e) {
      if (e.key === 'Escape') {
        if (!disableClose) {
          e.preventDefault();
          onClose();
        }
        return;
      }

      if (e.key === 'Tab' && panel) {
        const focusables = Array.from(panel.querySelectorAll(FOCUSABLE_SELECTOR)).filter(
          (el) => el.offsetParent !== null
        );
        if (focusables.length === 0) {
          e.preventDefault();
          return;
        }
        const first = focusables[0];
        const last = focusables[focusables.length - 1];

        if (e.shiftKey) {
          if (document.activeElement === first || !panel.contains(document.activeElement)) {
            e.preventDefault();
            last.focus();
          }
        } else if (document.activeElement === last || !panel.contains(document.activeElement)) {
          e.preventDefault();
          first.focus();
        }
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      if (previousFocusRef.current && typeof previousFocusRef.current.focus === 'function') {
        previousFocusRef.current.focus();
      }
    };
  }, [isOpen, disableClose, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/60 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby={labelledBy}
      onClick={(e) => {
        if (e.target === e.currentTarget && !disableClose) onClose();
      }}
    >
      <div
        ref={panelRef}
        tabIndex={-1}
        className={`max-h-[92vh] w-full ${maxWidthClass} overflow-y-auto rounded-t-2xl border border-slate-200 bg-white p-5 shadow-xl focus:outline-none sm:rounded-2xl sm:p-6`}
      >
        {children}
      </div>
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
          <div className="w-full max-w-md rounded-2xl border border-rose-300 bg-white p-6 text-center shadow-sm sm:p-8">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-700">
              <AlertCircle className="h-6 w-6" strokeWidth={2} aria-hidden="true" />
            </div>
            <h1 className="mt-4 text-lg font-bold text-slate-900">אירעה תקלה בלתי צפויה</h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-700">
              האפליקציה נתקלה בשגיאה לא צפויה. ניתן לטעון מחדש את העמוד כדי להמשיך בבטחה.
            </p>
            {this.state.errorMessage && (
              <p className="mt-3 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700">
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

export function StatusToast({ message, onDismiss }) {
  if (!message) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      aria-atomic="true"
      className="fixed bottom-20 start-4 end-4 z-50 flex items-center justify-between gap-3 rounded-2xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-emerald-950 shadow-lg sm:bottom-6 sm:end-6 sm:start-auto sm:max-w-md"
    >
      <div className="flex items-center gap-2.5">
        <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-700" strokeWidth={2} aria-hidden="true" />
        <p className="text-sm font-semibold">{message}</p>
      </div>
      {onDismiss && (
        <IconButton
          onClick={onDismiss}
          aria-label="סגור הודעה"
          className="h-8 w-8 text-emerald-800 hover:bg-emerald-100 hover:text-emerald-950"
        >
          <X className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
        </IconButton>
      )}
    </div>
  );
}

export function ConfirmDialog({
  isOpen,
  onClose,
  onConfirm,
  title = 'בטוח שרוצים למחוק?',
  description = 'פעולה זו אינה ניתנת לביטול.',
  confirmLabel = 'אישור מחיקה',
  cancelLabel = 'ביטול',
  isConfirming = false,
}) {
  const titleId = useId();
  const descriptionId = useId();

  return (
    <ModalDialog
      isOpen={isOpen}
      onClose={onClose}
      disableClose={isConfirming}
      labelledBy={titleId}
      maxWidthClass="max-w-md"
    >
      <div className="space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-700">
              <AlertCircle className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
            </div>
            <div>
              <h2 id={titleId} className="text-base font-bold text-slate-900">
                {title}
              </h2>
              {description && (
                <p id={descriptionId} className="mt-1 text-sm leading-relaxed text-slate-700">
                  {description}
                </p>
              )}
            </div>
          </div>
          <IconButton
            onClick={onClose}
            disabled={isConfirming}
            aria-label="סגור חלון אישור"
          >
            <X className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
          </IconButton>
        </div>

        <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
          <ActionButton
            variant="secondary"
            onClick={onClose}
            disabled={isConfirming}
          >
            {cancelLabel}
          </ActionButton>
          <ActionButton
            variant="dangerSolid"
            onClick={onConfirm}
            disabled={isConfirming}
          >
            {isConfirming && (
              <Loader2 className="h-4 w-4 animate-spin" strokeWidth={2} aria-hidden="true" />
            )}
            <span>{isConfirming ? 'מוחק...' : confirmLabel}</span>
          </ActionButton>
        </div>
      </div>
    </ModalDialog>
  );
}
