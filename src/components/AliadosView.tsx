import { useMemo, useState } from 'react';
import { Clock, Lock, MapPin, PlusCircle, Search } from 'lucide-react';
import { TRANSLATIONS, pickI18n } from '../i18n/translations';
import {
  APP_LOGO_FALLBACK,
  type CategoriaProductoServicio,
  type Fair,
  type FairAliado,
  type Language,
  type MunicipioVe,
  type Plan,
  type Sponsor,
} from '../types';
import { buildGoogleMapsUrl } from './AliadoDetailModal';

interface AliadosViewProps {
  aliados: FairAliado[];
  categories: CategoriaProductoServicio[];
  municipios: MunicipioVe[];
  plans: Plan[];
  sponsors: Sponsor[];
  fair: Fair;
  lang: Language;
  onSelectAliado: (aliado: FairAliado) => void;
  onOpenSelfRegister: () => void;
}

export function AliadosView({
  aliados,
  categories,
  municipios,
  plans,
  sponsors,
  fair,
  lang,
  onSelectAliado,
  onOpenSelfRegister,
}: AliadosViewProps) {
  const t = TRANSLATIONS[lang];
  const [selectedCatId, setSelectedCatId] = useState<string>('all');
  const [selectedMunicipioId, setSelectedMunicipioId] = useState<string>('all');
  const [query, setQuery] = useState('');

  const aliadoCategories = useMemo(() => {
    return categories.filter((c) => c.scope === 'aliado' || c.scope === 'ambos');
  }, [categories]);

  // Only municipalities that actually have registered aliados in this fair
  const activeMunicipios = useMemo(() => {
    const munIds = new Set(aliados.map((a) => a.municipio_id).filter(Boolean) as string[]);
    return municipios.filter((m) => munIds.has(m.id));
  }, [aliados, municipios]);

  const filtered = useMemo(() => {
    const q = query.toLowerCase();
    const activeCat = aliadoCategories.find((c) => c.id === selectedCatId);
    return aliados.filter((a) => {
      const catOk =
        selectedCatId === 'all' ||
        a.category_id === selectedCatId ||
        (activeCat && a.categoria.toLowerCase() === activeCat.name.toLowerCase());
      const munOk = selectedMunicipioId === 'all' || a.municipio_id === selectedMunicipioId;
      const qOk =
        !q ||
        a.nombre.toLowerCase().includes(q) ||
        a.categoria.toLowerCase().includes(q) ||
        a.resumen.toLowerCase().includes(q);
      return catOk && munOk && qOk;
    });
  }, [aliados, aliadoCategories, selectedCatId, selectedMunicipioId, query]);

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 className="font-display text-3xl font-black italic uppercase text-[#1a2b4b]">
            {t.aliadosTitle}
          </h2>
          <p className="text-xs text-slate-500">{t.aliadosSubtitle}</p>
        </div>
        <button
          type="button"
          disabled={fair.permite_autoregistro === false}
          onClick={onOpenSelfRegister}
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
          {t.registerFreeBtn}
        </button>
      </div>

      {/* Search bar + Category dropdown on the same line */}
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.searchPlaceholder}
            className="w-full rounded-2xl border border-slate-200 bg-white py-2.5 pl-10 pr-3 text-xs font-medium outline-none focus:border-slate-900"
          />
        </div>
        <select
          value={selectedCatId}
          onChange={(e) => setSelectedCatId(e.target.value)}
          className="max-w-[42%] rounded-2xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-bold text-slate-800 outline-none focus:border-slate-900"
        >
          <option value="all">{t.allCategories}</option>
          {aliadoCategories.map((cat) => (
            <option key={cat.id} value={cat.id}>
              {pickI18n(cat.name, cat.name_i18n, lang)}
            </option>
          ))}
        </select>
      </div>

      {/* Municipality Pills (only municipalities where aliados exist) */}
      {activeMunicipios.length > 0 && (
        <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setSelectedMunicipioId('all')}
            className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold ${
              selectedMunicipioId === 'all'
                ? 'bg-emerald-500 text-white shadow-xs'
                : 'bg-white text-slate-600 shadow-xs'
            }`}
          >
            {t.allMunicipalities}
          </button>
          {activeMunicipios.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setSelectedMunicipioId(m.id)}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold ${
                selectedMunicipioId === m.id
                  ? 'text-white'
                  : 'bg-white text-slate-600 shadow-xs'
              }`}
              style={
                selectedMunicipioId === m.id
                  ? { backgroundColor: fair.theme_secondary, color: fair.theme_primary }
                  : undefined
              }
            >
              {m.name}
            </button>
          ))}
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="rounded-[2rem] border border-dashed border-slate-300 bg-white p-8 text-center text-xs text-slate-500">
          No hay aliados registrados con este filtro aún.
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((item) => {
            const plan = plans.find((p) => p.id === item.plan_id || p.slug === item.plan_slug);
            const sponsor =
              plan?.allow_sponsor_banner && item.sponsor_id
                ? sponsors.find((s) => s.id === item.sponsor_id)
                : undefined;
            const mapsUrl = buildGoogleMapsUrl(item, fair);

            return (
              <div
                key={item.id}
                className="overflow-hidden rounded-[2rem] border border-slate-200/70 bg-white shadow-sm transition hover:shadow-md"
              >
                <button
                  type="button"
                  onClick={() => onSelectAliado(item)}
                  className="w-full p-4 text-left active:scale-[0.99]"
                >
                  {item.imagen_referencial && (
                    <div className="mb-3 aspect-video w-full overflow-hidden rounded-2xl border border-slate-100 bg-[#FAF8F5]">
                      <img
                        src={item.imagen_referencial}
                        alt={item.nombre}
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                        }}
                        className="h-full w-full object-cover"
                      />
                    </div>
                  )}
                  <div className="flex gap-3.5">
                    <img
                      src={item.logo_url || item.poster_url || APP_LOGO_FALLBACK}
                      alt={item.nombre}
                      onError={(e) => {
                        e.currentTarget.src = APP_LOGO_FALLBACK;
                      }}
                      className="h-16 w-16 shrink-0 rounded-2xl border border-slate-100 bg-[#FAF8F5] object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className="rounded-full px-2 py-0.5 text-[10px] font-black uppercase"
                          style={{ backgroundColor: fair.theme_secondary, color: fair.theme_primary }}
                        >
                          {item.categoria}
                        </span>
                        {item.approval_status === 'pendiente' && (
                          <span className="rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-black uppercase text-red-700">
                            {t.pendingApprovalBadge}
                          </span>
                        )}
                      </div>
                      <h3 className="font-display mt-1 truncate text-xl font-black italic uppercase text-slate-900">
                        {item.nombre}
                      </h3>
                      <p className="mt-0.5 line-clamp-2 text-xs text-slate-600">
                        {pickI18n(item.resumen, item.resumen_i18n, lang)}
                      </p>
                    </div>
                  </div>
                </button>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 px-4 py-2.5 text-[11px] text-slate-500">
                  <div className="flex flex-wrap items-center gap-3">
                    {item.horario && (
                      <span className="flex items-center gap-1 font-medium">
                        <Clock className="h-3 w-3" />
                        {item.horario}
                      </span>
                    )}
                    {mapsUrl && (
                      <a
                        href={mapsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-1 font-bold text-slate-800 underline"
                      >
                        <MapPin className="h-3 w-3 text-[#B91F1C]" />
                        Maps
                      </a>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => onSelectAliado(item)}
                    className="font-extrabold text-[#B91F1C]"
                  >
                    {t.readMore} →
                  </button>
                </div>

                {sponsor && sponsor.banner_patrocinio && (
                  <div className="border-t border-slate-100 bg-slate-50 px-4 py-2.5">
                    <p className="mb-1 text-[9px] font-black uppercase tracking-widest text-slate-400">
                      {t.sponsoredBy} {sponsor.name}
                    </p>
                    <img
                      src={sponsor.banner_patrocinio}
                      alt={sponsor.name}
                      className="h-16 w-full rounded-xl object-cover"
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
