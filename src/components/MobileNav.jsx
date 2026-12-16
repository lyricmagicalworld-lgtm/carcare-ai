import { LayoutDashboard, Sparkles, Wrench } from 'lucide-react';

const MOBILE_TABS = [
  { id: 'dashboard', label: 'ראשי', icon: LayoutDashboard },
  { id: 'history', label: 'טיפולים', icon: Wrench },
  { id: 'analyzer', label: 'מנתח AI', icon: Sparkles },
];

export default function MobileNav({ activeTab, onTabChange }) {
  return (
    <nav
      aria-label="ניווט תחתון"
      className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 backdrop-blur-md md:hidden"
    >
      <div className="mx-auto grid max-w-md grid-cols-3 gap-2 px-3 py-2">
        {MOBILE_TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onTabChange(tab.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`flex min-h-[52px] flex-col items-center justify-center gap-1 rounded-xl px-2 py-2 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-700 ${
                isActive
                  ? 'bg-sky-50 text-sky-900'
                  : 'text-slate-700 hover:bg-slate-100 hover:text-slate-950'
              }`}
            >
              <Icon
                className={`h-5 w-5 shrink-0 ${isActive ? 'text-sky-700' : 'text-slate-600'}`}
                strokeWidth={2}
                aria-hidden="true"
              />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
