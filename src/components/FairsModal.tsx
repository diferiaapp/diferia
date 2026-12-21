import { Calendar, CheckCircle2, Globe, MapPin, X } from 'lucide-react';
import { TRANSLATIONS, pickI18n } from '../i18n/translations';
import type { Fair, Language } from '../types';

interface FairsModalProps {
  open: boolean;
  onClose: () => void;
  fairs: Fair[];
  activeFairId: string;
  onSelectFair: (fair: Fair) => void;
  lang: Language;
}

export function FairsModal({
  open,
  onClose,
  fairs,
  activeFairId,
  onSelectFair,
  lang,
}: FairsModalProps) {
  if (!open) return null;
  const t = TRANSLATIONS[lang];

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-sm sm:items-center sm:p-4">
      <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-t-[2.5rem] bg-white p-6 shadow-2xl sm:rounded-[2.5rem]">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2">
            <Globe className="h-6 w-6 text-[#B91F1C]" />
            <h2 className="font-display text-2xl font-black italic uppercase text-slate-900">
              {t.fairsModalTitle}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full bg-slate-100 p-2 text-slate-600 active:scale-95"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-3 text-xs font-medium text-slate-500">{t.fairsModalSubtitle}</p>

        <div className="mt-4 space-y-3">
          {fairs.map((item) => {
            const isSelected = item.id === activeFairId;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectFair(item);
                  onClose();
                }}
                className={`relative w-full overflow-hidden rounded-[2rem] border p-5 text-left transition active:scale-[0.98] ${
                  isSelected
                    ? 'border-slate-900 shadow-lg'
                    : 'border-slate-200 bg-slate-50 hover:bg-white'
                }`}
                style={
                  isSelected
                    ? { background: `linear-gradient(135deg, ${item.theme_primary}40 0%, #FFFFFF 100%)` }
                    : undefined
                }
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span
                      className="rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase tracking-widest text-white"
                      style={{ backgroundColor: item.theme_secondary }}
                    >
                      {item.code}
                    </span>
                    <span className="flex items-center gap-1 text-[11px] font-bold text-slate-500">
                      <MapPin className="h-3 w-3" />
                      {item.location_municipality}, {item.location_state}
                    </span>
                  </div>
                  {isSelected && <CheckCircle2 className="h-5 w-5 text-emerald-600" />}
                </div>

                <h3 className="font-display mt-2 text-2xl font-black italic uppercase leading-tight text-slate-900">
                  {pickI18n(item.name, item.name_i18n, lang)}
                </h3>
                <p className="mt-1 line-clamp-2 text-xs text-slate-600">
                  {pickI18n(item.summary, item.summary_i18n, lang)}
                </p>

                <div className="mt-3 flex items-center justify-between text-[11px] font-semibold text-slate-400">
                  <span className="flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5" />
                    {item.start_date} → {item.end_date}
                  </span>
                  <div className="flex items-center gap-1">
                    <span
                      className="h-3 w-3 rounded-full border border-white shadow-sm"
                      style={{ backgroundColor: item.theme_primary }}
                    />
                    <span
                      className="h-3 w-3 rounded-full border border-white shadow-sm"
                      style={{ backgroundColor: item.theme_secondary }}
                    />
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
