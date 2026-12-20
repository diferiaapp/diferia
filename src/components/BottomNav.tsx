import { BookmarkCheck, Calendar, Compass, Store } from 'lucide-react';
import { TRANSLATIONS } from '../i18n/translations';
import type { Language } from '../types';

interface BottomNavProps {
  activeTab: 'home' | 'expo' | 'agenda' | 'journey';
  onChangeTab: (tab: 'home' | 'expo' | 'agenda' | 'journey') => void;
  lang: Language;
  accentColor: string;
}

export function BottomNav({ activeTab, onChangeTab, lang, accentColor }: BottomNavProps) {
  const t = TRANSLATIONS[lang];

  const items: { id: 'home' | 'expo' | 'agenda' | 'journey'; label: string; icon: typeof Compass }[] = [
    { id: 'home', label: t.navHome, icon: Compass },
    { id: 'expo', label: t.navExpo, icon: Store },
    { id: 'agenda', label: t.navAgenda, icon: Calendar },
    { id: 'journey', label: t.navJourney, icon: BookmarkCheck },
  ];

  return (
    <div className="fixed bottom-4 left-0 right-0 z-40 mx-auto max-w-md px-4">
      <nav
        className="flex items-center justify-around rounded-[2rem] px-2 py-2.5 text-white shadow-[0_10px_30px_rgba(0,0,0,0.35)]"
        style={{ backgroundColor: accentColor }}
      >
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onChangeTab(item.id)}
              className={`flex flex-col items-center gap-1 rounded-2xl px-3 py-1 transition active:scale-95 ${
                isActive ? 'bg-white/20 font-extrabold' : 'opacity-80 hover:opacity-100'
              }`}
            >
              <Icon className="h-5 w-5" />
              <span className="text-[10px] tracking-wide">{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
