import { LayoutDashboard, BarChart3 } from 'lucide-react';

interface NavigationTabsProps {
  activeTab: 'dashboard' | 'statistics';
  onTabChange: (tab: 'dashboard' | 'statistics') => void;
}

export function NavigationTabs({ activeTab, onTabChange }: NavigationTabsProps) {
  const tabs = [
    { id: 'dashboard' as const, label: 'Dashboard', icon: LayoutDashboard },
    { id: 'statistics' as const, label: 'Статистика', icon: BarChart3 },
  ];

  return (
    <div className="flex items-center gap-2 p-1.5 bg-white/[0.03] backdrop-blur-xl rounded-2xl border border-white/[0.08] w-fit">
      {tabs.map((tab) => {
        const Icon = tab.icon;
        const isActive = activeTab === tab.id;
        
        return (
          <button
            key={tab.id}
            onClick={() => onTabChange(tab.id)}
            className={`
              relative flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-medium
              transition-all duration-300 ease-out
              ${isActive 
                ? 'text-white' 
                : 'text-white/50 hover:text-white/80 hover:bg-white/[0.05]'
              }
            `}
          >
            {/* Active background with gradient */}
            {isActive && (
              <span className="absolute inset-0 rounded-xl bg-gradient-to-r from-[hsl(265_89%_58%)] to-[hsl(265_89%_48%)]">
                <span className="absolute inset-0 rounded-xl bg-gradient-to-r from-[hsl(265_89%_58%)] to-transparent opacity-50" />
                <span className="absolute inset-0 rounded-xl shadow-[inset_0_1px_1px_rgba(255,255,255,0.2)]" />
              </span>
            )}
            
            <span className="relative flex items-center gap-2">
              <Icon className={`w-4 h-4 transition-transform duration-300 ${isActive ? 'scale-110' : ''}`} />
              {tab.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}
