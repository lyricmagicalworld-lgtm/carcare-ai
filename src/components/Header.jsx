import { Car, LayoutDashboard, Loader2, LogOut, Plus, Sparkles, Wrench } from 'lucide-react';
import { ActionButton } from './ui';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'דשבורד רכב', icon: LayoutDashboard },
  { id: 'history', label: 'היסטוריית טיפולים', icon: Wrench },
  { id: 'analyzer', label: 'מנתח חשבונית / תקלה', icon: Sparkles },
];

export default function Header({
  activeTab,
  onTabChange,
  vehicles,
  activeVehicleId,
  onSelectVehicle,
  onOpenAddVehicle,
  userEmail,
  onSignOut,
  isSigningOut,
}) {
  const hasVehicles = vehicles.length > 0;

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-md">
      <div className="mx-auto max-w-4xl px-4 py-3.5 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-sky-700 to-teal-700 text-white shadow-xs">
              <Car className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
            </div>
            <div>
              <h1 className="text-lg font-extrabold leading-tight text-slate-900">
                CarCare <span className="text-sky-700">AI</span>
              </h1>
              <p className="text-xs font-medium text-slate-600">ניהול תחזוקה חכם לרכב פרטי</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {userEmail && (
              <span
                dir="ltr"
                title={userEmail}
                className="hidden max-w-[190px] truncate rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 sm:inline-block"
              >
                {userEmail}
              </span>
            )}

            <ActionButton variant="primary" onClick={onOpenAddVehicle}>
              <Plus className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
              <span>הוסף רכב</span>
            </ActionButton>

            <ActionButton
              variant="secondary"
              onClick={onSignOut}
              disabled={isSigningOut}
              title="התנתק מהחשבון"
            >
              {isSigningOut ? (
                <Loader2 className="h-4 w-4 shrink-0 animate-spin" strokeWidth={2} aria-hidden="true" />
              ) : (
                <LogOut
                  className="h-4 w-4 shrink-0 rtl:-scale-x-100"
                  strokeWidth={2}
                  aria-hidden="true"
                />
              )}
              <span>{isSigningOut ? 'מתנתק...' : 'התנתק'}</span>
            </ActionButton>
          </div>
        </div>

        {/* Vehicle Switcher Strip */}
        {hasVehicles && (
          <div className="mt-3.5 flex items-center gap-2.5 overflow-x-auto pb-1">
            <span className="shrink-0 text-xs font-semibold text-slate-700">הרכבים שלי:</span>
            {vehicles.map((vehicle) => {
              const isActive = vehicle.id === activeVehicleId;
              return (
                <button
                  key={vehicle.id}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => onSelectVehicle(vehicle.id)}
                  className={`inline-flex h-9 shrink-0 items-center rounded-full border px-3.5 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-700 focus-visible:ring-offset-1 ${
                    isActive
                      ? 'border-sky-700 bg-sky-50 text-sky-900 shadow-2xs'
                      : 'border-slate-300 bg-slate-50 text-slate-700 hover:border-slate-400 hover:bg-slate-100 hover:text-slate-950'
                  }`}
                >
                  {vehicle.name} · {vehicle.year}
                </button>
              );
            })}
          </div>
        )}

        {/* Desktop Navigation */}
        {hasVehicles && (
          <nav
            aria-label="ניווט ראשי"
            className="mt-3.5 hidden gap-2.5 border-t border-slate-100 pt-3 md:flex"
          >
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onTabChange(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`inline-flex h-10 items-center gap-2 rounded-xl px-4 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-700 focus-visible:ring-offset-1 ${
                    isActive
                      ? 'bg-sky-700 text-white shadow-xs'
                      : 'text-slate-700 hover:bg-slate-100 hover:text-slate-950'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        )}
      </div>
    </header>
  );
}
