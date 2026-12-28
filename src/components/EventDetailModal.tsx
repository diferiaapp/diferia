import { useEffect, useState } from 'react';
import {
  Calendar,
  ChevronDown,
  Instagram,
  MapPin,
  MessageCircle,
  Pencil,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { TRANSLATIONS, pickI18n } from '../i18n/translations';
import { getOrCreateVisitorUuid } from '../lib/offlineDb';
import {
  formatEventDateRange,
  normalizeInstagramUrl,
  normalizeWhatsAppUrl,
} from '../lib/socialLinks';
import {
  APP_LOGO_FALLBACK,
  type DeporteCategoria,
  type EspectaculoCategoria,
  type EstadoVe,
  type Fair,
  type FairEvent,
  type Language,
  type MunicipioVe,
} from '../types';
import { InternetIdentityLinks } from './InternetIdentityLinks';

interface EventDetailModalProps {
  event: FairEvent | null;
  fair: Fair;
  deporteCategories?: DeporteCategoria[];
  espectaculoCategories?: EspectaculoCategoria[];
  estados?: EstadoVe[];
  municipios?: MunicipioVe[];
  lang: Language;
  onClose: () => void;
  onSelectCategory?: (eventType: string, category: FairEvent['category']) => void;
  onEdit?: (event: FairEvent) => void;
  onDelete?: (event: FairEvent) => void;
}

export function buildEventMapsUrl(
  event: FairEvent,
  fair: Fair,
  estadoName?: string,
  municipioName?: string
): string | null {
  if (event.maps_url) return event.maps_url;
  if (!event.location_detail) return null;
  const query = `${event.location_detail}, ${municipioName || fair.location_municipality}, ${estadoName || fair.location_state}, Venezuela`;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

export function EventDetailModal({
  event,
  fair,
  deporteCategories = [],
  espectaculoCategories = [],
  estados = [],
  municipios = [],
  lang,
  onClose,
  onSelectCategory,
  onEdit,
  onDelete,
}: EventDetailModalProps) {
  const [contactOpen, setContactOpen] = useState(false);

  useEffect(() => {
    setContactOpen(false);
  }, [event?.id]);

  if (!event) return null;
  const t = TRANSLATIONS[lang];
  const estadoName = estados.find((e) => e.id === event.estado_id)?.name;
  const municipioName = municipios.find((m) => m.id === event.municipio_id)?.name;
  const geoSuffix = [municipioName, estadoName].filter(Boolean).join(', ');
  const mapsUrl = buildEventMapsUrl(event, fair, estadoName, municipioName);
  const instagramUrl = normalizeInstagramUrl(event.instagram_cta);
  const whatsappUrl = normalizeWhatsAppUrl(
    event.whatsapp,
    `Hola, te contacto por el evento ${event.name} en ¡Di Feria! (${fair.code}).`
  );
  const eventTypeKey = event.event_type.toLowerCase();
  const catIcon =
    deporteCategories.find((d) => d.categoria_deportes.toLowerCase() === eventTypeKey)
      ?.icono_categoria ||
    espectaculoCategories.find((e) => e.categoria_espectaculos.toLowerCase() === eventTypeKey)
      ?.icono_espectaculos;
  const currentUuid = getOrCreateVisitorUuid();
  const isCreator = Boolean(event.creator_visitor_uuid && event.creator_visitor_uuid === currentUuid);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/65 backdrop-blur-sm sm:items-center sm:p-4">
      <div className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-t-[2.5rem] bg-[#FAF8F5] p-6 shadow-2xl sm:rounded-[2.5rem]">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <img
              src={event.logo_url || APP_LOGO_FALLBACK}
              alt={event.name}
              onError={(e) => {
                e.currentTarget.src = APP_LOGO_FALLBACK;
              }}
              className="h-14 w-14 shrink-0 rounded-2xl border border-slate-200 bg-white object-cover shadow-xs"
            />
            <div>
              <div className="flex flex-wrap items-center gap-1.5">
                <span
                  className="rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider"
                  style={{ backgroundColor: fair.theme_secondary, color: fair.theme_primary }}
                >
                  {event.event_type}
                </span>
                {event.tipo_entrada && (
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-black uppercase text-slate-700">
                    {event.tipo_entrada}
                  </span>
                )}
                {event.es_oficial && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-black uppercase text-emerald-800">
                    <ShieldCheck className="h-3 w-3" />
                    {t.officialBadge}
                  </span>
                )}
                {event.approval_status === 'pendiente' && (
                  <span className="rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-black uppercase text-red-700">
                    {t.pendingApprovalBadge}
                  </span>
                )}
              </div>
              <h2 className="font-display mt-1.5 text-2xl font-black italic uppercase leading-tight text-slate-900">
                {pickI18n(event.name, event.name_i18n, lang)}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-full bg-white p-2 text-slate-600 shadow-xs active:scale-95"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Both Logo (above) and 16:9 Referential Image (here) + Activity Icon */}
        <div className="relative mt-4 aspect-video w-full overflow-hidden rounded-[1.8rem] border border-slate-200 bg-white shadow-xs">
          <img
            src={event.imagen_referencial || event.logo_url || APP_LOGO_FALLBACK}
            alt={event.name}
            onError={(e) => {
              e.currentTarget.src = APP_LOGO_FALLBACK;
            }}
            className="h-full w-full object-cover"
          />
          {catIcon && (
            <button
              type="button"
              title={event.event_type}
              onClick={() => {
                if (onSelectCategory) {
                  onSelectCategory(event.event_type, event.category);
                  onClose();
                }
              }}
              className="absolute right-3 top-3 rounded-2xl border border-white/80 bg-white/90 p-1 shadow-md backdrop-blur-sm transition hover:scale-105 active:scale-95"
            >
              <img
                src={catIcon}
                alt={event.event_type}
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                }}
                className="h-12 w-12 object-contain"
              />
            </button>
          )}
        </div>

        <p className="mt-4 text-sm leading-relaxed text-slate-700">
          {pickI18n(event.summary, event.summary_i18n, lang)}
        </p>

        <div className="mt-4 space-y-2 rounded-2xl border border-slate-200/80 bg-white p-4 text-xs text-slate-600">
          <p className="flex items-center gap-2 font-bold text-slate-800">
            <Calendar className="h-4 w-4 shrink-0 text-slate-500" />
            <span>{formatEventDateRange(event.starts_at, event.ends_at)}</span>
          </p>
          {(event.location_detail || geoSuffix) && (
            <p className="flex items-start gap-2 font-medium">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#B91F1C]" />
              <span>
                {[event.location_detail, geoSuffix].filter(Boolean).join(' · ')}
              </span>
            </p>
          )}
        </div>

        <div className="mt-4 space-y-2.5">
          {/* 7.1) Primer botón: Enlace a Di Guiski */}
          <a
            href={event.di_guiski_url || fair.di_guiski_url}
            target="_blank"
            rel="noopener noreferrer"
            className="flex w-full items-center justify-center gap-2.5 rounded-2xl border px-4 py-3 text-xs font-black uppercase tracking-wide text-slate-900 shadow-sm backdrop-blur-md transition hover:scale-[1.01] active:scale-95"
            style={{
              background: `linear-gradient(135deg, rgba(255,255,255,0.78), ${fair.theme_secondary}38)`,
              borderColor: `${fair.theme_secondary}95`,
            }}
          >
            <img
              src="/LOGOS/di-guiski-logo.png"
              alt="Di Guiski"
              className="h-7 w-7 shrink-0 rounded-lg bg-white/95 object-contain p-0.5 shadow-2xs"
            />
            <span>{t.activateEventMetaverse}</span>
          </a>

          {/* 7.2) Misma línea: Instagram y Ver en el Mapa */}
          {(instagramUrl || mapsUrl) && (
            <div className="grid grid-cols-2 gap-2">
              {instagramUrl && (
                <a
                  href={instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-2 rounded-2xl border border-pink-200 bg-pink-50/80 px-3 py-3 text-xs font-black uppercase tracking-wider text-pink-900 shadow-xs transition hover:bg-pink-100 active:scale-95"
                >
                  <Instagram className="h-4 w-4 shrink-0 text-pink-600" />
                  <span>Instagram</span>
                </a>
              )}
              {mapsUrl && (
                <a
                  href={mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50/80 px-3 py-3 text-xs font-black uppercase tracking-wider text-emerald-900 shadow-xs transition hover:bg-emerald-100 active:scale-95"
                >
                  <MapPin className="h-4 w-4 shrink-0 text-emerald-600" />
                  <span>{t.viewOnMap}</span>
                </a>
              )}
            </div>
          )}

          {/* 7.3) Sección demarcada y desplegable: Contactar al Evento */}
          {(whatsappUrl || event.correo_cta || event.tiktok_cta || event.pagina_cta) && (
            <div className="rounded-2xl border border-slate-200/90 bg-white/90 shadow-xs">
              <button
                type="button"
                onClick={() => setContactOpen((prev) => !prev)}
                className="flex w-full items-center justify-between px-4 py-3 text-left"
              >
                <span className="text-xs font-black uppercase tracking-widest text-slate-700">
                  {t.contactEventTitle}
                </span>
                <ChevronDown
                  className={`h-4 w-4 text-slate-500 transition-transform duration-200 ${
                    contactOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {contactOpen && (
                <div className="space-y-2.5 border-t border-slate-200/70 px-3.5 pb-3.5 pt-3">
                  {whatsappUrl && (
                    <a
                      href={whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-4 py-3 text-xs font-black uppercase tracking-wider text-white shadow-md transition hover:bg-emerald-700 active:scale-95"
                    >
                      <MessageCircle className="h-4 w-4" />
                      {t.whatsappContact}
                    </a>
                  )}

                  <InternetIdentityLinks
                    tiktok={event.tiktok_cta}
                    web={event.pagina_cta}
                    email={event.correo_cta}
                    hideInstagram
                  />
                </div>
              )}
            </div>
          )}

          {isCreator && (onEdit || onDelete) && (
            <div className="grid grid-cols-2 gap-2">
              {onEdit && (
                <button
                  type="button"
                  onClick={() => onEdit(event)}
                  className="flex items-center justify-center gap-1.5 rounded-2xl bg-emerald-500 py-3 text-xs font-black uppercase text-white shadow-sm transition hover:bg-emerald-600 active:scale-95"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  {t.editEventBtn}
                </button>
              )}
              {onDelete && (
                <button
                  type="button"
                  onClick={() => onDelete(event)}
                  className="flex items-center justify-center gap-1.5 rounded-2xl bg-red-600 py-3 text-xs font-black uppercase text-white active:scale-95"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  {t.deleteEventBtn}
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
