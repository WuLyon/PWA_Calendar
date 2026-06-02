import { CalendarDays, NotebookTabs, Search, Settings } from 'lucide-react';
import type { AppTab } from '../../types/domain';

interface TabBarProps {
  activeTab: AppTab;
  onChange: (tab: AppTab) => void;
}

const tabs: Array<{ id: AppTab; label: string; icon: typeof CalendarDays }> = [
  { id: 'calendar', label: '日历', icon: CalendarDays },
  { id: 'notes', label: '备忘录', icon: NotebookTabs },
  { id: 'search', label: '搜索', icon: Search },
  { id: 'settings', label: '设置', icon: Settings }
];

export function TabBar({ activeTab, onChange }: TabBarProps) {
  return (
    <nav className="tab-bar" aria-label="主导航">
      {tabs.map((tab) => {
        const Icon = tab.icon;
        return (
          <button
            key={tab.id}
            className={`tab-button ${activeTab === tab.id ? 'is-active' : ''}`}
            type="button"
            onClick={() => onChange(tab.id)}
            aria-current={activeTab === tab.id ? 'page' : undefined}
          >
            <Icon size={22} aria-hidden="true" />
            <span>{tab.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
