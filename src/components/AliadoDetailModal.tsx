import {
  Clock,
  ExternalLink,
  Globe,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Sparkles,
  X,
} from 'lucide-react';
import { TRANSLATIONS, pickI18n } from '../i18n/translations';
import {
  APP_LOGO_FALLBACK,
  type Fair,
  type FairAliado,
  type Language,
  type Plan,
  type Sponsor,
} from '../types';

interface AliadoDetailModalProps {
  aliado: FairAliado | null;
  fair: Fair;
  plans: Plan[];
  sponsors: Sponsor[];
  lang: Language;
  onClose: () => void;
}

export function buildGoogleMapsUrl(aliado: FairAliado, fair: Fair): string | null {
  if (aliado.maps_url) return aliado.maps_url;
  if (!aliado.direccion) return null;
  const query = `${aliado.nombre}, ${aliado.direccion}, ${fair.location_municipality}, ${fair.location_state}, Venezuela`;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

export function AliadoDetailModal({
  aliado,
  fair,
  plans,
  sponsors,
  lang,
  onClose,
}: AliadoDetailModalProps) {
  if (!aliado) return null;
  const t = TRANSLATIONS[lang];
  const mapsUrl = buildGoogleMapsUrl(aliado, fair);

  const aliadoPlan = plans.find((p) => p.id === aliado.plan_id || p.slug === aliado.plan_slug);
  const canShowSponsor = Boolean(aliadoPlan?.allow_sponsor_banner);
  const sponsor = canShowSponsor && aliado.sponsor_id
    ? sponsors.find((s) => s.id === aliado.sponsor_id)
    : undefined;

  const whatsappUrl = aliado.whatsapp
    ? `https://wa.me/${aliado.whatsapp.replace(/\D/g, '')}?text=${encodeURIComponent(
        `Hola ${aliado.nombre}, te contacto desde ¡Di Feria! (${fair.code}).`
      )}`
    : null;

  const socialUrl = aliado.red_social
    ? aliado.red_social.startsWith('http')
      ? aliado.red_social
      : `https://instagram.com/${aliado.red_social.replace(/^@/, '')}`
    : null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/65 backdrop-blur-sm sm:items-center sm:p-4">
      <div className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-t-[2.5rem] bg-[#FAF8F5] p-6 shadow-2xl sm:rounded-[2.5rem]">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <img
              src={aliado.logo_url || aliado.poster_url || APP_LOGO_FALLBACK}
              alt={aliado.nombre}
              onError={(e) => {
                e.currentTarget.src = APP_LOGO_FALLBACK;
              }}
              className="h-16 w-16 shrink-0 rounded-2xl border border-slate-200 bg-white object-cover shadow-xs"
            />
            <div>
              <div className="flex flex-wrap items-center gap-1.5">
                <span
                  className="rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider"
                  style={{ backgroundColor: fair.theme_secondary, color: fair.theme_primary }}
                >
                  {aliado.categoria}
                </span>
                {aliado.approval_status === 'pendiente' && (
                  <span className="rounded-full bg-red-100 px-2.5 py-0.5 text-[10px] font-black uppercase text-red-700">
                    {t.pendingApprovalBadge}
                  </span>
                )}
              </div>
              <h2 className="font-display mt-1.5 text-2xl font-black italic uppercase leading-tight text-slate-900">
                {aliado.nombre}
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

        {aliado.imagen_referencial && (
          <div className="mt-4 aspect-video w-full overflow-hidden rounded-[1.8rem] border border-slate-200 bg-white shadow-xs">
            <img
              src={aliado.imagen_referencial}
              alt={aliado.nombre}
              onError={(e) => {
                e.currentTarget.style.display = 'none';
              }}
              className="h-full w-full object-cover"
            />
          </div>
        )}

        <p className="mt-4 text-sm leading-relaxed text-slate-700">
          {pickI18n(aliado.resumen, aliado.resumen_i18n, lang)}
        </p>

        <div className="mt-4 space-y-2 rounded-2xl border border-slate-200/80 bg-white p-4 text-xs text-slate-600">
          {aliado.direccion && (
            <p className="flex items-start gap-2 font-medium">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#B91F1C]" />
              <span>{aliado.direccion}</span>
            </p>
          )}
          {aliado.horario && (
            <p className="flex items-center gap-2 font-medium">
              <Clock className="h-4 w-4 shrink-0 text-slate-500" />
              <span>{aliado.horario}</span>
            </p>
          )}
          {aliado.telefono && (
            <a href={`tel:${aliado.telefono}`} className="flex items-center gap-2 font-bold text-slate-800">
              <Phone className="h-4 w-4 shrink-0 text-slate-500" />
              <span>{aliado.telefono}</span>
            </a>
          )}
          {aliado.email && (
            <a href={`mailto:${aliado.email}`} className="flex items-center gap-2 font-bold text-slate-800">
              <Mail className="h-4 w-4 shrink-0 text-slate-500" />
              <span>{aliado.email}</span>
            </a>
          )}
        </div>

        <div className="mt-4 flex flex-col gap-2.5">
          {mapsUrl && (
            <a
              href={mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 rounded-2xl bg-slate-900 px-4 py-3 text-xs font-black uppercase tracking-wider text-white shadow-md transition active:scale-95"
            >
              <MapPin className="h-4 w-4 text-[#EDBBA4]" />
              {t.openInMaps}
            </a>
          )}

          {whatsappUrl && (
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-4 py-3 text-xs font-black uppercase tracking-wider text-white shadow-md transition active:scale-95"
            >
              <MessageCircle className="h-4 w-4" />
              {t.whatsappContact}
            </a>
          )}

          {socialUrl && (
            <a
              href={socialUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-xs font-bold text-slate-800 shadow-2xs transition active:scale-95"
            >
              <Globe className="h-4 w-4" />
              {aliado.red_social}
              <ExternalLink className="h-3.5 w-3.5 text-slate-400" />
            </a>
          )}

          {aliado.di_guiski_url && (
            <a
              href={aliado.di_guiski_url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#B91F1C] to-rose-600 px-4 py-3 text-xs font-black uppercase tracking-wider text-white shadow-lg transition active:scale-95"
            >
              <Sparkles className="h-4 w-4" />
              {t.diGuiskiAction}
            </a>
          )}
        </div>

        {/* Sponsor Banner (Premium paid plans: Silver & Gold) */}
        {sponsor && sponsor.banner_patrocinio && (
          <div className="mt-5 rounded-2xl border border-slate-200 bg-white p-3 shadow-xs">
            <p className="mb-2 text-[10px] font-black uppercase tracking-widest text-slate-400">
              {t.sponsoredBy} {sponsor.name}
            </p>
            {sponsor.website_url ? (
              <a href={sponsor.website_url} target="_blank" rel="noopener noreferrer">
                <img
                  src={sponsor.banner_patrocinio}
                  alt={sponsor.name}
                  className="h-24 w-full rounded-xl object-cover"
                />
              </a>
            ) : (
              <img
                src={sponsor.banner_patrocinio}
                alt={sponsor.name}
                className="h-24 w-full rounded-xl object-cover"
              />
            )}
          </div>
        )}
      </div>
    </div>
  );
}
