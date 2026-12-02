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
      className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 pb-safe backdrop-blur-md md:hidden"
    >
      <div className="mx-auto grid max-w-md grid-cols-3 gap-1 px-2 py-1.5">
        {MOBILE_TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onTabChange(tab.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`flex flex-col items-center justify-center gap-1 rounded-xl py-2 text-xs font-semibold transition focus:outline-none focus:ring-2 focus:ring-sky-500 ${
                isActive
                  ? 'bg-sky-50 text-sky-700'
                  : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'
              }`}
            >
              <Icon className={`h-5 w-5 ${isActive ? 'text-sky-600' : ''}`} aria-hidden="true" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
