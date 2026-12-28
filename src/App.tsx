import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BookmarkCheck,
  Building2,
  Calendar,
  ChevronRight,
  Globe,
  Handshake,
  IdCard,
  Instagram,
  Lock,
  MapPin,
  MessageCircle,
  Music,
  Newspaper,
  PlusCircle,
  Search,
  Sparkles,
  Star,
  Store,
  Ticket,
  Trash2,
  Trophy,
} from 'lucide-react';
import { AdminPortal } from './components/AdminPortal';
import { AliadoDetailModal } from './components/AliadoDetailModal';
import { AliadosView } from './components/AliadosView';
import { BottomNav, type AppTab } from './components/BottomNav';
import { ContactCardsModal } from './components/ContactCardsModal';
import { EventDetailModal } from './components/EventDetailModal';
import { EventsView } from './components/EventsView';
import { FairsModal } from './components/FairsModal';
import { HeaderAndDrawer } from './components/HeaderAndDrawer';
import { NewsModal } from './components/NewsModal';
import { PlansModal } from './components/PlansModal';
import { SelfRegisterModal, type SelfRegisterMode } from './components/SelfRegisterModal';
import { StandDetailModal } from './components/StandDetailModal';
import { TRANSLATIONS, pickI18n } from './i18n/translations';
import {
  clearExpoNotesAndFavorites,
  downloadExpoOfflineJson,
  flushSyncQueue,
  getCachedCatalog,
  getLocalJourney,
  getOrCreateVisitorUuid,
  getVisitorProfile,
  queueStandScan,
  refreshCatalogFromSupabase,
  setSelectedFairId,
  setVisitorPreferredLang,
  toggleFavoriteStand,
} from './lib/offlineDb';
import { isSupabaseConfigured, supabase } from './lib/supabase';
import {
  normalizeInstagramUrl,
  normalizeMapsUrl,
  normalizeWebUrl,
  normalizeWhatsAppUrl,
} from './lib/socialLinks';
import {
  APP_LOGO_FALLBACK,
  type Fair,
  type FairAliado,
  type FairCatalog,
  type FairEvent,
  type FairNews,
  type FavoriteStand,
  type Language,
  type RaffleTicket,
  type Stand,
  type StandLead,
  type VisitorNote,
} from './types';

export function App() {
  const [catalog, setCatalog] = useState<FairCatalog>(() => getCachedCatalog());
  const [lang, setLang] = useState<Language>(() => getVisitorProfile().preferred_lang || 'es');
  const [isOnline, setIsOnline] = useState<boolean>(navigator.onLine);
  const [activeTab, setActiveTab] = useState<AppTab>('home');
  const [isAdminRoute, setIsAdminRoute] = useState<boolean>(() =>
    window.location.pathname.startsWith('/admin')
  );

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [fairsOpen, setFairsOpen] = useState(false);
  const [plansOpen, setPlansOpen] = useState(false);
  const [cardsOpen, setCardsOpen] = useState(false);
  const [clearExpoId, setClearExpoId] = useState<string>('all');
  const [clearedMsg, setClearedMsg] = useState(false);
  const [registerModal, setRegisterModal] = useState<{
    open: boolean;
    mode: SelfRegisterMode;
    editingEvent?: FairEvent | null;
    defaultEventCategory?: 'artistico' | 'deportivo' | 'cultural';
  }>({
    open: false,
    mode: 'stand',
  });
  const [selectedStand, setSelectedStand] = useState<Stand | null>(null);
  const [selectedAliado, setSelectedAliado] = useState<FairAliado | null>(null);
  const [selectedEvent, setSelectedEvent] = useState<FairEvent | null>(null);
  const [selectedNews, setSelectedNews] = useState<FairNews | null>(null);

  const [selectedExpoId, setSelectedExpoId] = useState<string>('');
  const [newsTypeFilter, setNewsTypeFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedVenueId, setSelectedVenueId] = useState<string>('all');
  const [requestedEventSubcategory, setRequestedEventSubcategory] = useState<{
    value: string;
    seq: number;
  } | null>(null);

  const [journey, setJourney] = useState<{
    leads: StandLead[];
    tickets: RaffleTicket[];
    notes: VisitorNote[];
    favorites: FavoriteStand[];
    pendingCount: number;
  }>({ leads: [], tickets: [], notes: [], favorites: [], pendingCount: 0 });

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
    setSelectedExpoId('');
    setSelectedVenueId('all');
    setNewsTypeFilter('all');
    setCatalog(getCachedCatalog(chosen.id));
    const fresh = await refreshCatalogFromSupabase(chosen.id);
    setCatalog(fresh);
  }, []);

  const handleActivateAndDownloadExpo = useCallback(
    async (expoId: string) => {
      setSelectedExpoId(expoId);
      setSelectedVenueId('all');
      await downloadExpoOfflineJson(fair.id, expoId, catalog);
    },
    [fair.id, catalog]
  );

  // Apply dynamic metaverse CSS variables (always ivory base #FAF8F5)
  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--metaverse-primary', fair.theme_primary);
    root.style.setProperty('--metaverse-secondary', fair.theme_secondary);
    root.style.setProperty('--metaverse-base', '#FAF8F5');
  }, [fair]);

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

  const visibleVenues = useMemo(() => {
    if (!selectedExpoId) return [];
    return catalog.venues.filter((v) => !v.expo_id || v.expo_id === selectedExpoId);
  }, [catalog.venues, selectedExpoId]);

  const filteredStands = useMemo(() => {
    if (!selectedExpoId) return [];
    return catalog.stands
      .filter((s) => {
        const matchesExpo = s.expo_id === selectedExpoId;
        const matchesVenue = selectedVenueId === 'all' || s.venue_id === selectedVenueId;
        const q = searchQuery.toLowerCase();
        const matchesQuery =
          !q ||
          s.name.toLowerCase().includes(q) ||
          s.category.toLowerCase().includes(q) ||
          s.stand_number.toLowerCase().includes(q) ||
          s.summary.toLowerCase().includes(q);
        return matchesExpo && matchesVenue && matchesQuery;
      })
      .sort((a, b) =>
        (a.stand_number || '').localeCompare(b.stand_number || '', undefined, {
          numeric: true,
          sensitivity: 'base',
        })
      );
  }, [catalog.stands, selectedExpoId, selectedVenueId, searchQuery]);

  const sortedNews = useMemo(() => {
    return [...catalog.news].sort((a, b) => b.published_at.localeCompare(a.published_at));
  }, [catalog.news]);

  const newsTypes = useMemo(() => {
    return Array.from(new Set(sortedNews.map((n) => n.news_type).filter(Boolean)));
  }, [sortedNews]);

  const filteredNews = useMemo(() => {
    if (newsTypeFilter === 'all') return sortedNews;
    return sortedNews.filter((n) => n.news_type.toLowerCase() === newsTypeFilter.toLowerCase());
  }, [sortedNews, newsTypeFilter]);

  const todaysOfficialEvents = useMemo(() => {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0).getTime();
    const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999).getTime();
    return catalog.events.filter((ev) => {
      if (!ev.es_oficial) return false;
      const startMs = new Date(ev.starts_at).getTime();
      const endMs = ev.ends_at ? new Date(ev.ends_at).getTime() : startMs;
      return startMs <= endOfToday && endMs >= startOfToday;
    });
  }, [catalog.events]);

  const todayDisplayLabel = useMemo(() => {
    const now = new Date();
    const locale = lang === 'en' ? 'en-US' : lang === 'fr' ? 'fr-FR' : 'es-VE';
    const weekday = now.toLocaleDateString(locale, { weekday: 'long' });
    const capitalized = weekday.charAt(0).toUpperCase() + weekday.slice(1);
    const dd = String(now.getDate()).padStart(2, '0');
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const yyyy = now.getFullYear();
    return `${capitalized} ${dd}/${mm}/${yyyy}`;
  }, [lang]);

  const activeExpo = useMemo(
    () => catalog.expos.find((ex) => ex.id === selectedExpoId) || null,
    [catalog.expos, selectedExpoId]
  );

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
    <div className="min-h-screen bg-[#FAF8F5] pb-28">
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
        onOpenSelfRegister={(mode) => setRegisterModal({ open: true, mode })}
        onOpenContactCards={() => setCardsOpen(true)}
        onOpenScan={() => {
          setActiveTab('expo');
        }}
      />

      <main className="mx-auto max-w-md px-4 pt-4">
        {activeTab === 'home' && (
          <div className="space-y-6">
            {/* Hero Banner 3:4 = Fair Poster (poster_url) with Logo Fallback */}
            <section className="relative overflow-hidden rounded-[2.8rem] border border-slate-200/80 bg-white shadow-xl">
              <div className="relative aspect-[3/4] w-full bg-[#FAF8F5]">
                <img
                  src={fair.poster_url || APP_LOGO_FALLBACK}
                  alt={pickI18n(fair.name, fair.name_i18n, lang)}
                  onError={(e) => {
                    e.currentTarget.src = APP_LOGO_FALLBACK;
                  }}
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent" />
                <div className="absolute bottom-5 left-5 right-5 text-white">
                  <span className="rounded-full border border-white/30 bg-white/20 px-3 py-1 text-[10px] font-black uppercase tracking-widest backdrop-blur-md">
                    {fair.location_municipality}, {fair.location_state} · {fair.active_year}
                  </span>
                  <h1 className="font-display mt-2 text-3xl font-black italic uppercase leading-none">
                    {pickI18n(fair.name, fair.name_i18n, lang)}
                  </h1>
                </div>
              </div>
            </section>

            {/* 4 Big Selector Buttons (3:4 Poster Aspect + Custom Fair Backing + Glassmorphism) */}
            <section className="space-y-3">
              <div className="px-1">
                <p className="text-[10px] font-black uppercase tracking-[0.25em] text-slate-400">
                  {t.homeActionsPreTitle}
                </p>
                <h2 className="font-display text-2xl font-black italic uppercase leading-tight text-[#1a2b4b]">
                  {t.homeActionsTitle}
                </h2>
              </div>
              <div className="grid grid-cols-2 gap-3">
              {[
                {
                  label: t.catArtsBtn,
                  backing: fair.backing_espectaculos || '/CATEGORIAS/CAT ESPECTACULOS.png',
                  icon: Music,
                  onClick: () => setActiveTab('espectaculos'),
                },
                {
                  label: t.catSportsBtn,
                  backing: fair.backing_deportes || '/CATEGORIAS/CAT CICLISMO.png',
                  icon: Trophy,
                  onClick: () => setActiveTab('deportes'),
                },
                {
                  label: t.catAlliesBtn,
                  backing: fair.backing_aliados || '/CATEGORIAS/CAT RESTAURANTES.png',
                  icon: Handshake,
                  onClick: () => setActiveTab('aliados'),
                },
                {
                  label: t.catExposBtn,
                  backing: fair.backing_expoferias || '/CATEGORIAS/CAT PABELLONES.png',
                  icon: Store,
                  onClick: () => setActiveTab('expo'),
                },
              ].map((card) => {
                const Icon = card.icon;
                return (
                  <button
                    key={card.label}
                    type="button"
                    onClick={card.onClick}
                    className="group relative aspect-[3/4] overflow-hidden rounded-[2rem] border border-slate-200/80 bg-slate-900 p-4 text-left shadow-lg transition hover:scale-[1.01] active:scale-95"
                  >
                    <img
                      src={card.backing}
                      alt={card.label}
                      onError={(e) => {
                        e.currentTarget.src = APP_LOGO_FALLBACK;
                      }}
                      className="absolute inset-0 h-full w-full object-cover transition duration-300 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-black/10" />
                    <div className="relative z-10 flex h-full flex-col justify-between">
                      <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-white/35 bg-white/20 text-white shadow-lg backdrop-blur-md">
                        <Icon className="h-5 w-5 drop-shadow-xs" />
                      </div>
                      <div className="rounded-2xl border border-white/30 bg-white/20 px-3 py-2 backdrop-blur-md">
                        <span className="font-display block text-lg font-black italic uppercase leading-tight text-white drop-shadow-xs">
                          {card.label}
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
              </div>
            </section>

            {/* 2. AGENDA OFICIAL del día (es_oficial === true) */}
            <section className="rounded-[2rem] border border-slate-200/80 bg-white p-4 shadow-sm">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">
                    {t.officialAgendaTitle}
                  </p>
                  <h2 className="font-display text-xl font-black italic uppercase text-[#1a2b4b]">
                    {t.todayWord} {todayDisplayLabel}
                  </h2>
                </div>
                <Calendar className="h-5 w-5 shrink-0" style={{ color: fair.theme_secondary }} />
              </div>

              {todaysOfficialEvents.length === 0 ? (
                <p className="mt-3 rounded-2xl bg-[#FAF8F5] px-3.5 py-3 text-xs font-semibold text-slate-500">
                  {t.noOfficialEventsToday}
                </p>
              ) : (
                <div className="mt-3 space-y-2">
                  {todaysOfficialEvents.map((ev) => (
                    <button
                      key={ev.id}
                      type="button"
                      onClick={() => setSelectedEvent(ev)}
                      className="flex w-full items-center justify-between rounded-2xl bg-[#FAF8F5] p-3 text-left transition hover:bg-slate-100 active:scale-[0.99]"
                    >
                      <div className="min-w-0 pr-2">
                        <span
                          className="inline-block rounded-full px-2 py-0.5 text-[9px] font-black uppercase"
                          style={{
                            backgroundColor: fair.theme_secondary,
                            color: fair.theme_primary,
                          }}
                        >
                          {ev.event_type}
                        </span>
                        <p className="mt-1 truncate text-xs font-extrabold text-slate-900">
                          {pickI18n(ev.name, ev.name_i18n, lang)}
                        </p>
                        <p className="text-[11px] font-medium text-slate-500">
                          {new Date(ev.starts_at).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}{' '}
                          · {ev.location_detail}
                        </p>
                      </div>
                      <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
                    </button>
                  ))}
                </div>
              )}
            </section>

            {/* Di Guiski Trending Carousel (Double size, theme_secondary bg + theme_primary text) */}
            {catalog.diGuiskiTrending.length > 0 && (
              <section>
                <div className="flex items-center justify-between px-1">
                  <p className="text-[11px] font-black uppercase tracking-[0.25em] text-[#1a2b4b]">
                    {t.diGuiskiTrendingTag}
                  </p>
                  <a
                    href={fair.di_guiski_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-0.5 text-xs font-bold text-[#B91F1C]"
                  >
                    Di Guiski ↗
                  </a>
                </div>

                <div className="no-scrollbar mt-3 flex gap-4 overflow-x-auto pb-2">
                  {catalog.diGuiskiTrending.map((item) => (
                    <a
                      key={item.id}
                      href={item.di_guiski_url || fair.di_guiski_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="relative flex aspect-[3/4] w-64 shrink-0 flex-col justify-between overflow-hidden rounded-[2.2rem] border border-slate-200/80 bg-slate-900 p-4 text-white shadow-xl transition hover:scale-[1.02] active:scale-95"
                    >
                      <img
                        src={item.image_url || APP_LOGO_FALLBACK}
                        alt={item.title}
                        onError={(e) => {
                          e.currentTarget.src = APP_LOGO_FALLBACK;
                        }}
                        className="absolute inset-0 h-full w-full object-cover"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-black/10" />
                      <div className="relative z-10 flex items-center justify-between">
                        <span
                          className="rounded-full border border-white/25 px-2.5 py-0.5 text-[10px] font-black uppercase shadow-sm"
                          style={{
                            backgroundColor: fair.theme_secondary,
                            color: fair.theme_primary,
                          }}
                        >
                          {item.category}
                        </span>
                        <Sparkles className="h-4 w-4 text-yellow-300" />
                      </div>
                      <p className="font-display relative z-10 text-2xl font-black italic uppercase leading-tight drop-shadow-sm">
                        {pickI18n(item.title, item.title_i18n, lang)}
                      </p>
                    </a>
                  ))}
                </div>
              </section>
            )}

            {/* 3. Turismo 360° · TRAVELFEST +58 {estado} (4:3 banner_turismo -> turismo_link) */}
            <section>
              <div className="px-1">
                <p className="text-[10px] font-black uppercase tracking-[0.25em] text-slate-400">
                  {t.tourismPreTitle}
                </p>
                <h2 className="font-display text-2xl font-black italic uppercase text-[#1a2b4b]">
                  {t.tourismMainTitle} {fair.location_state}
                </h2>
              </div>
              <a
                href={fair.turismo_link || fair.travelfest_url}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2.5 block overflow-hidden rounded-[2rem] border border-slate-200/80 bg-white shadow-lg transition hover:scale-[1.01] active:scale-95"
              >
                <div className="relative aspect-[4/3] w-full bg-[#FAF8F5]">
                  <img
                    src={fair.banner_turismo || APP_LOGO_FALLBACK}
                    alt={`${t.tourismMainTitle} ${fair.location_state}`}
                    onError={(e) => {
                      e.currentTarget.src = APP_LOGO_FALLBACK;
                    }}
                    className="h-full w-full object-cover"
                  />
                </div>
              </a>
            </section>

            {/* Fair News with Topic Filter Pills + Detail Modal */}
            {sortedNews.length > 0 && (
              <section>
                <div className="px-1">
                  <p className="text-[10px] font-black uppercase tracking-[0.25em] text-slate-400">
                    {t.newsSubtitle}
                  </p>
                  <h2 className="font-display flex items-center gap-1.5 text-2xl font-black italic uppercase text-[#1a2b4b]">
                    <Newspaper className="h-5 w-5" style={{ color: fair.theme_secondary }} />
                    {t.newsTitle}
                  </h2>
                </div>

                {newsTypes.length > 1 && (
                  <div className="no-scrollbar mt-2.5 flex gap-2 overflow-x-auto pb-1">
                    <button
                      type="button"
                      onClick={() => setNewsTypeFilter('all')}
                      className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold ${
                        newsTypeFilter === 'all'
                          ? 'bg-emerald-500 text-white shadow-xs'
                          : 'bg-white text-slate-600 shadow-xs'
                      }`}
                    >
                      {t.allNews}
                    </button>
                    {newsTypes.map((nt) => (
                      <button
                        key={nt}
                        type="button"
                        onClick={() => setNewsTypeFilter(nt)}
                        className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold capitalize ${
                          newsTypeFilter.toLowerCase() === nt.toLowerCase()
                            ? 'text-white'
                            : 'bg-white text-slate-600 shadow-xs'
                        }`}
                        style={
                          newsTypeFilter.toLowerCase() === nt.toLowerCase()
                            ? { backgroundColor: fair.theme_secondary, color: fair.theme_primary }
                            : undefined
                        }
                      >
                        {nt}
                      </button>
                    ))}
                  </div>
                )}

                <div className="mt-3 space-y-2.5">
                  {filteredNews.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSelectedNews(item)}
                      className="flex w-full items-center gap-3 rounded-[1.8rem] border border-slate-200/80 bg-white p-3.5 text-left shadow-xs transition hover:shadow-md active:scale-[0.99]"
                    >
                      <img
                        src={item.image_url || APP_LOGO_FALLBACK}
                        alt={item.title}
                        onError={(e) => {
                          e.currentTarget.src = APP_LOGO_FALLBACK;
                        }}
                        className="h-16 w-16 shrink-0 rounded-2xl border border-slate-100 bg-[#FAF8F5] object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between text-[10px] font-bold uppercase text-slate-400">
                          <span
                            className="rounded-full px-2 py-0.5"
                            style={{
                              backgroundColor: fair.theme_secondary,
                              color: fair.theme_primary,
                            }}
                          >
                            {item.news_type}
                          </span>
                          <span>{new Date(item.published_at).toLocaleDateString()}</span>
                        </div>
                        <h3 className="mt-1 line-clamp-2 text-xs font-extrabold leading-snug text-slate-900">
                          {item.title}
                        </h3>
                        <span className="mt-1 inline-flex items-center gap-0.5 text-[10px] font-bold text-slate-500">
                          {t.readMore} <ChevronRight className="h-3 w-3" />
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              </section>
            )}

            {/* Contact Cards Banner (Personal & Business) */}
            <button
              type="button"
              onClick={() => setCardsOpen(true)}
              className="flex w-full items-center justify-between rounded-2xl border border-slate-200/80 bg-white px-4 py-3 text-left shadow-2xs transition hover:bg-slate-50 active:scale-[0.99]"
            >
              <div className="flex items-center gap-3">
                <div
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
                  style={{
                    backgroundColor: fair.theme_secondary,
                    color: fair.theme_primary,
                  }}
                >
                  <IdCard className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-xs font-extrabold text-slate-900">{t.contactCardsBannerTitle}</p>
                  <p className="text-[11px] text-slate-500">{t.contactCardsBannerSub}</p>
                </div>
              </div>
              <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
            </button>

            {/* Saved Favorites & Notes Banner */}
            <button
              type="button"
              onClick={() => setActiveTab('journey')}
              className="flex w-full items-center justify-between rounded-2xl border border-slate-200/80 bg-white px-4 py-3 text-left shadow-2xs transition hover:bg-slate-50 active:scale-[0.99]"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
                  <BookmarkCheck className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-xs font-extrabold text-slate-900">
                    {t.journeyBannerTitle} ({journey.favorites.length + journey.notes.length})
                  </p>
                  <p className="text-[11px] text-slate-500">{t.journeyBannerSub}</p>
                </div>
              </div>
              <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
            </button>
          </div>
        )}

        {activeTab === 'expo' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-3xl font-black italic uppercase text-[#1a2b4b]">
                {t.exposTitle}
              </h2>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setActiveTab('journey')}
                  aria-label={t.navJourney}
                  className="flex h-9 items-center gap-1 rounded-2xl border border-slate-200 bg-white px-2.5 text-[11px] font-bold text-slate-700 shadow-2xs active:scale-95"
                >
                  <BookmarkCheck className="h-3.5 w-3.5 text-amber-600" />
                  <span>{journey.favorites.length + journey.notes.length}</span>
                </button>
                <button
                  type="button"
                  disabled={fair.permite_autoregistro === false}
                  onClick={() => setRegisterModal({ open: true, mode: 'stand' })}
                  title={fair.permite_autoregistro === false ? t.autoregistroDisabled : undefined}
                  className="flex shrink-0 items-center gap-1 rounded-2xl px-3 py-2 text-[11px] font-black uppercase shadow-sm active:scale-95 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400 disabled:shadow-none"
                  style={
                    fair.permite_autoregistro !== false
                      ? { backgroundColor: fair.theme_secondary, color: fair.theme_primary }
                      : undefined
                  }
                >
                  {fair.permite_autoregistro === false ? (
                    <Lock className="h-3.5 w-3.5" />
                  ) : (
                    <PlusCircle className="h-3.5 w-3.5" />
                  )}
                  {t.registerYourStand}
                </button>
              </div>
            </div>

            {/* 9. Two separate lines: 1) Expoferia selection, 2) Optional search */}
            <div className="space-y-2.5">
              {catalog.expos.length > 0 && (
                <select
                  value={selectedExpoId}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (!val) {
                      setSelectedExpoId('');
                      setSelectedVenueId('all');
                    } else {
                      void handleActivateAndDownloadExpo(val);
                    }
                  }}
                  aria-label={t.exposTitle}
                  className="w-full rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-bold text-slate-800 outline-none focus:border-slate-900"
                >
                  <option value="">{t.selectExpoPrompt}</option>
                  {catalog.expos.map((ex) => (
                    <option key={ex.id} value={ex.id}>
                      {pickI18n(ex.name, ex.name_i18n, lang)}
                    </option>
                  ))}
                </select>
              )}

              <div className="relative">
                <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t.searchPlaceholder}
                  className="w-full rounded-2xl border border-slate-200 bg-white py-2.5 pl-10 pr-3 text-xs font-medium outline-none focus:border-slate-900"
                />
              </div>
            </div>

            {activeExpo ? (
              <>
                <div className="overflow-hidden rounded-[2rem] border border-slate-200/80 bg-white shadow-sm">
                  {activeExpo.poster_url && (
                    <div className="aspect-video w-full bg-[#FAF8F5]">
                      <img
                        src={activeExpo.poster_url}
                        alt={pickI18n(activeExpo.name, activeExpo.name_i18n, lang)}
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                        }}
                        className="h-full w-full object-cover"
                      />
                    </div>
                  )}
                  <div className="p-3.5">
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
                    {(activeExpo.instagram_cta ||
                      activeExpo.whatsapp ||
                      activeExpo.pagina_cta ||
                      activeExpo.direccion_expo) && (
                      <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-2.5">
                        {normalizeInstagramUrl(activeExpo.instagram_cta) && (
                          <a
                            href={normalizeInstagramUrl(activeExpo.instagram_cta)!}
                            target="_blank"
                            rel="noopener noreferrer"
                            title="Instagram"
                            aria-label="Instagram"
                            className="flex h-8 w-8 items-center justify-center rounded-xl bg-pink-50 text-pink-600 transition hover:bg-pink-100 active:scale-95"
                          >
                            <Instagram className="h-4 w-4" />
                          </a>
                        )}
                        {normalizeWhatsAppUrl(activeExpo.whatsapp) && (
                          <a
                            href={normalizeWhatsAppUrl(activeExpo.whatsapp)!}
                            target="_blank"
                            rel="noopener noreferrer"
                            title="WhatsApp"
                            aria-label="WhatsApp"
                            className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 transition hover:bg-emerald-100 active:scale-95"
                          >
                            <MessageCircle className="h-4 w-4" />
                          </a>
                        )}
                        {normalizeWebUrl(activeExpo.pagina_cta) && (
                          <a
                            href={normalizeWebUrl(activeExpo.pagina_cta)!}
                            target="_blank"
                            rel="noopener noreferrer"
                            title="Web"
                            aria-label="Web"
                            className="flex h-8 w-8 items-center justify-center rounded-xl bg-sky-50 text-sky-600 transition hover:bg-sky-100 active:scale-95"
                          >
                            <Globe className="h-4 w-4" />
                          </a>
                        )}
                        {normalizeMapsUrl(activeExpo.direccion_expo) && (
                          <a
                            href={normalizeMapsUrl(activeExpo.direccion_expo)!}
                            target="_blank"
                            rel="noopener noreferrer"
                            title="Google Maps"
                            aria-label="Google Maps"
                            className="flex h-8 w-8 items-center justify-center rounded-xl bg-red-50 text-[#B91F1C] transition hover:bg-red-100 active:scale-95"
                          >
                            <MapPin className="h-4 w-4" />
                          </a>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {visibleVenues.length > 0 && (
                  <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
                    <button
                      type="button"
                      onClick={() => setSelectedVenueId('all')}
                      className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold ${
                        selectedVenueId === 'all'
                          ? 'bg-emerald-500 text-white shadow-xs'
                          : 'bg-white text-slate-600 shadow-xs'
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
                            ? 'bg-emerald-500 text-white shadow-xs'
                            : 'bg-white text-slate-600 shadow-xs'
                        }`}
                      >
                        {pickI18n(v.name, v.name_i18n, lang)}
                      </button>
                    ))}
                  </div>
                )}

                <div className="space-y-3">
                  {filteredStands.map((stand) => {
                    const isFav = journey.favorites.some((f) => f.stand_id === stand.id);
                    return (
                      <div
                        key={stand.id}
                        className="flex w-full items-center justify-between rounded-[2rem] border border-slate-200/70 bg-white p-4 shadow-sm transition hover:shadow-md"
                      >
                        <button
                          type="button"
                          onClick={() => handleOpenStand(stand)}
                          className="flex min-w-0 flex-1 items-center gap-3 pr-2 text-left active:scale-[0.99]"
                        >
                          <img
                            src={stand.logo_url || APP_LOGO_FALLBACK}
                            alt={stand.name}
                            onError={(e) => {
                              e.currentTarget.src = APP_LOGO_FALLBACK;
                            }}
                            className="h-14 w-14 shrink-0 rounded-2xl border border-slate-100 bg-[#FAF8F5] object-cover"
                          />
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span
                                className="rounded-full px-2 py-0.5 text-[10px] font-black uppercase"
                                style={{
                                  backgroundColor: fair.theme_secondary,
                                  color: fair.theme_primary,
                                }}
                              >
                                {stand.stand_number}
                              </span>
                              {stand.approval_status === 'pendiente' && (
                                <span className="rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-black uppercase text-red-700">
                                  {t.pendingApprovalBadge}
                                </span>
                              )}
                              <span className="text-[10px] font-bold uppercase text-slate-400">
                                {stand.category}
                              </span>
                            </div>
                            <p className="font-display mt-1 truncate text-xl font-black italic uppercase text-slate-900">
                              {stand.name}
                            </p>
                            <p className="mt-0.5 line-clamp-2 text-xs text-slate-500">
                              {pickI18n(stand.summary, stand.summary_i18n, lang)}
                            </p>
                          </div>
                        </button>
                        <div className="flex shrink-0 flex-col items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              toggleFavoriteStand(stand);
                              void reloadJourney();
                            }}
                            aria-label="Favorite"
                            className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FAF8F5] text-slate-500 active:scale-95"
                          >
                            <Star
                              className={`h-4 w-4 ${isFav ? 'fill-yellow-400 text-yellow-500' : 'text-slate-400'}`}
                            />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleOpenStand(stand)}
                            className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FAF8F5] text-slate-700"
                          >
                            <Building2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            ) : (
              <div className="rounded-[2rem] border border-dashed border-slate-300 bg-white p-8 text-center text-xs font-semibold text-slate-500">
                {t.selectExpoEmptyHint}
              </div>
            )}
          </div>
        )}

        {activeTab === 'aliados' && (
          <AliadosView
            aliados={catalog.aliados}
            categories={catalog.categories}
            municipios={catalog.municipios}
            plans={catalog.plans}
            sponsors={catalog.sponsors}
            fair={fair}
            lang={lang}
            onSelectAliado={(item) => setSelectedAliado(item)}
            onOpenSelfRegister={() => setRegisterModal({ open: true, mode: 'aliado' })}
          />
        )}

        {(activeTab === 'deportes' || activeTab === 'espectaculos' || activeTab === 'agenda') && (
          <EventsView
            variant={
              activeTab === 'deportes'
                ? 'deportes'
                : activeTab === 'espectaculos'
                ? 'espectaculos'
                : 'all'
            }
            events={catalog.events}
            deporteCategories={catalog.deporteCategories}
            espectaculoCategories={catalog.espectaculoCategories}
            fair={fair}
            lang={lang}
            requestedSubcategory={requestedEventSubcategory}
            onSelectEvent={(ev) => setSelectedEvent(ev)}
            onRegisterEvent={(defaultCat) =>
              setRegisterModal({
                open: true,
                mode: 'evento',
                editingEvent: null,
                defaultEventCategory: defaultCat,
              })
            }
          />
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

            {/* Clear Notes & Favorites for a specific Expo */}
            <div className="rounded-[2rem] border border-slate-200/80 bg-white p-4 shadow-xs">
              <p className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-slate-800">
                <Trash2 className="h-4 w-4 text-red-600" />
                {t.clearExpoDataTitle}
              </p>
              <div className="mt-2.5 flex gap-2">
                <select
                  value={clearExpoId}
                  onChange={(e) => setClearExpoId(e.target.value)}
                  className="flex-1 rounded-xl border border-slate-200 bg-[#FAF8F5] px-3 py-2 text-xs font-bold text-slate-800"
                >
                  <option value="all">{t.allExpos}</option>
                  {catalog.expos.map((ex) => (
                    <option key={ex.id} value={ex.id}>
                      {pickI18n(ex.name, ex.name_i18n, lang)}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => {
                    void clearExpoNotesAndFavorites(clearExpoId).then(() => {
                      void reloadJourney();
                      setClearedMsg(true);
                      setTimeout(() => setClearedMsg(false), 2500);
                    });
                  }}
                  className="rounded-xl bg-red-600 px-3.5 py-2 text-xs font-black uppercase text-white active:scale-95"
                >
                  {t.clearExpoBtn}
                </button>
              </div>
              {clearedMsg && (
                <p className="mt-2 text-[11px] font-bold text-emerald-700">{t.clearedExpoMsg}</p>
              )}
            </div>

            {journey.leads.length === 0 &&
            journey.tickets.length === 0 &&
            journey.favorites.length === 0 &&
            journey.notes.length === 0 ? (
              <div className="rounded-[2rem] border border-dashed border-slate-300 bg-white p-8 text-center text-xs font-medium text-slate-500">
                {t.emptyJourney}
              </div>
            ) : (
              <>
                {journey.favorites.length > 0 && (
                  <section className="space-y-2">
                    <h3 className="text-xs font-black uppercase tracking-wider text-slate-400">
                      {t.myFavorites} ({journey.favorites.length})
                    </h3>
                    {journey.favorites.map((fav) => {
                      const match = catalog.stands.find((s) => s.id === fav.stand_id);
                      return (
                        <button
                          key={fav.stand_id}
                          type="button"
                          onClick={() => {
                            if (match) handleOpenStand(match);
                          }}
                          className="flex w-full items-center justify-between rounded-2xl border border-slate-200/70 bg-white p-3.5 text-left transition hover:shadow-sm active:scale-[0.99]"
                        >
                          <div>
                            <p className="text-xs font-extrabold text-slate-900">{fav.stand_name}</p>
                            <p className="text-[11px] font-bold text-slate-400">{fav.stand_number}</p>
                          </div>
                          <Star className="h-4 w-4 fill-yellow-400 text-yellow-500" />
                        </button>
                      );
                    })}
                  </section>
                )}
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
                        className="rounded-2xl border border-slate-200/70 bg-white p-3.5"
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
                    {journey.notes.map((nt) => {
                      const match = catalog.stands.find((s) => s.id === nt.stand_id);
                      return (
                        <button
                          key={nt.client_event_id}
                          type="button"
                          onClick={() => {
                            if (match) handleOpenStand(match);
                          }}
                          className="w-full rounded-2xl border border-slate-200/70 bg-white p-3.5 text-left shadow-sm transition hover:shadow-md active:scale-[0.99]"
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
                        </button>
                      );
                    })}
                  </section>
                )}
              </>
            )}
          </div>
        )}

        {/* Footer */}
        <footer className="mt-10 pb-4 text-center opacity-70">
          <p className="text-[11px] font-bold text-slate-600">{t.footerDesign}</p>
          <p className="mt-0.5 text-[10px] font-semibold uppercase tracking-widest text-slate-400">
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
        primaryColor={fair.theme_primary}
        accentColor={fair.theme_secondary}
      />

      <FairsModal
        open={fairsOpen}
        onClose={() => setFairsOpen(false)}
        fairs={catalog.fairs}
        estados={catalog.estados}
        activeFairId={fair.id}
        onSelectFair={(chosen) => void handleSelectFair(chosen)}
        lang={lang}
      />

      <NewsModal
        news={selectedNews}
        lang={lang}
        accentColor={fair.theme_secondary}
        onClose={() => setSelectedNews(null)}
      />

      <EventDetailModal
        event={selectedEvent}
        fair={fair}
        deporteCategories={catalog.deporteCategories}
        espectaculoCategories={catalog.espectaculoCategories}
        estados={catalog.estados}
        municipios={catalog.municipios}
        lang={lang}
        onClose={() => setSelectedEvent(null)}
        onSelectCategory={(eventType, category) => {
          setActiveTab(category === 'deportivo' ? 'deportes' : 'espectaculos');
          setRequestedEventSubcategory((prev) => ({
            value: eventType,
            seq: (prev?.seq ?? 0) + 1,
          }));
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onEdit={(ev) => {
          setSelectedEvent(null);
          setRegisterModal({
            open: true,
            mode: 'evento',
            editingEvent: ev,
            defaultEventCategory: ev.category,
          });
        }}
        onDelete={(ev) => {
          const uuid = getOrCreateVisitorUuid();
          if (isSupabaseConfigured && supabase && navigator.onLine && !ev.id.startsWith('local_')) {
            void supabase
              .from('events')
              .delete()
              .eq('id', ev.id)
              .eq('creator_visitor_uuid', uuid);
          }
          setCatalog((prev) => ({
            ...prev,
            events: prev.events.filter((item) => item.id !== ev.id),
          }));
          setSelectedEvent(null);
        }}
      />

      <StandDetailModal
        stand={selectedStand}
        allStands={catalog.stands}
        raffles={catalog.raffles}
        plans={catalog.plans}
        sponsors={catalog.sponsors}
        lang={lang}
        primaryColor={fair.theme_primary}
        accentColor={fair.theme_secondary}
        onClose={() => setSelectedStand(null)}
        onDataChanged={() => void reloadJourney()}
        onOpenCards={() => setCardsOpen(true)}
      />

      <ContactCardsModal
        open={cardsOpen}
        lang={lang}
        accentColor={fair.theme_secondary}
        onClose={() => setCardsOpen(false)}
      />

      <AliadoDetailModal
        aliado={selectedAliado}
        fair={fair}
        plans={catalog.plans}
        sponsors={catalog.sponsors}
        lang={lang}
        onClose={() => setSelectedAliado(null)}
      />

      <SelfRegisterModal
        open={registerModal.open}
        mode={registerModal.mode}
        editingEvent={registerModal.editingEvent}
        defaultEventCategory={registerModal.defaultEventCategory}
        catalog={catalog}
        lang={lang}
        onClose={() => setRegisterModal((prev) => ({ ...prev, open: false, editingEvent: null }))}
        onRegistered={(updated) => setCatalog(updated)}
      />

      <PlansModal
        open={plansOpen}
        onClose={() => setPlansOpen(false)}
        plans={catalog.plans}
        lang={lang}
        accentColor={fair.theme_secondary}
      />
    </div>
  );
}

export default App;
