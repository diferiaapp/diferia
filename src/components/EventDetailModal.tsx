import { Calendar, MapPin, ShieldCheck, X } from 'lucide-react';
import { TRANSLATIONS, pickI18n } from '../i18n/translations';
import { APP_LOGO_FALLBACK, type Fair, type FairEvent, type Language } from '../types';

interface EventDetailModalProps {
  event: FairEvent | null;
  fair: Fair;
  lang: Language;
  onClose: () => void;
}

export function buildEventMapsUrl(event: FairEvent, fair: Fair): string | null {
  if (event.maps_url) return event.maps_url;
  if (!event.location_detail) return null;
  const query = `${event.location_detail}, ${fair.location_municipality}, ${fair.location_state}, Venezuela`;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

export function EventDetailModal({ event, fair, lang, onClose }: EventDetailModalProps) {
  if (!event) return null;
  const t = TRANSLATIONS[lang];
  const mapsUrl = buildEventMapsUrl(event, fair);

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

        {event.imagen_referencial && (
          <img
            src={event.imagen_referencial}
            alt={event.name}
            onError={(e) => {
              e.currentTarget.style.display = 'none';
            }}
            className="mt-4 h-48 w-full rounded-[1.8rem] border border-slate-200 bg-white object-cover shadow-xs"
          />
        )}

        <p className="mt-4 text-sm leading-relaxed text-slate-700">
          {pickI18n(event.summary, event.summary_i18n, lang)}
        </p>

        <div className="mt-4 space-y-2 rounded-2xl border border-slate-200/80 bg-white p-4 text-xs text-slate-600">
          <p className="flex items-center gap-2 font-bold text-slate-800">
            <Calendar className="h-4 w-4 shrink-0 text-slate-500" />
            <span>
              {new Date(event.starts_at).toLocaleDateString()} ·{' '}
              {new Date(event.starts_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </span>
          </p>
          {event.location_detail && (
            <p className="flex items-start gap-2 font-medium">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#B91F1C]" />
              <span>{event.location_detail}</span>
            </p>
          )}
        </div>

        {mapsUrl && (
          <a
            href={mapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl px-4 py-3 text-xs font-black uppercase tracking-wider shadow-md transition active:scale-95"
            style={{ backgroundColor: fair.theme_secondary, color: fair.theme_primary }}
          >
            <MapPin className="h-4 w-4" />
            {t.openInMaps}
          </a>
        )}
      </div>
    </div>
  );
}
