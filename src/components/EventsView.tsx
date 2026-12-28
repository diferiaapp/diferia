import { useEffect, useMemo, useState } from 'react';
import { Calendar, Lock, MapPin, PlusCircle, Search } from 'lucide-react';
import { TRANSLATIONS, pickI18n } from '../i18n/translations';
import { formatEventDateRange } from '../lib/socialLinks';
import {
  APP_LOGO_FALLBACK,
  type DeporteCategoria,
  type EspectaculoCategoria,
  type Fair,
  type FairEvent,
  type Language,
} from '../types';
import { IconCategoryDropdown, type IconCategoryOption } from './IconCategoryDropdown';

interface EventsViewProps {
  variant: 'deportes' | 'espectaculos' | 'all';
  events: FairEvent[];
  deporteCategories: DeporteCategoria[];
  espectaculoCategories: EspectaculoCategoria[];
  fair: Fair;
  lang: Language;
  requestedSubcategory?: { value: string; seq: number } | null;
  onSelectEvent: (ev: FairEvent) => void;
  onRegisterEvent: (defaultCat: 'artistico' | 'deportivo' | 'cultural') => void;
}

export function EventsView({
  variant,
  events,
  deporteCategories,
  espectaculoCategories,
  fair,
  lang,
  requestedSubcategory,
  onSelectEvent,
  onRegisterEvent,
}: EventsViewProps) {
  const t = TRANSLATIONS[lang];
  const [selectedSubcategory, setSelectedSubcategory] = useState<string>('');
  const [officialFilter, setOfficialFilter] = useState<'all' | 'official' | 'non_official'>('all');
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (requestedSubcategory) {
      setSelectedSubcategory(requestedSubcategory.value);
    }
  }, [requestedSubcategory]);

  const title =
    variant === 'deportes'
      ? t.catSportsBtn
      : variant === 'espectaculos'
      ? t.catArtsBtn
      : t.agendaTitle;

  const categoryOptions: IconCategoryOption[] = useMemo(() => {
    if (variant === 'deportes') {
      return deporteCategories.map((d) => ({
        value: d.categoria_deportes,
        label: d.categoria_deportes,
        icon: d.icono_categoria,
      }));
    }
    if (variant === 'espectaculos') {
      return espectaculoCategories.map((e) => ({
        value: e.categoria_espectaculos,
        label: e.categoria_espectaculos,
        icon: e.icono_espectaculos,
      }));
    }
    return [
      ...deporteCategories.map((d) => ({
        value: d.categoria_deportes,
        label: d.categoria_deportes,
        icon: d.icono_categoria,
      })),
      ...espectaculoCategories.map((e) => ({
        value: e.categoria_espectaculos,
        label: e.categoria_espectaculos,
        icon: e.icono_espectaculos,
      })),
    ];
  }, [variant, deporteCategories, espectaculoCategories]);

  const categoryIconMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const d of deporteCategories) {
      if (d.icono_categoria) map.set(d.categoria_deportes.toLowerCase(), d.icono_categoria);
    }
    for (const e of espectaculoCategories) {
      if (e.icono_espectaculos) map.set(e.categoria_espectaculos.toLowerCase(), e.icono_espectaculos);
    }
    return map;
  }, [deporteCategories, espectaculoCategories]);

  const filtered = useMemo(() => {
    const q = query.toLowerCase();
    return events
      .filter((ev) => {
        const variantOk =
          variant === 'all' ||
          (variant === 'deportes'
            ? ev.category === 'deportivo'
            : ev.category === 'artistico' || ev.category === 'cultural');
        const subOk =
          !selectedSubcategory ||
          ev.event_type.toLowerCase() === selectedSubcategory.toLowerCase();
        const officialOk =
          officialFilter === 'all' ||
          (officialFilter === 'official' ? Boolean(ev.es_oficial) : !ev.es_oficial);
        const qOk =
          !q ||
          ev.name.toLowerCase().includes(q) ||
          ev.event_type.toLowerCase().includes(q) ||
          ev.summary.toLowerCase().includes(q);
        return variantOk && subOk && officialOk && qOk;
      })
      .sort((a, b) => new Date(a.starts_at).getTime() - new Date(b.starts_at).getTime());
  }, [events, variant, selectedSubcategory, officialFilter, query]);

  const disabled = fair.permite_autoregistro === false;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-display text-3xl font-black italic uppercase text-[#1a2b4b]">
          {title}
        </h2>
        <button
          type="button"
          disabled={disabled}
          onClick={() => onRegisterEvent(variant === 'deportes' ? 'deportivo' : 'artistico')}
          title={disabled ? t.autoregistroDisabled : undefined}
          className="flex shrink-0 items-center gap-1 rounded-2xl px-3 py-2 text-[11px] font-black uppercase shadow-sm active:scale-95 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400 disabled:shadow-none"
          style={!disabled ? { backgroundColor: fair.theme_secondary, color: fair.theme_primary } : undefined}
        >
          {disabled ? <Lock className="h-3.5 w-3.5" /> : <PlusCircle className="h-3.5 w-3.5" />}
          {t.registerYourEvent}
        </button>
      </div>

      {/* Category Dropdown with Icons + Official Filter + Search */}
      <div className="space-y-2.5">
        {categoryOptions.length > 0 && (
          <IconCategoryDropdown
            options={categoryOptions}
            value={selectedSubcategory}
            onChange={setSelectedSubcategory}
            allLabel={t.allSubcategories}
          />
        )}

        <div className="no-scrollbar flex gap-2 overflow-x-auto pb-0.5">
          {(
            [
              { id: 'all', label: t.officialFilterAll },
              { id: 'official', label: t.officialFilterOfficial },
              { id: 'non_official', label: t.officialFilterNonOfficial },
            ] as const
          ).map((opt) => {
            const active = officialFilter === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setOfficialFilter(opt.id)}
                className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                  active
                    ? 'shadow-xs'
                    : 'border border-slate-200 bg-white text-slate-600'
                }`}
                style={
                  active
                    ? { backgroundColor: fair.theme_secondary, color: fair.theme_primary }
                    : undefined
                }
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        <div className="relative">
          <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.searchPlaceholder}
            className="w-full rounded-2xl border border-slate-200 bg-white py-2.5 pl-10 pr-3 text-xs font-medium outline-none focus:border-slate-900"
          />
        </div>
      </div>

      <div className="space-y-3">
        {filtered.map((ev) => {
          const catIcon = categoryIconMap.get(ev.event_type.toLowerCase());
          return (
          <div
            key={ev.id}
            role="button"
            tabIndex={0}
            onClick={() => onSelectEvent(ev)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onSelectEvent(ev);
              }
            }}
            className="w-full cursor-pointer overflow-hidden rounded-[2rem] border border-slate-200/70 bg-white text-left shadow-sm transition hover:shadow-md active:scale-[0.99]"
          >
            {/* Referential Image 16:9 on Card (not logo) */}
            <div className="aspect-video w-full bg-[#FAF8F5]">
              <img
                src={ev.imagen_referencial || APP_LOGO_FALLBACK}
                alt={ev.name}
                onError={(e) => {
                  e.currentTarget.src = APP_LOGO_FALLBACK;
                }}
                className="h-full w-full object-cover"
              />
            </div>

            <div className="p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span
                    className="rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase"
                    style={{
                      backgroundColor: fair.theme_secondary,
                      color: fair.theme_primary,
                    }}
                  >
                    {ev.event_type}
                  </span>
                  {ev.tipo_entrada && (
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-black uppercase text-slate-700">
                      {ev.tipo_entrada}
                    </span>
                  )}
                  {ev.es_oficial && (
                    <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-black uppercase text-emerald-800">
                      {t.officialBadge}
                    </span>
                  )}
                  {ev.approval_status === 'pendiente' && (
                    <span className="rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-black uppercase text-red-700">
                      {t.pendingApprovalBadge}
                    </span>
                  )}
                </div>
                {catIcon && (
                  <button
                    type="button"
                    title={ev.event_type}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedSubcategory((prev) =>
                        prev.toLowerCase() === ev.event_type.toLowerCase() ? '' : ev.event_type
                      );
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="shrink-0 rounded-2xl border border-slate-100 bg-[#FAF8F5] p-1 shadow-xs transition hover:scale-105 hover:border-slate-300 active:scale-95"
                  >
                    <img
                      src={catIcon}
                      alt={ev.event_type}
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                      }}
                      className="h-16 w-16 object-contain"
                    />
                  </button>
                )}
              </div>

              <h3 className="font-display mt-2 text-2xl font-black italic uppercase text-slate-900">
                {pickI18n(ev.name, ev.name_i18n, lang)}
              </h3>
              <p className="mt-1 line-clamp-2 text-xs text-slate-600">
                {pickI18n(ev.summary, ev.summary_i18n, lang)}
              </p>

              <a
                href={ev.di_guiski_url || fair.di_guiski_url}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="mt-3 flex w-full items-center justify-center gap-2.5 rounded-2xl border px-3.5 py-2.5 text-[11px] font-black uppercase tracking-wide text-slate-900 shadow-sm backdrop-blur-md transition hover:scale-[1.01] active:scale-95"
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

              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <p className="flex items-center gap-1 font-bold text-slate-500">
                  <MapPin className="h-3.5 w-3.5 shrink-0 text-[#B91F1C]" />
                  <span>{ev.location_detail}</span>
                </p>
                <span className="flex items-center gap-1 font-semibold text-slate-400">
                  <Calendar className="h-3.5 w-3.5 shrink-0" />
                  {formatEventDateRange(ev.starts_at, ev.ends_at)}
                </span>
              </div>
            </div>
          </div>
          );
        })}
      </div>
    </div>
  );
}
