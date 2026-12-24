import { Globe, Handshake, Home, Store } from 'lucide-react';
import { TRANSLATIONS } from '../i18n/translations';
import type { Language } from '../types';

export type AppTab = 'home' | 'expo' | 'agenda' | 'deportes' | 'espectaculos' | 'journey' | 'aliados';

interface BottomNavProps {
  activeTab: AppTab;
  onChangeTab: (tab: AppTab) => void;
  onOpenFairs: () => void;
  lang: Language;
  primaryColor: string;
  accentColor: string;
}

export function BottomNav({
  activeTab,
  onChangeTab,
  onOpenFairs,
  lang,
  primaryColor,
  accentColor,
}: BottomNavProps) {
  const t = TRANSLATIONS[lang];

  return (
    <div className="fixed bottom-4 left-0 right-0 z-40 mx-auto max-w-md px-4">
      <nav
        className="flex items-center justify-around rounded-[2rem] px-2 py-2.5 shadow-[0_10px_30px_rgba(0,0,0,0.35)]"
        style={{ backgroundColor: accentColor, color: primaryColor }}
      >
        <button
          type="button"
          onClick={() => onChangeTab('home')}
          className={`flex flex-col items-center gap-1 rounded-2xl px-3 py-1 transition active:scale-95 ${
            activeTab === 'home' ? 'bg-white/20 font-extrabold' : 'opacity-85 hover:opacity-100'
          }`}
        >
          <Home className="h-5 w-5" />
          <span className="text-[10px] tracking-wide">{t.navHome}</span>
        </button>

        <button
          type="button"
          onClick={onOpenFairs}
          className="flex flex-col items-center gap-1 rounded-2xl px-3 py-1 opacity-90 transition hover:opacity-100 active:scale-95"
        >
          <Globe className="h-5 w-5" />
          <span className="text-[10px] tracking-wide">{t.navFairs}</span>
        </button>

        <button
          type="button"
          onClick={() => onChangeTab('expo')}
          className={`flex flex-col items-center gap-1 rounded-2xl px-3 py-1 transition active:scale-95 ${
            activeTab === 'expo' ? 'bg-white/20 font-extrabold' : 'opacity-85 hover:opacity-100'
          }`}
        >
          <Store className="h-5 w-5" />
          <span className="text-[10px] tracking-wide">{t.navExpo}</span>
        </button>

        <button
          type="button"
          onClick={() => onChangeTab('aliados')}
          className={`flex flex-col items-center gap-1 rounded-2xl px-3 py-1 transition active:scale-95 ${
            activeTab === 'aliados' ? 'bg-white/20 font-extrabold' : 'opacity-85 hover:opacity-100'
          }`}
        >
          <Handshake className="h-5 w-5" />
          <span className="text-[10px] tracking-wide">{t.navAllies}</span>
        </button>
      </nav>
    </div>
  );
}
