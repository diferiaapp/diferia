import { useMemo, useState } from 'react';
import { Clock, MapPin, MessageCircle, Search, Sparkles } from 'lucide-react';
import { TRANSLATIONS, pickI18n } from '../i18n/translations';
import { APP_LOGO_FALLBACK, type FairAliado, type Language } from '../types';

interface AliadosViewProps {
  aliados: FairAliado[];
  lang: Language;
  accentColor: string;
}

const DEFAULT_CATEGORIES = ['Hotel', 'Restaurante', 'Sportbar', 'Café'];

export function AliadosView({ aliados, lang, accentColor }: AliadosViewProps) {
  const t = TRANSLATIONS[lang];
  const [selectedCat, setSelectedCat] = useState<string>('all');
  const [query, setQuery] = useState('');

  const categories = useMemo(() => {
    const dynamic = aliados.map((a) => a.categoria).filter(Boolean);
    return Array.from(new Set([...DEFAULT_CATEGORIES, ...dynamic]));
  }, [aliados]);

  const filtered = useMemo(() => {
    const q = query.toLowerCase();
    return aliados.filter((a) => {
      const catOk = selectedCat === 'all' || a.categoria.toLowerCase() === selectedCat.toLowerCase();
      const qOk =
        !q ||
        a.nombre.toLowerCase().includes(q) ||
        a.categoria.toLowerCase().includes(q) ||
        a.resumen.toLowerCase().includes(q);
      return catOk && qOk;
    });
  }, [aliados, selectedCat, query]);

  return (
    <div className="space-y-4">
      <div>
        <h2 className="font-display text-3xl font-black italic uppercase text-[#1a2b4b]">
          {t.aliadosTitle}
        </h2>
        <p className="text-xs text-slate-500">{t.aliadosSubtitle}</p>
      </div>

      <div className="relative">
        <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t.searchPlaceholder}
          className="w-full rounded-2xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-xs font-medium outline-none focus:border-slate-900"
        />
      </div>

      <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setSelectedCat('all')}
          className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold ${
            selectedCat === 'all' ? 'bg-slate-900 text-white' : 'bg-white text-slate-600 shadow-xs'
          }`}
        >
          {t.allCategories}
        </button>
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setSelectedCat(cat)}
            className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold ${
              selectedCat === cat ? 'text-white' : 'bg-white text-slate-600 shadow-xs'
            }`}
            style={selectedCat === cat ? { backgroundColor: accentColor } : undefined}
          >
            {cat}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-[2rem] border border-dashed border-slate-300 bg-white p-8 text-center text-xs text-slate-500">
          No hay aliados registrados en esta categoría aún.
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((item) => (
            <div
              key={item.id}
              className="rounded-[2rem] border border-slate-200/70 bg-white p-4 shadow-sm"
            >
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
                  <div className="flex items-center gap-2">
                    <span
                      className="rounded-full px-2 py-0.5 text-[10px] font-black uppercase text-white"
                      style={{ backgroundColor: accentColor }}
                    >
                      {item.categoria}
                    </span>
                    <span className="text-[10px] font-bold uppercase text-slate-400">
                      {item.tipo}
                    </span>
                  </div>
                  <h3 className="font-display mt-1 truncate text-xl font-black italic uppercase text-slate-900">
                    {item.nombre}
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-600">
                    {pickI18n(item.resumen, item.resumen_i18n, lang)}
                  </p>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-[11px] text-slate-500">
                <div className="space-y-0.5">
                  {item.direccion && (
                    <p className="flex items-center gap-1 font-medium">
                      <MapPin className="h-3 w-3 text-[#B91F1C]" />
                      {item.direccion}
                    </p>
                  )}
                  {item.horario && (
                    <p className="flex items-center gap-1 font-medium">
                      <Clock className="h-3 w-3" />
                      {item.horario}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  {item.di_guiski_url && (
                    <a
                      href={item.di_guiski_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1 rounded-xl bg-slate-900 px-3 py-1.5 text-[11px] font-bold text-white"
                    >
                      <Sparkles className="h-3 w-3" />
                      Di Guiski
                    </a>
                  )}
                  {item.whatsapp && (
                    <a
                      href={`https://wa.me/${item.whatsapp.replace(/\D/g, '')}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-1.5 text-[11px] font-bold text-white"
                    >
                      <MessageCircle className="h-3 w-3" />
                      WhatsApp
                    </a>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
