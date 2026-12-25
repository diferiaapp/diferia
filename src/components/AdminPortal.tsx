import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  BarChart3,
  Download,
  LogOut,
  MessageCircle,
  QrCode,
  ShieldCheck,
  Store,
  Users,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { TRANSLATIONS } from '../i18n/translations';
import { getLocalJourney } from '../lib/offlineDb';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type { FairCatalog, Language, Stand, StandLead } from '../types';

interface AdminPortalProps {
  catalog: FairCatalog;
  lang: Language;
  onBack: () => void;
  onCatalogUpdated: (updated: FairCatalog) => void;
}

export function AdminPortal({ catalog, lang, onBack, onCatalogUpdated }: AdminPortalProps) {
  const t = TRANSLATIONS[lang];
  const [sessionEmail, setSessionEmail] = useState<string | null>(null);
  const [demoMode, setDemoMode] = useState(false);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<'stand' | 'leads' | 'qr' | 'organizer'>('stand');
  const [selectedStandId, setSelectedStandId] = useState<string>(catalog.stands[0]?.id || '');
  const [leads, setLeads] = useState<StandLead[]>([]);

  const selectedStand: Stand | undefined =
    catalog.stands.find((s) => s.id === selectedStandId) || catalog.stands[0];

  const [editName, setEditName] = useState(selectedStand?.name || '');
  const [editWhatsapp, setEditWhatsapp] = useState(selectedStand?.whatsapp || '');
  const [editSummary, setEditSummary] = useState(selectedStand?.summary || '');
  const [editHighlights, setEditHighlights] = useState(selectedStand?.catalog_highlights || '');
  const [savedMsg, setSavedMsg] = useState(false);

  useEffect(() => {
    if (selectedStand) {
      setEditName(selectedStand.name);
      setEditWhatsapp(selectedStand.whatsapp || '');
      setEditSummary(selectedStand.summary);
      setEditHighlights(selectedStand.catalog_highlights || '');
    }
  }, [selectedStand]);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;
    supabase.auth.getSession().then(({ data }) => {
      if (data.session?.user?.email) {
        setSessionEmail(data.session.user.email);
      }
    });
  }, []);

  useEffect(() => {
    if (!sessionEmail && !demoMode) return;
    const loadLeads = async () => {
      if (isSupabaseConfigured && supabase && !demoMode && selectedStand) {
        const { data } = await supabase
          .from('stand_leads')
          .select('*')
          .eq('stand_id', selectedStand.id)
          .order('created_at', { ascending: false });
        if (data) {
          setLeads(data as StandLead[]);
          return;
        }
      }
      const local = await getLocalJourney();
      setLeads(local.leads.filter((l) => !selectedStand || l.stand_id === selectedStand.id));
    };
    void loadLeads();
  }, [sessionEmail, demoMode, selectedStand]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    if (!isSupabaseConfigured || !supabase) {
      setDemoMode(true);
      setSessionEmail('expositor-demo@diferia.app');
      return;
    }
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      setAuthError(error.message);
      return;
    }
    setSessionEmail(data.user?.email || email);
  };

  const handleLogout = async () => {
    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signOut();
    }
    setSessionEmail(null);
    setDemoMode(false);
  };

  const handleSaveStand = async () => {
    if (!selectedStand) return;
    const updatedStands = catalog.stands.map((s) =>
      s.id === selectedStand.id
        ? {
            ...s,
            name: editName,
            whatsapp: editWhatsapp,
            summary: editSummary,
            catalog_highlights: editHighlights,
          }
        : s
    );

    if (isSupabaseConfigured && supabase && !demoMode) {
      await supabase
        .from('stands')
        .update({
          name: editName,
          whatsapp: editWhatsapp,
          summary: editSummary,
          catalog_highlights: editHighlights,
        })
        .eq('id', selectedStand.id);
    }

    onCatalogUpdated({ ...catalog, stands: updatedStands });
    setSavedMsg(true);
    setTimeout(() => setSavedMsg(false), 2500);
  };

  const handleExportCsv = () => {
    const header = 'Nombre,WhatsApp,Empresa,Tipo,Fecha\n';
    const rows = leads
      .map(
        (l) =>
          `"${l.visitor_name}","${l.visitor_whatsapp}","${l.visitor_company || ''}","${l.lead_type}","${l.created_at}"`
      )
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `leads_${selectedStand?.code || 'stand'}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const standQrUrl = `${window.location.origin}/?stand=${selectedStand?.code || 'STAND_104'}`;

  if (!sessionEmail && !demoMode) {
    return (
      <div className="min-h-screen bg-slate-50 p-4">
        <div className="mx-auto max-w-md pt-6">
          <button
            type="button"
            onClick={onBack}
            className="flex items-center gap-2 text-xs font-bold text-slate-600 hover:text-slate-900"
          >
            <ArrowLeft className="h-4 w-4" />
            {t.adminBack}
          </button>

          <div className="mt-6 rounded-[2.5rem] bg-white p-6 shadow-xl">
            <div className="flex items-center gap-3">
              <div
                className="flex h-12 w-12 items-center justify-center rounded-2xl text-white"
                style={{ backgroundColor: catalog.fair.theme_secondary }}
              >
                <ShieldCheck className="h-6 w-6" />
              </div>
              <div>
                <h1 className="font-display text-2xl font-black italic uppercase text-slate-900">
                  {t.adminTitle}
                </h1>
                <p className="text-xs text-slate-500">{t.adminLoginSubtitle}</p>
              </div>
            </div>

            <form onSubmit={(e) => void handleLogin(e)} className="mt-6 space-y-3">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="correo@expositor.ve"
                className="w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-slate-900"
              />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-slate-900"
              />
              {authError && <p className="text-xs font-bold text-red-600">{authError}</p>}
              <button
                type="submit"
                className="w-full rounded-2xl py-3 text-xs font-black uppercase tracking-widest text-white shadow-md active:scale-95"
                style={{ backgroundColor: catalog.fair.theme_secondary }}
              >
                Ingresar con Supabase Auth
              </button>
            </form>

            <div className="mt-4 border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={() => {
                  setDemoMode(true);
                  setSessionEmail('expositor-demo@diferia.app');
                }}
                className="w-full rounded-2xl border border-slate-300 bg-slate-50 py-3 text-xs font-bold text-slate-800 hover:bg-slate-100"
              >
                {t.adminDemoMode}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 pb-12">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white px-4 py-3">
        <div className="mx-auto flex max-w-4xl items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBack}
              className="rounded-xl bg-slate-100 p-2 text-slate-700 hover:bg-slate-200"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <div>
              <h1 className="font-display text-xl font-black italic uppercase text-slate-900">
                {t.adminTitle}
              </h1>
              <p className="text-[11px] font-medium text-slate-500">
                {sessionEmail} {demoMode ? '· Demo Local' : ''}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void handleLogout()}
            className="flex items-center gap-1.5 rounded-xl bg-slate-100 px-3 py-2 text-xs font-bold text-slate-700"
          >
            <LogOut className="h-3.5 w-3.5" />
            Salir
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-4xl p-4">
        {/* Stand selector + Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[2rem] bg-white p-4 shadow-sm">
          <select
            value={selectedStand?.id || ''}
            onChange={(e) => setSelectedStandId(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-800"
          >
            {catalog.stands.map((s) => (
              <option key={s.id} value={s.id}>
                {s.stand_number} · {s.name} ({(s.plan_slug || 'bronce').toUpperCase()})
              </option>
            ))}
          </select>

          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: 'stand', label: t.adminMyStands, icon: Store },
                { id: 'leads', label: t.adminLeadsTab, icon: Users },
                { id: 'qr', label: t.adminQrTab, icon: QrCode },
                { id: 'organizer', label: t.adminOrganizerTab, icon: BarChart3 },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition ${
                    activeTab === tab.id
                      ? 'bg-emerald-500 text-white shadow-xs'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Tab Content */}
        {activeTab === 'stand' && selectedStand && (
          <div className="mt-4 rounded-[2rem] bg-white p-6 shadow-sm">
            <h2 className="font-display text-2xl font-black italic uppercase text-slate-900">
              Editar Ficha Comercial · {selectedStand.stand_number}
            </h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <label className="text-[11px] font-bold uppercase text-slate-500">Nombre Comercial</label>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-[11px] font-bold uppercase text-slate-500">WhatsApp (ej. 58414...)</label>
                <input
                  type="text"
                  value={editWhatsapp}
                  onChange={(e) => setEditWhatsapp(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-[11px] font-bold uppercase text-slate-500">Resumen del Stand</label>
                <textarea
                  rows={2}
                  value={editSummary}
                  onChange={(e) => setEditSummary(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-[11px] font-bold uppercase text-slate-500">Oferta / Catálogo Ferial Offline</label>
                <textarea
                  rows={2}
                  value={editHighlights}
                  onChange={(e) => setEditHighlights(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div className="mt-5 flex items-center gap-3">
              <button
                type="button"
                onClick={() => void handleSaveStand()}
                className="rounded-2xl px-6 py-2.5 text-xs font-black uppercase tracking-wider text-white"
                style={{ backgroundColor: catalog.fair.theme_secondary }}
              >
                Guardar Cambios
              </button>
              {savedMsg && <span className="text-xs font-bold text-emerald-600">¡Ficha actualizada!</span>}
            </div>
          </div>
        )}

        {activeTab === 'leads' && (
          <div className="mt-4 rounded-[2rem] bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl font-black italic uppercase text-slate-900">
                Leads B2B / B2C ({leads.length})
              </h2>
              <button
                type="button"
                onClick={handleExportCsv}
                className="flex items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-600"
              >
                <Download className="h-3.5 w-3.5" />
                {t.exportCsv}
              </button>
            </div>
            {leads.length === 0 ? (
              <p className="mt-4 text-sm text-slate-500">
                Aún no hay leads registrados para este stand. Prueba dejar un contacto en la vista visitante.
              </p>
            ) : (
              <div className="mt-4 space-y-2.5">
                {leads.map((l) => (
                  <div
                    key={l.client_event_id}
                    className="flex items-center justify-between rounded-2xl border border-slate-100 bg-slate-50 p-3.5"
                  >
                    <div>
                      <p className="text-sm font-bold text-slate-900">
                        {l.visitor_name}{' '}
                        <span className="ml-1 rounded-full bg-slate-200 px-2 py-0.5 text-[10px] uppercase">
                          {l.lead_type}
                        </span>
                      </p>
                      <p className="text-xs text-slate-500">
                        {l.visitor_whatsapp} {l.visitor_company ? `· ${l.visitor_company}` : ''}
                      </p>
                    </div>
                    <a
                      href={`https://wa.me/${l.visitor_whatsapp.replace(/\D/g, '')}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      WhatsApp
                    </a>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'qr' && selectedStand && (
          <div className="mt-4 flex flex-col items-center rounded-[2rem] bg-white p-8 text-center shadow-sm">
            <h2 className="font-display text-2xl font-black italic uppercase text-slate-900">
              QR Oficial del Stand {selectedStand.stand_number}
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Imprime este código para que los visitantes capturen tu catálogo incluso sin señal.
            </p>
            <div className="mt-6 rounded-[2rem] border-4 border-slate-900 bg-white p-5 shadow-lg">
              <QRCodeSVG value={standQrUrl} size={210} />
            </div>
            <p className="mt-4 rounded-xl bg-slate-100 px-3 py-1.5 font-mono text-xs text-slate-700">
              {standQrUrl}
            </p>
          </div>
        )}

        {activeTab === 'organizer' && (
          <div className="mt-4 rounded-[2rem] bg-white p-6 shadow-sm">
            <h2 className="font-display text-2xl font-black italic uppercase text-slate-900">
              {t.adminOrganizerTab} · {catalog.fair.code}
            </h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              <div className="rounded-2xl bg-slate-50 p-4">
                <p className="text-[11px] font-bold uppercase text-slate-400">Stands Activos</p>
                <p className="font-display mt-1 text-3xl font-black text-slate-900">
                  {catalog.stands.length}
                </p>
              </div>
              <div className="rounded-2xl bg-slate-50 p-4">
                <p className="text-[11px] font-bold uppercase text-slate-400">Pabellones / Sedes</p>
                <p className="font-display mt-1 text-3xl font-black text-slate-900">
                  {catalog.venues.length}
                </p>
              </div>
              <div className="rounded-2xl bg-slate-50 p-4">
                <p className="text-[11px] font-bold uppercase text-slate-400">Rifas Activas</p>
                <p className="font-display mt-1 text-3xl font-black text-slate-900">
                  {catalog.raffles.length}
                </p>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
