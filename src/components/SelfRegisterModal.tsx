import { useMemo, useState } from 'react';
import { CheckCircle2, FileText, Store, Handshake, X } from 'lucide-react';
import { TRANSLATIONS, pickI18n } from '../i18n/translations';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type {
  FairAliado,
  FairCatalog,
  Language,
  Stand,
} from '../types';

interface SelfRegisterModalProps {
  open: boolean;
  initialMode?: 'stand' | 'aliado';
  catalog: FairCatalog;
  lang: Language;
  onClose: () => void;
  onRegistered: (updated: FairCatalog) => void;
}

export function SelfRegisterModal({
  open,
  initialMode = 'stand',
  catalog,
  lang,
  onClose,
  onRegistered,
}: SelfRegisterModalProps) {
  const t = TRANSLATIONS[lang];
  const [mode, setMode] = useState<'stand' | 'aliado'>(initialMode);
  const [name, setName] = useState('');
  const [summary, setSummary] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [expoId, setExpoId] = useState(catalog.expos[0]?.id || '');
  const [standNumber, setStandNumber] = useState('');
  const [aliadoTipo, setAliadoTipo] = useState<'empresa' | 'servicio' | 'producto' | 'evento'>('empresa');
  const [whatsapp, setWhatsapp] = useState('');
  const [email, setEmail] = useState('');
  const [social, setSocial] = useState('');
  const [address, setAddress] = useState('');
  const [municipioId, setMunicipioId] = useState(catalog.fair.municipio_id || catalog.municipios[0]?.id || '');
  const [mapsUrl, setMapsUrl] = useState('');
  const [schedule, setSchedule] = useState('');
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [showDisclaimer, setShowDisclaimer] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const availableCategories = useMemo(() => {
    return catalog.categories.filter((c) => c.scope === mode || c.scope === 'ambos');
  }, [catalog.categories, mode]);

  if (!open) return null;

  const selectedCatObj =
    availableCategories.find((c) => c.id === categoryId) || availableCategories[0];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!termsAccepted) {
      setErrorMsg(t.termsAcceptLabel);
      return;
    }
    if (!name.trim() || !whatsapp.trim()) return;

    setSubmitting(true);
    const broncePlan = catalog.plans.find((p) => p.slug === 'bronce') || catalog.plans[0];
    const nowIso = new Date().toISOString();

    try {
      if (mode === 'stand') {
        const code = `STAND_${Date.now().toString().slice(-5)}`;
        const newStand: Stand = {
          id: `local_${code}`,
          fair_id: catalog.fair.id,
          expo_id: expoId || null,
          venue_id: catalog.venues[0]?.id || '',
          plan_id: broncePlan?.id || '',
          plan_slug: 'bronce',
          code,
          stand_number: standNumber.trim() || code.replace('STAND_', 'S-'),
          stand_type: 'producto',
          category: selectedCatObj?.name || 'Servicios',
          category_id: selectedCatObj?.id || null,
          approval_status: 'pendiente',
          name: name.trim(),
          summary: summary.trim(),
          summary_i18n: { es: summary.trim() },
          whatsapp: whatsapp.trim(),
          email: email.trim() || undefined,
          social_1: social.trim() || undefined,
          is_featured: false,
        };

        if (isSupabaseConfigured && supabase && navigator.onLine) {
          const { data, error } = await supabase
            .from('stands')
            .insert({
              fair_id: newStand.fair_id,
              expo_id: newStand.expo_id,
              venue_id: newStand.venue_id || null,
              plan_id: newStand.plan_id || null,
              code: newStand.code,
              stand_number: newStand.stand_number,
              stand_type: newStand.stand_type,
              category: newStand.category,
              category_id: newStand.category_id,
              name: newStand.name,
              summary: newStand.summary,
              whatsapp: newStand.whatsapp,
              email: newStand.email || null,
              social_1: newStand.social_1 || null,
              approval_status: 'pendiente',
              terms_accepted: true,
              terms_accepted_at: nowIso,
              terms_version: 'v1.0',
              is_active: true,
            })
            .select()
            .single();

          if (error) throw error;
          if (data) newStand.id = data.id;
        }

        onRegistered({ ...catalog, stands: [newStand, ...catalog.stands] });
      } else {
        const newAliado: FairAliado = {
          id: `local_aliado_${Date.now()}`,
          fair_id: catalog.fair.id,
          estado_id: catalog.fair.estado_id || null,
          municipio_id: municipioId || catalog.fair.municipio_id || null,
          tipo: aliadoTipo,
          categoria: selectedCatObj?.name || 'Servicios',
          category_id: selectedCatObj?.id || null,
          plan_id: broncePlan?.id || null,
          plan_slug: 'bronce',
          nombre: name.trim(),
          resumen: summary.trim(),
          whatsapp: whatsapp.trim(),
          email: email.trim() || null,
          red_social: social.trim() || null,
          direccion: address.trim() || null,
          maps_url: mapsUrl.trim() || null,
          horario: schedule.trim() || null,
          approval_status: 'pendiente',
          is_featured: false,
        };

        if (isSupabaseConfigured && supabase && navigator.onLine) {
          const { data, error } = await supabase
            .from('fairs_aliados')
            .insert({
              fair_id: newAliado.fair_id,
              estado_id: newAliado.estado_id,
              municipio_id: newAliado.municipio_id,
              tipo: newAliado.tipo,
              categoria: newAliado.categoria,
              category_id: newAliado.category_id,
              plan_id: newAliado.plan_id,
              nombre: newAliado.nombre,
              resumen: newAliado.resumen,
              whatsapp: newAliado.whatsapp,
              email: newAliado.email,
              red_social: newAliado.red_social,
              direccion: newAliado.direccion,
              maps_url: newAliado.maps_url,
              horario: newAliado.horario,
              approval_status: 'pendiente',
              terms_accepted: true,
              terms_accepted_at: nowIso,
              terms_version: 'v1.0',
              is_active: true,
            })
            .select()
            .single();

          if (error) throw error;
          if (data) newAliado.id = data.id;
        }

        onRegistered({ ...catalog, aliados: [newAliado, ...catalog.aliados] });
      }

      setSuccess(true);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Error al registrar');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/65 backdrop-blur-sm sm:items-center sm:p-4">
      <div className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-t-[2.5rem] bg-[#FAF8F5] p-6 shadow-2xl sm:rounded-[2.5rem]">
        <div className="flex items-center justify-between border-b border-slate-200/70 pb-4">
          <div>
            <h2 className="font-display text-2xl font-black italic uppercase text-slate-900">
              {t.selfRegisterTitle}
            </h2>
            <p className="text-[11px] text-slate-500">{t.selfRegisterSubtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full bg-white p-2 text-slate-600 shadow-xs active:scale-95"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {success ? (
          <div className="mt-6 rounded-[2rem] bg-emerald-50 p-6 text-center">
            <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" />
            <p className="mt-3 text-sm font-extrabold text-emerald-900">{t.registerSuccess}</p>
            <button
              type="button"
              onClick={onClose}
              className="mt-4 w-full rounded-2xl bg-slate-900 py-3 text-xs font-black uppercase text-white"
            >
              {t.close}
            </button>
          </div>
        ) : (
          <form onSubmit={(e) => void handleSubmit(e)} className="mt-4 space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setMode('stand')}
                className={`flex items-center justify-center gap-1.5 rounded-2xl py-2.5 text-xs font-black uppercase ${
                  mode === 'stand' ? 'bg-slate-900 text-white' : 'bg-white text-slate-600'
                }`}
              >
                <Store className="h-4 w-4" />
                {t.registerAsStand}
              </button>
              <button
                type="button"
                onClick={() => setMode('aliado')}
                className={`flex items-center justify-center gap-1.5 rounded-2xl py-2.5 text-xs font-black uppercase ${
                  mode === 'aliado' ? 'bg-slate-900 text-white' : 'bg-white text-slate-600'
                }`}
              >
                <Handshake className="h-4 w-4" />
                {t.registerAsAliado}
              </button>
            </div>

            <select
              value={selectedCatObj?.id || ''}
              onChange={(e) => setCategoryId(e.target.value)}
              className="w-full rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-bold text-slate-800"
            >
              {availableCategories.map((c) => (
                <option key={c.id} value={c.id}>
                  {pickI18n(c.name, c.name_i18n, lang)}
                </option>
              ))}
            </select>

            {mode === 'stand' && catalog.expos.length > 0 && (
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={expoId}
                  onChange={(e) => setExpoId(e.target.value)}
                  className="rounded-2xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-bold text-slate-800"
                >
                  {catalog.expos.map((ex) => (
                    <option key={ex.id} value={ex.id}>
                      {pickI18n(ex.name, ex.name_i18n, lang)}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={standNumber}
                  onChange={(e) => setStandNumber(e.target.value)}
                  placeholder="Nº Stand (ej. A-12)"
                  className="rounded-2xl border border-slate-200 bg-white px-3 py-2.5 text-xs"
                />
              </div>
            )}

            {mode === 'aliado' && (
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={aliadoTipo}
                  onChange={(e) => setAliadoTipo(e.target.value as typeof aliadoTipo)}
                  className="rounded-2xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-bold text-slate-800"
                >
                  <option value="empresa">Empresa / Local</option>
                  <option value="servicio">Servicio</option>
                  <option value="producto">Producto</option>
                  <option value="evento">Evento</option>
                </select>
                <input
                  type="text"
                  value={schedule}
                  onChange={(e) => setSchedule(e.target.value)}
                  placeholder="Horario (ej. 8am - 10pm)"
                  className="rounded-2xl border border-slate-200 bg-white px-3 py-2.5 text-xs"
                />
              </div>
            )}

            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Nombre comercial *"
              className="w-full rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs"
            />
            <textarea
              rows={2}
              required
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Descripción breve de productos o servicios *"
              className="w-full rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="tel"
                required
                value={whatsapp}
                onChange={(e) => setWhatsapp(e.target.value)}
                placeholder="WhatsApp (58414...) *"
                className="rounded-2xl border border-slate-200 bg-white px-3 py-2.5 text-xs"
              />
              <input
                type="text"
                value={social}
                onChange={(e) => setSocial(e.target.value)}
                placeholder="Instagram / Web"
                className="rounded-2xl border border-slate-200 bg-white px-3 py-2.5 text-xs"
              />
            </div>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email (opcional)"
              className="w-full rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs"
            />

            {mode === 'aliado' && (
              <>
                {catalog.municipios.length > 0 && (
                  <select
                    value={municipioId}
                    onChange={(e) => setMunicipioId(e.target.value)}
                    className="w-full rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-bold text-slate-800"
                  >
                    <option value="">Selecciona municipio ({catalog.fair.location_state})</option>
                    {catalog.municipios.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name}
                      </option>
                    ))}
                  </select>
                )}
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Dirección física"
                  className="w-full rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs"
                />
                <input
                  type="url"
                  value={mapsUrl}
                  onChange={(e) => setMapsUrl(e.target.value)}
                  placeholder="Enlace directo Google Maps (opcional)"
                  className="w-full rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs"
                />
              </>
            )}

            {/* Terms & Disclaimer Acceptance */}
            <div className="rounded-2xl border border-slate-200 bg-white p-3">
              <label className="flex cursor-pointer items-start gap-2 text-xs font-semibold text-slate-700">
                <input
                  type="checkbox"
                  checked={termsAccepted}
                  onChange={(e) => setTermsAccepted(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-slate-900"
                />
                <span>{t.termsAcceptLabel}</span>
              </label>
              <button
                type="button"
                onClick={() => setShowDisclaimer(!showDisclaimer)}
                className="mt-1.5 flex items-center gap-1 text-[11px] font-bold text-[#B91F1C] underline"
              >
                <FileText className="h-3 w-3" />
                {t.termsReadLink}
              </button>
              {showDisclaimer && (
                <div className="mt-2 rounded-xl bg-slate-50 p-2.5 text-[11px] leading-relaxed text-slate-600">
                  <p className="font-bold text-slate-800">{t.termsTitle}</p>
                  <p className="mt-1">{t.termsBody}</p>
                </div>
              )}
            </div>

            {errorMsg && <p className="text-xs font-bold text-red-600">{errorMsg}</p>}

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-2xl py-3 text-xs font-black uppercase tracking-wider text-white shadow-md active:scale-95 disabled:opacity-60"
              style={{ backgroundColor: catalog.fair.theme_secondary }}
            >
              {submitting ? '...' : t.registerSubmit}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
