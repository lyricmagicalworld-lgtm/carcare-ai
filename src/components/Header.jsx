import { Car, LayoutDashboard, LogOut, Plus, Sparkles, Wrench } from 'lucide-react';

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
      <div className="mx-auto max-w-4xl px-4 py-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-sky-600 to-teal-500 text-white shadow-sm">
              <Car className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h1 className="text-lg font-bold leading-tight text-slate-900">
                CarCare <span className="text-sky-600">AI</span>
              </h1>
              <p className="text-xs text-slate-500">ניהול תחזוקה חכם לרכב פרטי</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {userEmail && (
              <span
                title={userEmail}
                className="hidden max-w-[180px] truncate rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600 sm:inline-block"
              >
                {userEmail}
              </span>
            )}

            <button
              type="button"
              onClick={onOpenAddVehicle}
              className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:bg-sky-700 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:ring-offset-1"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>הוסף רכב</span>
            </button>

            <button
              type="button"
              onClick={onSignOut}
              disabled={isSigningOut}
              title="התנתק מהחשבון"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 focus:outline-none focus:ring-2 focus:ring-sky-500 disabled:opacity-60"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{isSigningOut ? 'מתנתק...' : 'התנתק'}</span>
            </button>
          </div>
        </div>

        {/* Vehicle Switcher Strip */}
        {hasVehicles && (
          <div className="mt-3 flex items-center gap-2 overflow-x-auto pb-1">
            <span className="shrink-0 text-xs font-medium text-slate-500">הרכבים שלי:</span>
            {vehicles.map((vehicle) => {
              const isActive = vehicle.id === activeVehicleId;
              return (
                <button
                  key={vehicle.id}
                  type="button"
                  onClick={() => onSelectVehicle(vehicle.id)}
                  className={`shrink-0 rounded-full border px-3 py-1 text-xs font-medium transition focus:outline-none focus:ring-2 focus:ring-sky-500 ${
                    isActive
                      ? 'border-sky-600 bg-sky-50 text-sky-800 shadow-xs'
                      : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300 hover:bg-slate-100'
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
          <nav aria-label="ניווט ראשי" className="mt-3 hidden gap-2 border-t border-slate-100 pt-2.5 md:flex">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onTabChange(item.id)}
                  className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition focus:outline-none focus:ring-2 focus:ring-sky-500 ${
                    isActive
                      ? 'bg-sky-600 text-white shadow-sm'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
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
