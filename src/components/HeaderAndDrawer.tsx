import {
  AlertTriangle,
  BookmarkCheck,
  Building2,
  Calendar,
  Compass,
  Crown,
  Globe,
  Menu,
  QrCode,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  User,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { TRANSLATIONS, pickI18n } from '../i18n/translations';
import type { Fair, Language } from '../types';

interface HeaderAndDrawerProps {
  fair: Fair;
  lang: Language;
  onChangeLang: (lang: Language) => void;
  isOnline: boolean;
  pendingCount: number;
  onSyncNow: () => void;
  drawerOpen: boolean;
  setDrawerOpen: (open: boolean) => void;
  onNavigate: (tab: 'home' | 'expo' | 'agenda' | 'journey') => void;
  onOpenFairs: () => void;
  onOpenAdmin: () => void;
  onOpenPlans: () => void;
  onOpenScan: () => void;
}

export function HeaderAndDrawer({
  fair,
  lang,
  onChangeLang,
  isOnline,
  pendingCount,
  onSyncNow,
  drawerOpen,
  setDrawerOpen,
  onNavigate,
  onOpenFairs,
  onOpenAdmin,
  onOpenPlans,
  onOpenScan,
}: HeaderAndDrawerProps) {
  const t = TRANSLATIONS[lang];
  const fairTitle = pickI18n(fair.name, fair.name_i18n, lang);

  return (
    <>
      <header className="sticky top-0 z-40 mx-auto w-full max-w-md border-b border-slate-100 bg-white/90 px-4 py-3 backdrop-blur-md">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label="Menu"
            className="flex h-10 w-10 items-center justify-center rounded-2xl bg-slate-100 text-slate-800 transition active:scale-95"
          >
            <Menu className="h-5 w-5" />
          </button>

          <button
            type="button"
            onClick={onOpenFairs}
            className="flex flex-col items-center text-center active:scale-95"
          >
            <span
              className="font-display text-xl font-black italic uppercase tracking-wide leading-none"
              style={{ color: fair.theme_secondary }}
            >
              {fair.code} ▾
            </span>
            <span className="mt-0.5 max-w-[140px] truncate text-[10px] font-bold uppercase tracking-widest text-slate-400">
              {fairTitle}
            </span>
          </button>

          <div className="flex items-center gap-1.5">
            {/* Language Pill Selector (ES / EN / FR) */}
            <div className="flex items-center rounded-full bg-slate-100 p-1">
              {(['es', 'en', 'fr'] as Language[]).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => onChangeLang(code)}
                  className={`rounded-full px-1.5 py-1 text-[10px] font-black uppercase transition ${
                    lang === code
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  {code}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => onNavigate('journey')}
              aria-label={t.navJourney}
              className="flex h-9 w-9 items-center justify-center rounded-2xl bg-slate-100 text-slate-800 transition active:scale-95"
            >
              <BookmarkCheck className="h-4 w-4" style={{ color: fair.theme_secondary }} />
            </button>
          </div>
        </div>

        {/* Connectivity & Offline Sync Pill */}
        <div className="mt-2 flex items-center justify-between rounded-full bg-slate-50 px-3 py-1 text-[11px]">
          <div className="flex items-center gap-1.5 font-semibold">
            {isOnline ? (
              <>
                <Wifi className="h-3.5 w-3.5 text-emerald-600" />
                <span className="text-slate-600">{t.onlineReady}</span>
              </>
            ) : (
              <>
                <WifiOff className="h-3.5 w-3.5 text-amber-600" />
                <span className="text-amber-700">{t.offlineReady}</span>
              </>
            )}
          </div>
          {pendingCount > 0 && (
            <button
              type="button"
              onClick={onSyncNow}
              className="flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800 active:scale-95"
            >
              <RefreshCw className="h-3 w-3" />
              {pendingCount} {t.pendingSync}
            </button>
          )}
        </div>
      </header>

      {/* Slide-over Drawer (Di Guiski style) */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-sm"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="relative z-10 flex h-full w-80 max-w-[85vw] flex-col justify-between overflow-y-auto bg-white p-6 shadow-2xl">
            <div>
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div className="flex items-center gap-3">
                  <div
                    className="flex h-11 w-11 items-center justify-center rounded-2xl text-white shadow-md"
                    style={{ backgroundColor: fair.theme_secondary }}
                  >
                    <User className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="font-display text-lg font-black italic uppercase text-slate-900">
                      {t.appName}
                    </p>
                    <p className="text-xs font-medium text-slate-500">{t.drawerVisitor}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  className="rounded-full bg-slate-100 p-2 text-slate-600"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <nav className="mt-5 space-y-1.5">
                <button
                  type="button"
                  onClick={() => {
                    onNavigate('home');
                    setDrawerOpen(false);
                  }}
                  className="flex w-full items-center gap-3 rounded-2xl px-3.5 py-2.5 text-left text-sm font-bold text-slate-800 hover:bg-slate-100"
                >
                  <Compass className="h-4 w-4" style={{ color: fair.theme_secondary }} />
                  {t.navHome}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDrawerOpen(false);
                    onOpenFairs();
                  }}
                  className="flex w-full items-center gap-3 rounded-2xl px-3.5 py-2.5 text-left text-sm font-bold text-slate-800 hover:bg-slate-100"
                >
                  <Globe className="h-4 w-4" style={{ color: fair.theme_secondary }} />
                  {t.navFairs}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDrawerOpen(false);
                    onOpenScan();
                  }}
                  className="flex w-full items-center gap-3 rounded-2xl px-3.5 py-2.5 text-left text-sm font-bold text-slate-800 hover:bg-slate-100"
                >
                  <QrCode className="h-4 w-4" style={{ color: fair.theme_secondary }} />
                  {t.scanTitle}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onNavigate('expo');
                    setDrawerOpen(false);
                  }}
                  className="flex w-full items-center gap-3 rounded-2xl px-3.5 py-2.5 text-left text-sm font-bold text-slate-800 hover:bg-slate-100"
                >
                  <Building2 className="h-4 w-4" style={{ color: fair.theme_secondary }} />
                  {t.navExpo}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onNavigate('agenda');
                    setDrawerOpen(false);
                  }}
                  className="flex w-full items-center gap-3 rounded-2xl px-3.5 py-2.5 text-left text-sm font-bold text-slate-800 hover:bg-slate-100"
                >
                  <Calendar className="h-4 w-4" style={{ color: fair.theme_secondary }} />
                  {t.navAgenda}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onNavigate('journey');
                    setDrawerOpen(false);
                  }}
                  className="flex w-full items-center gap-3 rounded-2xl px-3.5 py-2.5 text-left text-sm font-bold text-slate-800 hover:bg-slate-100"
                >
                  <BookmarkCheck className="h-4 w-4" style={{ color: fair.theme_secondary }} />
                  {t.navJourney}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDrawerOpen(false);
                    onOpenPlans();
                  }}
                  className="flex w-full items-center gap-3 rounded-2xl px-3.5 py-2.5 text-left text-sm font-bold text-slate-800 hover:bg-slate-100"
                >
                  <Crown className="h-4 w-4 text-amber-500" />
                  {t.plansCardTitle}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDrawerOpen(false);
                    onOpenAdmin();
                  }}
                  className="flex w-full items-center gap-3 rounded-2xl bg-slate-900 px-3.5 py-2.5 text-left text-sm font-bold text-white"
                >
                  <ShieldCheck className="h-4 w-4 text-[#EDBBA4]" />
                  {t.standAdminAccess}
                </button>
              </nav>

              <div className="mt-6 space-y-2 border-t border-slate-100 pt-4">
                <a
                  href={fair.di_guiski_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between rounded-2xl bg-[#EDBBA4]/30 px-3.5 py-2.5 text-xs font-extrabold text-slate-900"
                >
                  <span className="flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-[#B91F1C]" />
                    Di Guiski App (AR)
                  </span>
                  <span>↗</span>
                </a>
                <a
                  href={fair.travelfest_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between rounded-2xl bg-slate-100 px-3.5 py-2.5 text-xs font-bold text-slate-800"
                >
                  <span>{t.tourismLink}</span>
                  <span>↗</span>
                </a>
                {fair.emergency_url && (
                  <a
                    href={fair.emergency_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between rounded-2xl bg-red-50 px-3.5 py-2.5 text-xs font-bold text-red-700"
                  >
                    <span className="flex items-center gap-2">
                      <AlertTriangle className="h-4 w-4" />
                      {t.emergencies}
                    </span>
                    <span>↗</span>
                  </a>
                )}
              </div>
            </div>

            <div className="border-t border-slate-100 pt-4 text-center text-[10px] font-semibold text-slate-400">
              {t.footerRights}
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
