import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Building2,
  Calendar,
  ChevronRight,
  Crown,
  Luggage,
  MapPin,
  MessageCircle,
  Newspaper,
  QrCode,
  Search,
  Sparkles,
  Star,
  Ticket,
} from 'lucide-react';
import { AdminPortal } from './components/AdminPortal';
import { BottomNav } from './components/BottomNav';
import { FairsModal } from './components/FairsModal';
import { HeaderAndDrawer } from './components/HeaderAndDrawer';
import { PlansModal } from './components/PlansModal';
import { StandDetailModal } from './components/StandDetailModal';
import { TRANSLATIONS, pickI18n } from './i18n/translations';
import {
  flushSyncQueue,
  getCachedCatalog,
  getLocalJourney,
  getVisitorProfile,
  queueStandScan,
  refreshCatalogFromSupabase,
  setSelectedFairId,
  setVisitorPreferredLang,
} from './lib/offlineDb';
import type {
  Fair,
  FairCatalog,
  Language,
  RaffleTicket,
  Stand,
  StandLead,
  VisitorNote,
} from './types';

export function App() {
  const [catalog, setCatalog] = useState<FairCatalog>(() => getCachedCatalog());
  const [lang, setLang] = useState<Language>(() => getVisitorProfile().preferred_lang || 'es');
  const [isOnline, setIsOnline] = useState<boolean>(navigator.onLine);
  const [activeTab, setActiveTab] = useState<'home' | 'expo' | 'agenda' | 'journey'>('home');
  const [isAdminRoute, setIsAdminRoute] = useState<boolean>(() =>
    window.location.pathname.startsWith('/admin')
  );

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [fairsOpen, setFairsOpen] = useState(false);
  const [plansOpen, setPlansOpen] = useState(false);
  const [howItWorksOpen, setHowItWorksOpen] = useState(false);
  const [selectedStand, setSelectedStand] = useState<Stand | null>(null);

  const [selectedExpoId, setSelectedExpoId] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedVenueId, setSelectedVenueId] = useState<string>('all');
  const [eventCategory, setEventCategory] = useState<'all' | 'artistico' | 'deportivo' | 'cultural'>('all');
  const [manualStandCode, setManualStandCode] = useState('');

  const [journey, setJourney] = useState<{
    leads: StandLead[];
    tickets: RaffleTicket[];
    notes: VisitorNote[];
    pendingCount: number;
  }>({ leads: [], tickets: [], notes: [], pendingCount: 0 });

  const t = TRANSLATIONS[lang];
  const fair = catalog.fair;

  const reloadJourney = useCallback(async () => {
    const data = await getLocalJourney();
    setJourney(data);
  }, []);

  const handleOpenStand = useCallback(
    (stand: Stand) => {
      setSelectedStand(stand);
      if (stand.expo_id) {
        setSelectedExpoId(stand.expo_id);
      }
      void queueStandScan(fair.id, stand.id).then(reloadJourney);
    },
    [fair.id, reloadJourney]
  );

  const handleSelectFair = useCallback(async (chosen: Fair) => {
    setSelectedFairId(chosen.id);
    setSelectedExpoId('all');
    setSelectedVenueId('all');
    setCatalog(getCachedCatalog(chosen.id));
    const fresh = await refreshCatalogFromSupabase(chosen.id);
    setCatalog(fresh);
  }, []);

  // Apply dynamic metaverse CSS variables per selected Fair
  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--metaverse-primary', fair.theme_primary);
    root.style.setProperty('--metaverse-secondary', fair.theme_secondary);
    root.style.setProperty('--metaverse-base', fair.theme_base);
  }, [fair]);

  // Initial load: refresh from Supabase if online + handle ?stand= QR deep link
  useEffect(() => {
    void reloadJourney();
    void refreshCatalogFromSupabase().then((updated) => {
      setCatalog(updated);
      const params = new URLSearchParams(window.location.search);
      const standParam = params.get('stand');
      if (standParam) {
        const match = updated.stands.find(
          (s) => s.code.toLowerCase() === standParam.toLowerCase()
        );
        if (match) {
          handleOpenStand(match);
        }
      }
    });
  }, [handleOpenStand, reloadJourney]);

  // Listen to online/offline events & auto-flush sync queue
  useEffect(() => {
    const onOnline = () => {
      setIsOnline(true);
      void flushSyncQueue().then(() => reloadJourney());
    };
    const onOffline = () => setIsOnline(false);

    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, [reloadJourney]);

  const handleChangeLang = (newLang: Language) => {
    setLang(newLang);
    setVisitorPreferredLang(newLang);
  };

  const handleSyncNow = async () => {
    await flushSyncQueue();
    await reloadJourney();
  };

  const handleManualScan = () => {
    const code = manualStandCode.trim() || 'STAND_104';
    const match = catalog.stands.find(
      (s) =>
        s.code.toLowerCase() === code.toLowerCase() ||
        s.stand_number.toLowerCase() === code.toLowerCase()
    );
    if (match) {
      handleOpenStand(match);
      setManualStandCode('');
    }
  };

  const activeExpo = useMemo(
    () => catalog.expos.find((ex) => ex.id === selectedExpoId) || null,
    [catalog.expos, selectedExpoId]
  );

  const visibleVenues = useMemo(() => {
    if (selectedExpoId === 'all') return catalog.venues;
    return catalog.venues.filter((v) => !v.expo_id || v.expo_id === selectedExpoId);
  }, [catalog.venues, selectedExpoId]);

  const filteredStands = useMemo(() => {
    return catalog.stands.filter((s) => {
      const matchesExpo = selectedExpoId === 'all' || s.expo_id === selectedExpoId;
      const matchesVenue = selectedVenueId === 'all' || s.venue_id === selectedVenueId;
      const q = searchQuery.toLowerCase();
      const matchesQuery =
        !q ||
        s.name.toLowerCase().includes(q) ||
        s.category.toLowerCase().includes(q) ||
        s.stand_number.toLowerCase().includes(q) ||
        s.summary.toLowerCase().includes(q);
      return matchesExpo && matchesVenue && matchesQuery;
    });
  }, [catalog.stands, selectedExpoId, selectedVenueId, searchQuery]);

  const featuredStands = useMemo(() => {
    return catalog.stands.filter(
      (s) => s.is_featured && (selectedExpoId === 'all' || s.expo_id === selectedExpoId)
    );
  }, [catalog.stands, selectedExpoId]);

  const filteredEvents = useMemo(() => {
    return catalog.events.filter(
      (ev) =>
        (eventCategory === 'all' || ev.category === eventCategory) &&
        (selectedExpoId === 'all' || !ev.expo_id || ev.expo_id === selectedExpoId)
    );
  }, [catalog.events, eventCategory, selectedExpoId]);

  const sortedNews = useMemo(() => {
    return [...catalog.news].sort((a, b) => b.published_at.localeCompare(a.published_at));
  }, [catalog.news]);

  const visitorProfile = getVisitorProfile();
  const backupWhatsappUrl = `https://wa.me/?text=${encodeURIComponent(
    `Mi recorrido en ${fair.name} (¡Di Feria!):\nTickets: ${journey.tickets.length} | Contactos: ${journey.leads.length}\nRecuperar enlace: ${window.location.origin}/?rec=${visitorProfile.visitor_uuid}`
  )}`;

  if (isAdminRoute) {
    return (
      <AdminPortal
        catalog={catalog}
        lang={lang}
        onBack={() => {
          window.history.pushState({}, '', '/');
          setIsAdminRoute(false);
        }}
        onCatalogUpdated={(updated) => setCatalog(updated)}
      />
    );
  }

  return (
    <div className="min-h-screen bg-white pb-28">
      <HeaderAndDrawer
        fair={fair}
        lang={lang}
        onChangeLang={handleChangeLang}
        isOnline={isOnline}
        pendingCount={journey.pendingCount}
        onSyncNow={() => void handleSyncNow()}
        drawerOpen={drawerOpen}
        setDrawerOpen={setDrawerOpen}
        onNavigate={(tab) => setActiveTab(tab)}
        onOpenFairs={() => setFairsOpen(true)}
        onOpenAdmin={() => {
          window.history.pushState({}, '', '/admin');
          setIsAdminRoute(true);
        }}
        onOpenPlans={() => setPlansOpen(true)}
        onOpenScan={() => {
          setActiveTab('home');
          const first = filteredStands[0] || catalog.stands[0];
          if (first) handleOpenStand(first);
        }}
      />

      <main className="mx-auto max-w-md px-4 pt-4">
        {activeTab === 'home' && (
          <div className="space-y-6">
            {/* Hero Card (100% focused on Fair & Expos) */}
            <section
              className="relative overflow-hidden rounded-[2.8rem] p-6 text-white shadow-2xl"
              style={{
                background: `linear-gradient(145deg, ${fair.theme_secondary} 0%, #1a2b4b 100%)`,
              }}
            >
              <div className="flex items-center justify-between">
                <span className="rounded-full bg-white/20 px-3 py-1 text-[10px] font-black uppercase tracking-widest backdrop-blur-md">
                  {fair.location_state} · {fair.active_year}
                </span>
                <button
                  type="button"
                  onClick={() => setHowItWorksOpen(true)}
                  className="rounded-full border border-white/30 bg-white/20 px-3 py-1 text-[10px] font-black uppercase tracking-wider backdrop-blur-md active:scale-95"
                >
                  {t.howItWorks}
                </button>
              </div>

              <h1 className="font-display mt-5 text-4xl font-black italic uppercase leading-[0.95] tracking-tight">
                {pickI18n(fair.name, fair.name_i18n, lang)}
              </h1>
              <p className="mt-3 text-xs leading-relaxed text-white/85">
                {pickI18n(fair.summary, fair.summary_i18n, lang)}
              </p>

              <div className="mt-5 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setActiveTab('expo')}
                  className="rounded-2xl bg-white px-4 py-2.5 text-xs font-black uppercase tracking-wider text-slate-900 shadow-lg active:scale-95"
                >
                  {t.navExpo} ({filteredStands.length})
                </button>
                <button
                  type="button"
                  onClick={() => setFairsOpen(true)}
                  className="rounded-2xl border border-white/30 bg-white/15 px-4 py-2.5 text-xs font-bold text-white backdrop-blur-md active:scale-95"
                >
                  {t.navFairs} ({catalog.fairs.length})
                </button>
              </div>
            </section>

            {/* Independent Expos Selector (fairs_expos) */}
            {catalog.expos.length > 0 && (
              <section>
                <p className="px-1 text-[10px] font-black uppercase tracking-[0.25em] text-slate-400">
                  {t.exposTitle}
                </p>
                <div className="no-scrollbar mt-2 flex gap-2 overflow-x-auto pb-1">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedExpoId('all');
                      setSelectedVenueId('all');
                    }}
                    className={`shrink-0 rounded-full px-3.5 py-2 text-xs font-bold transition ${
                      selectedExpoId === 'all'
                        ? 'bg-slate-900 text-white shadow-sm'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {t.allExpos}
                  </button>
                  {catalog.expos.map((expo) => (
                    <button
                      key={expo.id}
                      type="button"
                      onClick={() => {
                        setSelectedExpoId(expo.id);
                        setSelectedVenueId('all');
                      }}
                      className={`shrink-0 rounded-full px-3.5 py-2 text-xs font-bold transition ${
                        selectedExpoId === expo.id
                          ? 'text-white shadow-sm'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                      style={
                        selectedExpoId === expo.id
                          ? { backgroundColor: fair.theme_secondary }
                          : undefined
                      }
                    >
                      {pickI18n(expo.name, expo.name_i18n, lang)}
                    </button>
                  ))}
                </div>

                {activeExpo && (
                  <div className="mt-2.5 rounded-2xl border border-slate-100 bg-slate-50 p-3.5">
                    <div className="flex items-center justify-between text-[10px] font-bold uppercase text-slate-400">
                      <span>
                        {t.organizerLabel}: {activeExpo.organizer_name}
                      </span>
                      <span>
                        {activeExpo.start_date} → {activeExpo.end_date}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-600">
                      {pickI18n(activeExpo.summary, activeExpo.summary_i18n, lang)}
                    </p>
                  </div>
                )}
              </section>
            )}

            {/* Fair News (Most Recent First) */}
            {sortedNews.length > 0 && (
              <section>
                <div className="flex items-end justify-between px-1">
                  <div>
                    <p className="text-[10px] font-black uppercase tracking-[0.25em] text-slate-400">
                      {t.newsSubtitle}
                    </p>
                    <h2 className="font-display flex items-center gap-1.5 text-2xl font-black italic uppercase text-[#1a2b4b]">
                      <Newspaper className="h-5 w-5" style={{ color: fair.theme_secondary }} />
                      {t.newsTitle}
                    </h2>
                  </div>
                </div>
                <div className="mt-3 space-y-2.5">
                  {sortedNews.map((item) => (
                    <article
                      key={item.id}
                      className="rounded-[1.8rem] border border-slate-100 bg-slate-50 p-4"
                    >
                      <div className="flex items-center justify-between text-[10px] font-bold uppercase text-slate-400">
                        <span
                          className="rounded-full px-2 py-0.5 text-white"
                          style={{ backgroundColor: fair.theme_secondary }}
                        >
                          {item.news_type}
                        </span>
                        <span>
                          {new Date(item.published_at).toLocaleDateString()} · {item.source}
                        </span>
                      </div>
                      <h3 className="mt-2 text-sm font-extrabold leading-snug text-slate-900">
                        {item.title}
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-slate-600">{item.summary}</p>
                    </article>
                  ))}
                </div>
              </section>
            )}

            {/* Horizontal Carousel: Featured Exhibitors */}
            {featuredStands.length > 0 && (
              <section>
                <div className="flex items-end justify-between px-1">
                  <div>
                    <p className="text-[10px] font-black uppercase tracking-[0.25em] text-slate-400">
                      {t.featuredStands}
                    </p>
                    <h2 className="font-display text-2xl font-black italic uppercase text-[#1a2b4b]">
                      {t.recommendedToday}
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('expo')}
                    className="flex items-center gap-0.5 text-xs font-bold text-slate-500"
                  >
                    Ver todos <ChevronRight className="h-4 w-4" />
                  </button>
                </div>

                <div className="no-scrollbar mt-3 flex gap-3.5 overflow-x-auto pb-2">
                  {featuredStands.map((stand) => (
                    <button
                      key={stand.id}
                      type="button"
                      onClick={() => handleOpenStand(stand)}
                      className="relative flex h-56 w-44 shrink-0 flex-col justify-between overflow-hidden rounded-[2rem] bg-slate-900 p-4 text-left text-white shadow-xl transition hover:scale-[1.02] active:scale-95"
                    >
                      <div
                        className="absolute inset-0 opacity-35"
                        style={{
                          background: `radial-gradient(circle at top right, ${fair.theme_primary}, transparent 70%)`,
                        }}
                      />
                      <div className="relative z-10 flex items-center justify-between">
                        <span
                          className="rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase text-slate-900"
                          style={{ backgroundColor: fair.theme_primary }}
                        >
                          {stand.stand_number}
                        </span>
                        <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                      </div>
                      <div className="relative z-10">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-white/70">
                          {stand.category}
                        </p>
                        <p className="font-display mt-1 text-xl font-black italic uppercase leading-tight">
                          {stand.name}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              </section>
            )}

            {/* Dark Card: Scan Stand QR */}
            <section className="relative overflow-hidden rounded-[2rem] bg-slate-800 p-6 text-white shadow-xl">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/20 bg-white/10">
                  <QrCode className="h-6 w-6 text-[#EDBBA4]" />
                </div>
                <div>
                  <h3 className="font-display text-2xl font-black italic uppercase leading-none">
                    {t.scanTitle}
                  </h3>
                  <p className="mt-1 text-[11px] text-slate-300">{t.scanSubtitle}</p>
                </div>
              </div>

              <div className="mt-4 flex gap-2">
                <input
                  type="text"
                  value={manualStandCode}
                  onChange={(e) => setManualStandCode(e.target.value)}
                  placeholder={t.scanInputPlaceholder}
                  className="flex-1 rounded-2xl border border-white/20 bg-slate-900/70 px-3.5 py-2.5 text-xs text-white placeholder:text-slate-400 outline-none"
                />
                <button
                  type="button"
                  onClick={handleManualScan}
                  className="rounded-2xl bg-[#EDBBA4] px-4 py-2.5 text-xs font-black uppercase text-slate-900 active:scale-95"
                >
                  {t.scanGo}
                </button>
              </div>
            </section>

            {/* Plans Card */}
            <section
              className="rounded-[2rem] p-6 shadow-lg"
              style={{ backgroundColor: `${fair.theme_primary}55` }}
            >
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-1.5">
                    <Crown className="h-4 w-4 text-[#B91F1C]" />
                    <span className="text-[10px] font-black uppercase tracking-widest text-slate-700">
                      EXPOSITORES B2B / B2C
                    </span>
                  </div>
                  <h3 className="font-display mt-1 text-2xl font-black italic uppercase text-slate-900">
                    {t.plansCardTitle}
                  </h3>
                  <p className="mt-0.5 text-xs font-medium text-slate-700">{t.plansCardSubtitle}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setPlansOpen(true)}
                  className="shrink-0 rounded-2xl px-4 py-3 text-xs font-black uppercase tracking-wider text-white shadow-md active:scale-95"
                  style={{ backgroundColor: fair.theme_secondary }}
                >
                  {t.viewPlans}
                </button>
              </div>
            </section>

            {/* Small Occasional Banner for Travelfest +58 */}
            <a
              href={fair.travelfest_url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 transition hover:bg-slate-100 active:scale-[0.99]"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-slate-800 shadow-sm">
                  <Luggage className="h-4 w-4" style={{ color: fair.theme_secondary }} />
                </div>
                <div>
                  <p className="text-xs font-extrabold text-slate-900">{t.travelfestBannerTitle}</p>
                  <p className="text-[11px] text-slate-500">{t.travelfestBannerSubtitle}</p>
                </div>
              </div>
              <span className="text-xs font-black text-slate-400">↗</span>
            </a>
          </div>
        )}

        {activeTab === 'expo' && (
          <div className="space-y-4">
            <h2 className="font-display text-3xl font-black italic uppercase text-[#1a2b4b]">
              {t.navExpo} & {t.venuesTitle}
            </h2>

            {/* Expo Filter */}
            {catalog.expos.length > 0 && (
              <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedExpoId('all');
                    setSelectedVenueId('all');
                  }}
                  className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold ${
                    selectedExpoId === 'all' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {t.allExpos}
                </button>
                {catalog.expos.map((ex) => (
                  <button
                    key={ex.id}
                    type="button"
                    onClick={() => {
                      setSelectedExpoId(ex.id);
                      setSelectedVenueId('all');
                    }}
                    className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold ${
                      selectedExpoId === ex.id ? 'text-white' : 'bg-slate-100 text-slate-600'
                    }`}
                    style={selectedExpoId === ex.id ? { backgroundColor: fair.theme_secondary } : undefined}
                  >
                    {pickI18n(ex.name, ex.name_i18n, lang)}
                  </button>
                ))}
              </div>
            )}

            <div className="relative">
              <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t.searchPlaceholder}
                className="w-full rounded-2xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-xs font-medium outline-none focus:border-slate-900"
              />
            </div>

            <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
              <button
                type="button"
                onClick={() => setSelectedVenueId('all')}
                className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold ${
                  selectedVenueId === 'all'
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600'
                }`}
              >
                {t.allVenues}
              </button>
              {visibleVenues.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => setSelectedVenueId(v.id)}
                  className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold ${
                    selectedVenueId === v.id
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {pickI18n(v.name, v.name_i18n, lang)}
                </button>
              ))}
            </div>

            <div className="space-y-3">
              {filteredStands.map((stand) => (
                <button
                  key={stand.id}
                  type="button"
                  onClick={() => handleOpenStand(stand)}
                  className="flex w-full items-center justify-between rounded-[2rem] border border-slate-100 bg-white p-4 text-left shadow-sm transition hover:shadow-md active:scale-[0.99]"
                >
                  <div className="pr-3">
                    <div className="flex items-center gap-2">
                      <span
                        className="rounded-full px-2 py-0.5 text-[10px] font-black uppercase text-white"
                        style={{ backgroundColor: fair.theme_secondary }}
                      >
                        {stand.stand_number}
                      </span>
                      <span className="text-[10px] font-bold uppercase text-slate-400">
                        {stand.category}
                      </span>
                    </div>
                    <p className="font-display mt-1 text-xl font-black italic uppercase text-slate-900">
                      {stand.name}
                    </p>
                    <p className="mt-0.5 line-clamp-2 text-xs text-slate-500">
                      {pickI18n(stand.summary, stand.summary_i18n, lang)}
                    </p>
                  </div>
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-slate-100 text-slate-700">
                    <Building2 className="h-5 w-5" />
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'agenda' && (
          <div className="space-y-4">
            <h2 className="font-display text-3xl font-black italic uppercase text-[#1a2b4b]">
              {t.agendaTitle}
            </h2>

            <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
              {(
                [
                  { id: 'all', label: t.catAll },
                  { id: 'artistico', label: t.catArtistico },
                  { id: 'deportivo', label: t.catDeportivo },
                  { id: 'cultural', label: t.catCultural },
                ] as const
              ).map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setEventCategory(cat.id)}
                  className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold ${
                    eventCategory === cat.id
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            <div className="space-y-3">
              {filteredEvents.map((ev) => (
                <div
                  key={ev.id}
                  className="rounded-[2rem] border border-slate-100 bg-white p-5 shadow-sm"
                >
                  <div className="flex items-center justify-between">
                    <span
                      className="rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase text-white"
                      style={{ backgroundColor: fair.theme_secondary }}
                    >
                      {ev.event_type}
                    </span>
                    <span className="flex items-center gap-1 text-[11px] font-semibold text-slate-400">
                      <Calendar className="h-3.5 w-3.5" />
                      {new Date(ev.starts_at).toLocaleDateString()}
                    </span>
                  </div>
                  <h3 className="font-display mt-2 text-2xl font-black italic uppercase text-slate-900">
                    {pickI18n(ev.name, ev.name_i18n, lang)}
                  </h3>
                  <p className="mt-1 text-xs text-slate-600">
                    {pickI18n(ev.summary, ev.summary_i18n, lang)}
                  </p>
                  <p className="mt-2 flex items-center gap-1 text-[11px] font-bold text-slate-500">
                    <MapPin className="h-3.5 w-3.5 text-[#B91F1C]" />
                    {ev.location_detail}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'journey' && (
          <div className="space-y-5">
            <div>
              <h2 className="font-display text-3xl font-black italic uppercase text-[#1a2b4b]">
                {t.journeyTitle}
              </h2>
              <p className="text-xs text-slate-500">{t.journeySubtitle}</p>
            </div>

            <a
              href={backupWhatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-4 py-3.5 text-xs font-black uppercase tracking-wider text-white shadow-lg active:scale-95"
            >
              <MessageCircle className="h-4 w-4" />
              {t.backupWhatsapp}
            </a>

            {journey.leads.length === 0 &&
            journey.tickets.length === 0 &&
            journey.notes.length === 0 ? (
              <div className="rounded-[2rem] border border-dashed border-slate-200 p-8 text-center text-xs font-medium text-slate-500">
                {t.emptyJourney}
              </div>
            ) : (
              <>
                {journey.tickets.length > 0 && (
                  <section className="space-y-2">
                    <h3 className="text-xs font-black uppercase tracking-wider text-slate-400">
                      {t.myTickets} ({journey.tickets.length})
                    </h3>
                    {journey.tickets.map((tk) => (
                      <div
                        key={tk.client_event_id}
                        className="flex items-center justify-between rounded-2xl bg-[#EDBBA4]/30 p-3.5"
                      >
                        <div>
                          <p className="text-xs font-extrabold text-slate-900">{tk.raffle_title}</p>
                          <p className="text-[11px] font-bold text-[#B91F1C]">
                            Ticket #{tk.ticket_code}
                          </p>
                        </div>
                        <Ticket className="h-5 w-5 text-[#B91F1C]" />
                      </div>
                    ))}
                  </section>
                )}

                {journey.leads.length > 0 && (
                  <section className="space-y-2">
                    <h3 className="text-xs font-black uppercase tracking-wider text-slate-400">
                      {t.savedContacts} ({journey.leads.length})
                    </h3>
                    {journey.leads.map((ld) => (
                      <div
                        key={ld.client_event_id}
                        className="rounded-2xl border border-slate-100 bg-slate-50 p-3.5"
                      >
                        <p className="text-xs font-extrabold text-slate-900">{ld.stand_name}</p>
                        <p className="text-[11px] text-slate-500">
                          {ld.visitor_name} · {ld.lead_type.toUpperCase()}
                        </p>
                      </div>
                    ))}
                  </section>
                )}

                {journey.notes.length > 0 && (
                  <section className="space-y-2">
                    <h3 className="text-xs font-black uppercase tracking-wider text-slate-400">
                      {t.myNotes} ({journey.notes.length})
                    </h3>
                    {journey.notes.map((nt) => (
                      <div
                        key={nt.client_event_id}
                        className="rounded-2xl border border-slate-100 bg-white p-3.5 shadow-sm"
                      >
                        <p className="text-xs font-extrabold text-slate-900">{nt.stand_name}</p>
                        <p className="mt-1 text-xs text-slate-600">{nt.note_text}</p>
                        {nt.photo_data_url && (
                          <img
                            src={nt.photo_data_url}
                            alt="Note"
                            className="mt-2 h-32 w-full rounded-xl object-cover"
                          />
                        )}
                      </div>
                    ))}
                  </section>
                )}
              </>
            )}
          </div>
        )}

        {/* Footer (Di Guiski style) */}
        <footer className="mt-10 pb-4 text-center opacity-60">
          <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500">
            {t.footerRights}
          </p>
          <p className="mt-1 text-[10px] font-semibold text-slate-400">VE · USA · ES</p>
        </footer>
      </main>

      <BottomNav
        activeTab={activeTab}
        onChangeTab={setActiveTab}
        onOpenFairs={() => setFairsOpen(true)}
        lang={lang}
        accentColor={fair.theme_secondary}
      />

      <FairsModal
        open={fairsOpen}
        onClose={() => setFairsOpen(false)}
        fairs={catalog.fairs}
        activeFairId={fair.id}
        onSelectFair={(chosen) => void handleSelectFair(chosen)}
        lang={lang}
      />

      <StandDetailModal
        stand={selectedStand}
        raffles={catalog.raffles}
        lang={lang}
        accentColor={fair.theme_secondary}
        onClose={() => setSelectedStand(null)}
        onDataChanged={() => void reloadJourney()}
      />

      <PlansModal
        open={plansOpen}
        onClose={() => setPlansOpen(false)}
        plans={catalog.plans}
        lang={lang}
        accentColor={fair.theme_secondary}
      />

      {howItWorksOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-[2.5rem] bg-white p-6 text-center shadow-2xl">
            <Sparkles className="mx-auto h-10 w-10 text-[#B91F1C]" />
            <h3 className="font-display mt-3 text-2xl font-black italic uppercase text-slate-900">
              {t.howItWorks}
            </h3>
            <ol className="mt-4 space-y-2.5 text-left text-xs font-medium text-slate-600">
              <li>1. Escanea el QR de la feria o de cualquier stand en el pabellón.</li>
              <li>2. Explora catálogos, deja tu contacto en 1 toque y participa en rifas incluso sin señal.</li>
              <li>3. Respalda tu recorrido por WhatsApp y activa Di Guiski (AR) en los stands Gold.</li>
            </ol>
            <button
              type="button"
              onClick={() => setHowItWorksOpen(false)}
              className="mt-5 w-full rounded-2xl py-3 text-xs font-black uppercase tracking-wider text-white"
              style={{ backgroundColor: fair.theme_secondary }}
            >
              {t.close}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
