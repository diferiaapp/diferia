import {
  AlertTriangle,
  BookmarkCheck,
  Building2,
  Calendar,
  Compass,
  Crown,
  Globe,
  IdCard,
  Lock,
  Menu,
  PlusCircle,
  QrCode,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { TRANSLATIONS, pickI18n } from '../i18n/translations';
import { APP_LOGO_FALLBACK, type Fair, type Language } from '../types';
import type { AppTab } from './BottomNav';

interface HeaderAndDrawerProps {
  fair: Fair;
  lang: Language;
  onChangeLang: (lang: Language) => void;
  isOnline: boolean;
  pendingCount: number;
  onSyncNow: () => void;
  drawerOpen: boolean;
  setDrawerOpen: (open: boolean) => void;
  onNavigate: (tab: AppTab) => void;
  onOpenFairs: () => void;
  onOpenAdmin: () => void;
  onOpenPlans: () => void;
  onOpenScan: () => void;
  onOpenSelfRegister: (mode: 'stand' | 'aliado' | 'evento') => void;
  onOpenContactCards: () => void;
}

function LangFlag({ code }: { code: Language }) {
  if (code === 'es') {
    return (
      <svg viewBox="0 0 24 16" className="h-2.5 w-3.5 rounded-[2px] shrink-0" aria-hidden="true">
        <rect width="24" height="16" fill="#AA151B" />
        <rect y="4" width="24" height="8" fill="#F1BF00" />
      </svg>
    );
  }
  if (code === 'en') {
    return (
      <svg viewBox="0 0 24 16" className="h-2.5 w-3.5 rounded-[2px] shrink-0" aria-hidden="true">
        <rect width="24" height="16" fill="#B22234" />
        <rect y="2" width="24" height="2" fill="#FFFFFF" />
        <rect y="6" width="24" height="2" fill="#FFFFFF" />
        <rect y="10" width="24" height="2" fill="#FFFFFF" />
        <rect y="14" width="24" height="2" fill="#FFFFFF" />
        <rect width="10" height="8" fill="#3C3B6E" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 16" className="h-2.5 w-3.5 rounded-[2px] shrink-0" aria-hidden="true">
      <rect width="8" height="16" fill="#002395" />
      <rect x="8" width="8" height="16" fill="#FFFFFF" />
      <rect x="16" width="8" height="16" fill="#ED2939" />
    </svg>
  );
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
  onOpenSelfRegister,
  onOpenContactCards,
}: HeaderAndDrawerProps) {
  const t = TRANSLATIONS[lang];
  const fairTitle = pickI18n(fair.name, fair.name_i18n, lang);

  return (
    <>
      <header className="sticky top-0 z-40 mx-auto w-full max-w-md border-b border-slate-200/70 bg-[#FAF8F5]/90 px-4 py-3 backdrop-blur-md">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Menu"
              className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white text-slate-800 shadow-xs transition active:scale-95"
            >
              <Menu className="h-5 w-5" />
            </button>
            <img
              src={APP_LOGO_FALLBACK}
              alt={t.appName}
              className="h-9 w-9 rounded-xl border border-slate-200 bg-white object-contain p-0.5"
            />
          </div>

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
            <span className="mt-0.5 max-w-[125px] truncate text-[10px] font-bold uppercase tracking-widest text-slate-400">
              {fairTitle}
            </span>
          </button>

          <div className="flex items-center gap-1.5">
            <div className="flex items-center rounded-full bg-white p-1 shadow-xs">
              {(['es', 'en', 'fr'] as Language[]).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => onChangeLang(code)}
                  className={`flex items-center gap-1 rounded-full px-1.5 py-1 text-[10px] font-black uppercase transition ${
                    lang === code
                      ? 'bg-emerald-500 text-white shadow-sm'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <LangFlag code={code} />
                  <span>{code}</span>
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => onNavigate('journey')}
              aria-label={t.navJourney}
              className="flex h-9 w-9 items-center justify-center rounded-2xl bg-white text-slate-800 shadow-xs transition active:scale-95"
            >
              <BookmarkCheck className="h-4 w-4" style={{ color: fair.theme_secondary }} />
            </button>
          </div>
        </div>

        {/* Connectivity & Offline Sync Pill */}
        <div className="mt-2 flex items-center justify-between rounded-full bg-white/80 px-3 py-1 text-[11px] shadow-2xs">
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
          <aside className="relative z-10 flex h-full w-80 max-w-[85vw] flex-col justify-between overflow-y-auto bg-[#FAF8F5] p-6 shadow-2xl">
            <div>
              <div className="flex items-center justify-between border-b border-slate-200/70 pb-4">
                <div className="flex items-center gap-3">
                  <img
                    src={APP_LOGO_FALLBACK}
                    alt={t.appName}
                    className="h-12 w-12 rounded-2xl border border-slate-200 bg-white object-contain p-1 shadow-sm"
                  />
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
                  className="rounded-full bg-white p-2 text-slate-600 shadow-xs"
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
                  className="flex w-full items-center gap-3 rounded-2xl px-3.5 py-2.5 text-left text-sm font-bold text-slate-800 hover:bg-white"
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
                  className="flex w-full items-center gap-3 rounded-2xl px-3.5 py-2.5 text-left text-sm font-bold text-slate-800 hover:bg-white"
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
                  className="flex w-full items-center gap-3 rounded-2xl px-3.5 py-2.5 text-left text-sm font-bold text-slate-800 hover:bg-white"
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
                  className="flex w-full items-center gap-3 rounded-2xl px-3.5 py-2.5 text-left text-sm font-bold text-slate-800 hover:bg-white"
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
                  className="flex w-full items-center gap-3 rounded-2xl px-3.5 py-2.5 text-left text-sm font-bold text-slate-800 hover:bg-white"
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
                  className="flex w-full items-center gap-3 rounded-2xl px-3.5 py-2.5 text-left text-sm font-bold text-slate-800 hover:bg-white"
                >
                  <BookmarkCheck className="h-4 w-4" style={{ color: fair.theme_secondary }} />
                  {t.navJourney}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDrawerOpen(false);
                    onOpenContactCards();
                  }}
                  className="flex w-full items-center gap-3 rounded-2xl px-3.5 py-2.5 text-left text-sm font-bold text-slate-800 hover:bg-white"
                >
                  <IdCard className="h-4 w-4" style={{ color: fair.theme_secondary }} />
                  {t.contactCardsMenu}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDrawerOpen(false);
                    onOpenPlans();
                  }}
                  className="flex w-full items-center gap-3 rounded-2xl px-3.5 py-2.5 text-left text-sm font-bold text-slate-800 hover:bg-white"
                >
                  <Crown className="h-4 w-4 text-amber-500" />
                  {t.plansCardTitle}
                </button>
                {(
                  [
                    { mode: 'stand', label: t.registerStandTitle },
                    { mode: 'aliado', label: t.registerAliadoTitle },
                    { mode: 'evento', label: t.registerEventTitle },
                  ] as const
                ).map((reg) => {
                  const disabled = fair.permite_autoregistro === false;
                  return (
                    <button
                      key={reg.mode}
                      type="button"
                      disabled={disabled}
                      onClick={() => {
                        setDrawerOpen(false);
                        onOpenSelfRegister(reg.mode);
                      }}
                      className="flex w-full items-center gap-3 rounded-2xl bg-emerald-50 px-3.5 py-2 text-left text-xs font-bold text-emerald-800 hover:bg-emerald-100 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400"
                    >
                      {disabled ? (
                        <Lock className="h-3.5 w-3.5 shrink-0" />
                      ) : (
                        <PlusCircle className="h-3.5 w-3.5 shrink-0 text-emerald-700" />
                      )}
                      {reg.label}
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => {
                    setDrawerOpen(false);
                    onOpenAdmin();
                  }}
                  className="flex w-full items-center gap-3 rounded-2xl bg-emerald-500 px-3.5 py-2.5 text-left text-sm font-bold text-white shadow-sm transition hover:bg-emerald-600"
                >
                  <ShieldCheck className="h-4 w-4 text-[#EDBBA4]" />
                  {t.standAdminAccess}
                </button>
              </nav>

              <div className="mt-6 space-y-2 border-t border-slate-200/70 pt-4">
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
                  className="flex items-center justify-between rounded-2xl bg-white px-3.5 py-2.5 text-xs font-bold text-slate-800 shadow-2xs"
                >
                  <span>{t.tourismLink}</span>
                  <span>↗</span>
                </a>
                {(fair.emergencias_medicas || fair.emergency_url) && (
                  <a
                    href={fair.emergencias_medicas || fair.emergency_url}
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

            <div className="border-t border-slate-200/70 pt-4 text-center text-[10px] font-semibold text-slate-400">
              <p className="font-bold text-slate-500">{t.footerDesign}</p>
              <p className="mt-0.5">{t.footerRights}</p>
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
