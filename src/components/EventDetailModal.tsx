import { Calendar, MapPin, MessageCircle, Pencil, ShieldCheck, Trash2, X } from 'lucide-react';
import { TRANSLATIONS, pickI18n } from '../i18n/translations';
import { getOrCreateVisitorUuid } from '../lib/offlineDb';
import { formatEventDateRange, normalizeWhatsAppUrl } from '../lib/socialLinks';
import {
  APP_LOGO_FALLBACK,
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
  estados?: EstadoVe[];
  municipios?: MunicipioVe[];
  lang: Language;
  onClose: () => void;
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
  estados = [],
  municipios = [],
  lang,
  onClose,
  onEdit,
  onDelete,
}: EventDetailModalProps) {
  if (!event) return null;
  const t = TRANSLATIONS[lang];
  const estadoName = estados.find((e) => e.id === event.estado_id)?.name;
  const municipioName = municipios.find((m) => m.id === event.municipio_id)?.name;
  const geoSuffix = [municipioName, estadoName].filter(Boolean).join(', ');
  const mapsUrl = buildEventMapsUrl(event, fair, estadoName, municipioName);
  const whatsappUrl = normalizeWhatsAppUrl(
    event.whatsapp,
    `Hola, te contacto por el evento ${event.name} en ¡Di Feria! (${fair.code}).`
  );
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

        {/* Both Logo (above) and 16:9 Referential Image (here) */}
        <div className="mt-4 aspect-video w-full overflow-hidden rounded-[1.8rem] border border-slate-200 bg-white shadow-xs">
          <img
            src={event.imagen_referencial || event.logo_url || APP_LOGO_FALLBACK}
            alt={event.name}
            onError={(e) => {
              e.currentTarget.src = APP_LOGO_FALLBACK;
            }}
            className="h-full w-full object-cover"
          />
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
            instagram={event.instagram_cta}
            tiktok={event.tiktok_cta}
            web={event.pagina_cta}
            email={event.correo_cta}
          />

          {mapsUrl && (
            <a
              href={mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex w-full items-center justify-center gap-2 rounded-2xl px-4 py-3 text-xs font-black uppercase tracking-wider shadow-md transition active:scale-95"
              style={{ backgroundColor: fair.theme_secondary, color: fair.theme_primary }}
            >
              <MapPin className="h-4 w-4" />
              {t.openInMaps}
            </a>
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
