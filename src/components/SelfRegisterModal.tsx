import { useEffect, useMemo, useState, type ChangeEvent } from 'react';
import { Calendar, CheckCircle2, FileText, Handshake, ImagePlus, Store, X } from 'lucide-react';
import { TRANSLATIONS, pickI18n } from '../i18n/translations';
import { getOrCreateVisitorUuid, uploadMediaImage } from '../lib/offlineDb';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import {
  EVENT_ENTRY_TYPES,
  type EventEntryType,
  type FairAliado,
  type FairCatalog,
  type FairEvent,
  type Language,
  type Stand,
} from '../types';
import { IconCategoryDropdown, type IconCategoryOption } from './IconCategoryDropdown';

export type SelfRegisterMode = 'stand' | 'aliado' | 'evento';

interface SelfRegisterModalProps {
  open: boolean;
  mode: SelfRegisterMode;
  editingEvent?: FairEvent | null;
  defaultEventCategory?: 'artistico' | 'deportivo' | 'cultural';
  catalog: FairCatalog;
  lang: Language;
  onClose: () => void;
  onRegistered: (updated: FairCatalog) => void;
}

function toDatetimeLocalValue(iso?: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function SelfRegisterModal({
  open,
  mode,
  editingEvent = null,
  defaultEventCategory = 'artistico',
  catalog,
  lang,
  onClose,
  onRegistered,
}: SelfRegisterModalProps) {
  const t = TRANSLATIONS[lang];
  const [name, setName] = useState('');
  const [summary, setSummary] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [expoId, setExpoId] = useState(catalog.expos[0]?.id || '');
  const [standNumber, setStandNumber] = useState('');
  const [aliadoTipo, setAliadoTipo] = useState<'empresa' | 'servicio' | 'producto' | 'evento'>('empresa');
  const [eventCat, setEventCat] = useState<'artistico' | 'deportivo' | 'cultural'>(defaultEventCategory);
  const [eventType, setEventType] = useState('');
  const [tipoEntrada, setTipoEntrada] = useState<EventEntryType>('Entrada Libre');
  const [esOficial, setEsOficial] = useState(false);
  const [startsAt, setStartsAt] = useState('');
  const [endsAt, setEndsAt] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [instagramCta, setInstagramCta] = useState('');
  const [tiktokCta, setTiktokCta] = useState('');
  const [paginaCta, setPaginaCta] = useState('');
  const [correoCta, setCorreoCta] = useState('');
  const [address, setAddress] = useState('');
  const [estadoId, setEstadoId] = useState(catalog.fair.estado_id || catalog.estados[0]?.id || '');
  const [municipioId, setMunicipioId] = useState(catalog.fair.municipio_id || catalog.municipios[0]?.id || '');
  const [mapsUrl, setMapsUrl] = useState('');
  const [schedule, setSchedule] = useState('');
  const [logoUrl, setLogoUrl] = useState('');
  const [refImageUrl, setRefImageUrl] = useState('');
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [uploadingRef, setUploadingRef] = useState(false);

  const [termsAccepted, setTermsAccepted] = useState(false);
  const [showDisclaimer, setShowDisclaimer] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const resetForm = () => {
    setName('');
    setSummary('');
    setCategoryId('');
    setStandNumber('');
    setEventType('');
    setTipoEntrada('Entrada Libre');
    setEsOficial(false);
    setStartsAt('');
    setEndsAt('');
    setWhatsapp('');
    setInstagramCta('');
    setTiktokCta('');
    setPaginaCta('');
    setCorreoCta('');
    setAddress('');
    setEstadoId(catalog.fair.estado_id || catalog.estados[0]?.id || '');
    setMunicipioId(catalog.fair.municipio_id || '');
    setMapsUrl('');
    setSchedule('');
    setLogoUrl('');
    setRefImageUrl('');
    setTermsAccepted(false);
    setErrorMsg(null);
  };

  useEffect(() => {
    if (!open) return;
    setSuccess(false);
    setErrorMsg(null);
    if (editingEvent && mode === 'evento') {
      setName(editingEvent.name);
      setSummary(editingEvent.summary);
      setEventCat(editingEvent.category);
      setEventType(editingEvent.event_type);
      setTipoEntrada((editingEvent.tipo_entrada as EventEntryType) || 'Entrada Libre');
      setEsOficial(Boolean(editingEvent.es_oficial));
      setStartsAt(toDatetimeLocalValue(editingEvent.starts_at));
      setEndsAt(toDatetimeLocalValue(editingEvent.ends_at || undefined));
      setEstadoId(editingEvent.estado_id || catalog.fair.estado_id || catalog.estados[0]?.id || '');
      setMunicipioId(editingEvent.municipio_id || catalog.fair.municipio_id || '');
      setWhatsapp(editingEvent.whatsapp || '');
      setInstagramCta(editingEvent.instagram_cta || '');
      setTiktokCta(editingEvent.tiktok_cta || '');
      setPaginaCta(editingEvent.pagina_cta || '');
      setCorreoCta(editingEvent.correo_cta || '');
      setAddress(editingEvent.location_detail || '');
      setMapsUrl(editingEvent.maps_url || '');
      setLogoUrl(editingEvent.logo_url || '');
      setRefImageUrl(editingEvent.imagen_referencial || '');
      setTermsAccepted(true);
    } else {
      resetForm();
      setEventCat(defaultEventCategory);
    }
  }, [open, mode, editingEvent, defaultEventCategory]);

  const filteredMunicipios = useMemo(() => {
    const targetEstadoId = mode === 'evento' ? estadoId : catalog.fair.estado_id;
    if (!targetEstadoId) return catalog.municipios;
    return catalog.municipios.filter((m) => m.estado_id === targetEstadoId);
  }, [catalog.municipios, catalog.fair.estado_id, estadoId, mode]);

  const availableCategories = useMemo(() => {
    if (mode === 'evento') return [];
    return catalog.categories.filter((c) => c.scope === mode || c.scope === 'ambos');
  }, [catalog.categories, mode]);

  const eventCategoryOptions: IconCategoryOption[] = useMemo(() => {
    if (eventCat === 'deportivo') {
      return catalog.deporteCategories.map((d) => ({
        value: d.categoria_deportes,
        label: d.categoria_deportes,
        icon: d.icono_categoria,
      }));
    }
    return catalog.espectaculoCategories.map((e) => ({
      value: e.categoria_espectaculos,
      label: e.categoria_espectaculos,
      icon: e.icono_espectaculos,
    }));
  }, [eventCat, catalog.deporteCategories, catalog.espectaculoCategories]);

  if (!open) return null;

  const selectedCatObj =
    availableCategories.find((c) => c.id === categoryId) || availableCategories[0];

  const modalTitle =
    editingEvent && mode === 'evento'
      ? t.editEventTitle
      : mode === 'stand'
      ? t.registerStandTitle
      : mode === 'aliado'
      ? t.registerAliadoTitle
      : t.registerEventTitle;

  const ModeIcon = mode === 'stand' ? Store : mode === 'aliado' ? Handshake : Calendar;

  const handleImageUpload = async (
    e: ChangeEvent<HTMLInputElement>,
    target: 'logo' | 'ref'
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (target === 'logo') setUploadingLogo(true);
    else setUploadingRef(true);
    try {
      const url = await uploadMediaImage(file, mode);
      if (target === 'logo') setLogoUrl(url);
      else setRefImageUrl(url);
    } finally {
      if (target === 'logo') setUploadingLogo(false);
      else setUploadingRef(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!termsAccepted) {
      setErrorMsg(t.termsAcceptLabel);
      return;
    }
    if (!name.trim()) return;
    if (mode === 'evento' && startsAt && endsAt && new Date(endsAt) < new Date(startsAt)) {
      setErrorMsg('La fecha y hora de fin debe ser posterior al inicio.');
      return;
    }

    setSubmitting(true);
    const broncePlan = catalog.plans.find((p) => p.slug === 'bronce') || catalog.plans[0];
    const nowIso = new Date().toISOString();
    const creatorUuid = getOrCreateVisitorUuid();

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
          email: correoCta.trim() || undefined,
          social_1: instagramCta.trim() || undefined,
          instagram_cta: instagramCta.trim() || null,
          tiktok_cta: tiktokCta.trim() || null,
          pagina_cta: paginaCta.trim() || null,
          correo_cta: correoCta.trim() || null,
          logo_url: logoUrl.trim() || null,
          imagen_referencial: refImageUrl.trim() || null,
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
              instagram_cta: newStand.instagram_cta,
              tiktok_cta: newStand.tiktok_cta,
              pagina_cta: newStand.pagina_cta,
              correo_cta: newStand.correo_cta,
              logo_url: newStand.logo_url,
              imagen_referencial: newStand.imagen_referencial,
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
      } else if (mode === 'aliado') {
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
          email: correoCta.trim() || null,
          red_social: instagramCta.trim() || null,
          instagram_cta: instagramCta.trim() || null,
          tiktok_cta: tiktokCta.trim() || null,
          pagina_cta: paginaCta.trim() || null,
          correo_cta: correoCta.trim() || null,
          direccion: address.trim() || null,
          maps_url: mapsUrl.trim() || null,
          horario: schedule.trim() || null,
          logo_url: logoUrl.trim() || null,
          imagen_referencial: refImageUrl.trim() || null,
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
              instagram_cta: newAliado.instagram_cta,
              tiktok_cta: newAliado.tiktok_cta,
              pagina_cta: newAliado.pagina_cta,
              correo_cta: newAliado.correo_cta,
              direccion: newAliado.direccion,
              maps_url: newAliado.maps_url,
              horario: newAliado.horario,
              logo_url: newAliado.logo_url,
              imagen_referencial: newAliado.imagen_referencial,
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
      } else if (editingEvent) {
        const startsAtIso = startsAt ? new Date(startsAt).toISOString() : editingEvent.starts_at;
        const endsAtIso = endsAt ? new Date(endsAt).toISOString() : null;
        const chosenType = eventType.trim() || eventCategoryOptions[0]?.value || editingEvent.event_type;
        const updatedEvent: FairEvent = {
          ...editingEvent,
          category: eventCat,
          event_type: chosenType,
          tipo_entrada: tipoEntrada,
          name: name.trim(),
          name_i18n: { ...editingEvent.name_i18n, es: name.trim() },
          summary: summary.trim(),
          summary_i18n: { ...editingEvent.summary_i18n, es: summary.trim() },
          starts_at: startsAtIso,
          ends_at: endsAtIso,
          estado_id: estadoId || null,
          municipio_id: municipioId || null,
          location_detail: address.trim() || catalog.fair.location_municipality,
          maps_url: mapsUrl.trim() || null,
          whatsapp: whatsapp.trim() || null,
          instagram_cta: instagramCta.trim() || null,
          tiktok_cta: tiktokCta.trim() || null,
          pagina_cta: paginaCta.trim() || null,
          correo_cta: correoCta.trim() || null,
          logo_url: logoUrl.trim() || null,
          imagen_referencial: refImageUrl.trim() || null,
          es_oficial: esOficial,
        };

        if (isSupabaseConfigured && supabase && navigator.onLine && !editingEvent.id.startsWith('local_')) {
          const { data, error } = await supabase
            .from('events')
            .update({
              category: updatedEvent.category,
              event_type: updatedEvent.event_type,
              tipo_entrada: updatedEvent.tipo_entrada,
              name: updatedEvent.name,
              name_i18n: updatedEvent.name_i18n,
              summary: updatedEvent.summary,
              summary_i18n: updatedEvent.summary_i18n,
              starts_at: updatedEvent.starts_at,
              ends_at: updatedEvent.ends_at,
              estado_id: updatedEvent.estado_id,
              municipio_id: updatedEvent.municipio_id,
              location_detail: updatedEvent.location_detail,
              maps_url: updatedEvent.maps_url,
              whatsapp: updatedEvent.whatsapp,
              instagram_cta: updatedEvent.instagram_cta,
              tiktok_cta: updatedEvent.tiktok_cta,
              pagina_cta: updatedEvent.pagina_cta,
              correo_cta: updatedEvent.correo_cta,
              logo_url: updatedEvent.logo_url,
              imagen_referencial: updatedEvent.imagen_referencial,
              es_oficial: updatedEvent.es_oficial,
            })
            .eq('id', editingEvent.id)
            .eq('creator_visitor_uuid', creatorUuid)
            .select('id');

          if (error) throw error;
          if (!data || data.length === 0) {
            throw new Error(
              'No se pudo actualizar el evento en la base de datos (permisos insuficientes o el registro no coincide con tu sesión).'
            );
          }
        }

        onRegistered({
          ...catalog,
          events: catalog.events.map((ev) => (ev.id === updatedEvent.id ? updatedEvent : ev)),
        });
      } else {
        const code = `EVT_${Date.now().toString().slice(-5)}`;
        const startsAtIso = startsAt ? new Date(startsAt).toISOString() : nowIso;
        const endsAtIso = endsAt ? new Date(endsAt).toISOString() : null;
        const chosenType = eventType.trim() || eventCategoryOptions[0]?.value || 'General';
        const newEvent: FairEvent = {
          id: `local_${code}`,
          fair_id: catalog.fair.id,
          venue_id: catalog.venues[0]?.id || '',
          code,
          category: eventCat,
          event_type: chosenType,
          tipo_entrada: tipoEntrada,
          name: name.trim(),
          name_i18n: { es: name.trim() },
          summary: summary.trim(),
          summary_i18n: { es: summary.trim() },
          starts_at: startsAtIso,
          ends_at: endsAtIso,
          estado_id: estadoId || null,
          municipio_id: municipioId || null,
          location_detail: address.trim() || catalog.fair.location_municipality,
          maps_url: mapsUrl.trim() || null,
          whatsapp: whatsapp.trim() || null,
          instagram_cta: instagramCta.trim() || null,
          tiktok_cta: tiktokCta.trim() || null,
          pagina_cta: paginaCta.trim() || null,
          correo_cta: correoCta.trim() || null,
          es_oficial: esOficial,
          approval_status: 'pendiente',
          creator_visitor_uuid: creatorUuid,
          logo_url: logoUrl.trim() || null,
          imagen_referencial: refImageUrl.trim() || null,
        };

        if (isSupabaseConfigured && supabase && navigator.onLine) {
          const { data, error } = await supabase
            .from('events')
            .insert({
              fair_id: newEvent.fair_id,
              venue_id: newEvent.venue_id || null,
              code: newEvent.code,
              category: newEvent.category,
              event_type: newEvent.event_type,
              tipo_entrada: newEvent.tipo_entrada,
              name: newEvent.name,
              summary: newEvent.summary,
              starts_at: newEvent.starts_at,
              ends_at: newEvent.ends_at,
              estado_id: newEvent.estado_id,
              municipio_id: newEvent.municipio_id,
              location_detail: newEvent.location_detail,
              maps_url: newEvent.maps_url,
              whatsapp: newEvent.whatsapp,
              instagram_cta: newEvent.instagram_cta,
              tiktok_cta: newEvent.tiktok_cta,
              pagina_cta: newEvent.pagina_cta,
              correo_cta: newEvent.correo_cta,
              es_oficial: esOficial,
              approval_status: 'pendiente',
              creator_visitor_uuid: creatorUuid,
              logo_url: newEvent.logo_url,
              imagen_referencial: newEvent.imagen_referencial,
              terms_accepted: true,
              terms_accepted_at: nowIso,
              terms_version: 'v1.0',
            })
            .select()
            .single();

          if (error) throw error;
          if (data) newEvent.id = data.id;
        }

        onRegistered({ ...catalog, events: [newEvent, ...catalog.events] });
      }

      if (!editingEvent) {
        resetForm();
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
        <div className="flex items-start justify-between gap-2 border-b border-slate-200/70 pb-4">
          <div className="flex items-center gap-2.5">
            <div
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl"
              style={{
                backgroundColor: catalog.fair.theme_secondary,
                color: catalog.fair.theme_primary,
              }}
            >
              <ModeIcon className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-2xl font-black italic uppercase leading-none text-slate-900">
                {modalTitle}
              </h2>
              <p className="mt-0.5 text-[11px] text-slate-500">{t.selfRegisterSubtitle}</p>
            </div>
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
            <p className="mt-3 text-sm font-extrabold text-emerald-900">
              {editingEvent ? t.eventUpdatedSuccess : t.registerSuccess}
            </p>
            <div className="mt-4 flex gap-2">
              {!editingEvent && (
                <button
                  type="button"
                  onClick={() => {
                    resetForm();
                    setSuccess(false);
                  }}
                  className="flex-1 rounded-2xl py-3 text-xs font-black uppercase shadow-sm active:scale-95"
                  style={{
                    backgroundColor: catalog.fair.theme_secondary,
                    color: catalog.fair.theme_primary,
                  }}
                >
                  {t.registerAddAnother}
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className="flex-1 rounded-2xl bg-emerald-500 py-3 text-xs font-black uppercase text-white shadow-sm transition hover:bg-emerald-600 active:scale-95"
              >
                {t.close}
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={(e) => void handleSubmit(e)} className="mt-4 space-y-3">
            {mode !== 'evento' && (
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
            )}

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

            {mode === 'evento' && (
              <div className="space-y-2.5">
                <select
                  value={eventCat}
                  onChange={(e) => {
                    setEventCat(e.target.value as typeof eventCat);
                    setEventType('');
                  }}
                  className="w-full rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-bold text-slate-800"
                >
                  <option value="artistico">{t.catArtsBtn}</option>
                  <option value="deportivo">{t.catSportsBtn}</option>
                  <option value="cultural">{t.catCultural}</option>
                </select>

                <IconCategoryDropdown
                  options={eventCategoryOptions}
                  value={eventType || eventCategoryOptions[0]?.value || ''}
                  onChange={setEventType}
                />

                <div>
                  <label className="mb-1 block px-1 text-[10px] font-bold uppercase text-slate-500">
                    Tipo de Entrada *
                  </label>
                  <select
                    required
                    value={tipoEntrada}
                    onChange={(e) => setTipoEntrada(e.target.value as EventEntryType)}
                    className="w-full rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-bold text-slate-800"
                  >
                    {EVENT_ENTRY_TYPES.map((entry) => (
                      <option key={entry} value={entry}>
                        {entry}
                      </option>
                    ))}
                  </select>
                </div>

                <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5">
                  <input
                    type="checkbox"
                    checked={esOficial}
                    onChange={(e) => setEsOficial(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                  />
                  <div className="min-w-0">
                    <span className="block text-xs font-bold text-slate-800">
                      {t.isOfficialLabel}
                    </span>
                    <span className="block text-[10px] text-slate-500">
                      {t.isOfficialHint}
                    </span>
                  </div>
                </label>
              </div>
            )}

            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={mode === 'evento' ? 'Nombre del evento *' : 'Nombre comercial *'}
              className="w-full rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs"
            />

            {mode === 'evento' && (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block px-1 text-[10px] font-bold uppercase text-slate-500">
                    Inicio *
                  </label>
                  <input
                    type="datetime-local"
                    required
                    value={startsAt}
                    onChange={(e) => setStartsAt(e.target.value)}
                    className="w-full rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700"
                  />
                </div>
                <div>
                  <label className="mb-1 block px-1 text-[10px] font-bold uppercase text-slate-500">
                    Fin (opcional · varios días)
                  </label>
                  <input
                    type="datetime-local"
                    value={endsAt}
                    onChange={(e) => setEndsAt(e.target.value)}
                    className="w-full rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700"
                  />
                </div>
              </div>
            )}

            <textarea
              rows={2}
              required
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Descripción breve *"
              className="w-full rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs"
            />

            <input
              type="tel"
              required
              value={whatsapp}
              onChange={(e) => setWhatsapp(e.target.value)}
              placeholder="WhatsApp (58414...) *"
              className="w-full rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs"
            />

            {/* Identidad en Internet (4 líneas separadas) */}
            <div className="space-y-2 rounded-2xl border border-slate-200/80 bg-white/80 p-3">
              <p className="text-[11px] font-black uppercase tracking-wider text-slate-600">
                Identidad en Internet
              </p>
              <input
                type="text"
                required
                value={instagramCta}
                onChange={(e) => setInstagramCta(e.target.value)}
                placeholder="Instagram (obligatorio · @usuario o URL) *"
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs"
              />
              <input
                type="text"
                value={tiktokCta}
                onChange={(e) => setTiktokCta(e.target.value)}
                placeholder="TikTok (opcional · @usuario o URL)"
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs"
              />
              <input
                type="text"
                value={paginaCta}
                onChange={(e) => setPaginaCta(e.target.value)}
                placeholder="Página web (opcional · https://...)"
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs"
              />
              <input
                type="email"
                required
                value={correoCta}
                onChange={(e) => setCorreoCta(e.target.value)}
                placeholder="Correo electrónico (obligatorio) *"
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs"
              />
            </div>

            {mode === 'evento' && catalog.estados.length > 0 && (
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={estadoId}
                  onChange={(e) => {
                    const nextEstado = e.target.value;
                    setEstadoId(nextEstado);
                    const firstMun = catalog.municipios.find((m) => m.estado_id === nextEstado);
                    setMunicipioId(firstMun?.id || '');
                  }}
                  className="rounded-2xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-bold text-slate-800"
                >
                  <option value="">Estado *</option>
                  {catalog.estados.map((est) => (
                    <option key={est.id} value={est.id}>
                      {est.name}
                    </option>
                  ))}
                </select>
                <select
                  value={municipioId}
                  onChange={(e) => setMunicipioId(e.target.value)}
                  className="rounded-2xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-bold text-slate-800"
                >
                  <option value="">Municipio</option>
                  {filteredMunicipios.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {mode === 'aliado' && filteredMunicipios.length > 0 && (
              <select
                value={municipioId}
                onChange={(e) => setMunicipioId(e.target.value)}
                className="w-full rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-bold text-slate-800"
              >
                <option value="">Selecciona municipio ({catalog.fair.location_state})</option>
                {filteredMunicipios.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
            )}

            {(mode === 'aliado' || mode === 'evento') && (
              <>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder={mode === 'evento' ? 'Lugar / Dirección del evento' : 'Dirección física'}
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

            {/* Logo URL / Upload + 16:9 Referential Image with Thumbnails */}
            <div className="space-y-2 rounded-2xl border border-slate-200 bg-white p-3">
              <p className="text-[11px] font-bold text-slate-700">{t.logoUrlLabel}</p>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={logoUrl}
                  onChange={(e) => setLogoUrl(e.target.value)}
                  placeholder="https://..."
                  className="flex-1 rounded-xl border border-slate-200 bg-[#FAF8F5] px-3 py-2 text-xs"
                />
                <label className="flex cursor-pointer items-center gap-1 rounded-xl bg-emerald-500 px-3 py-2 text-[11px] font-bold text-white shadow-xs transition hover:bg-emerald-600 active:scale-95">
                  <ImagePlus className="h-3.5 w-3.5" />
                  <span>{uploadingLogo ? '...' : 'Subir'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => void handleImageUpload(e, 'logo')}
                  />
                </label>
              </div>
              {logoUrl.trim() && (
                <div className="flex items-center gap-2 pt-1">
                  <img
                    src={logoUrl}
                    alt="Logo preview"
                    className="h-14 w-14 rounded-xl border border-slate-200 bg-[#FAF8F5] object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => setLogoUrl('')}
                    className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2 py-1 text-[10px] font-bold text-slate-600 hover:bg-slate-200"
                  >
                    <X className="h-3 w-3" />
                    Quitar
                  </button>
                </div>
              )}

              <p className="pt-1 text-[11px] font-bold text-slate-700">{t.refImageUrlLabel} (16:9)</p>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={refImageUrl}
                  onChange={(e) => setRefImageUrl(e.target.value)}
                  placeholder="https://..."
                  className="flex-1 rounded-xl border border-slate-200 bg-[#FAF8F5] px-3 py-2 text-xs"
                />
                <label className="flex cursor-pointer items-center gap-1 rounded-xl bg-emerald-500 px-3 py-2 text-[11px] font-bold text-white shadow-xs transition hover:bg-emerald-600 active:scale-95">
                  <ImagePlus className="h-3.5 w-3.5" />
                  <span>{uploadingRef ? '...' : 'Subir'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => void handleImageUpload(e, 'ref')}
                  />
                </label>
              </div>
              {refImageUrl.trim() && (
                <div className="space-y-1.5 pt-1">
                  <img
                    src={refImageUrl}
                    alt="Referential preview"
                    className="aspect-video w-full max-w-[240px] rounded-xl border border-slate-200 bg-[#FAF8F5] object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => setRefImageUrl('')}
                    className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2 py-1 text-[10px] font-bold text-slate-600 hover:bg-slate-200"
                  >
                    <X className="h-3 w-3" />
                    Quitar
                  </button>
                </div>
              )}
            </div>

            {/* Terms & Disclaimer Acceptance */}
            {!editingEvent && (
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
            )}

            {errorMsg && <p className="text-xs font-bold text-red-600">{errorMsg}</p>}

            <button
              type="submit"
              disabled={submitting || uploadingLogo || uploadingRef}
              className="w-full rounded-2xl py-3 text-xs font-black uppercase tracking-wider shadow-md active:scale-95 disabled:opacity-60"
              style={{
                backgroundColor: catalog.fair.theme_secondary,
                color: catalog.fair.theme_primary,
              }}
            >
              {submitting ? '...' : t.registerSubmit}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
