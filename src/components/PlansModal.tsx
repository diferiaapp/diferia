import { Check, Crown, X } from 'lucide-react';
import { TRANSLATIONS, pickI18n } from '../i18n/translations';
import type { Language, Plan } from '../types';

interface PlansModalProps {
  open: boolean;
  onClose: () => void;
  plans: Plan[];
  lang: Language;
  accentColor: string;
}

export function PlansModal({ open, onClose, plans, lang, accentColor }: PlansModalProps) {
  if (!open) return null;
  const t = TRANSLATIONS[lang];

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-0 backdrop-blur-sm sm:items-center sm:p-4">
      <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-t-[2.5rem] bg-white p-6 shadow-2xl sm:rounded-[2.5rem]">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2">
            <Crown className="h-6 w-6 text-amber-500" />
            <h2 className="font-display text-2xl font-black italic uppercase text-slate-900">
              {t.plansCardTitle}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full bg-slate-100 p-2 text-slate-600"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-3 text-xs font-medium text-slate-500">{t.plansCardSubtitle}</p>

        <div className="mt-5 space-y-4">
          {plans.map((plan) => {
            const isGold = plan.slug === 'gold';
            return (
              <div
                key={plan.id}
                className={`rounded-[2rem] border p-5 transition ${
                  isGold
                    ? 'border-amber-300 bg-gradient-to-br from-[#EDBBA4]/30 to-white shadow-lg'
                    : 'border-slate-200 bg-slate-50'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-display text-2xl font-black italic uppercase text-slate-900">
                    {plan.name}
                  </span>
                  {isGold && (
                    <span
                      className="rounded-full px-3 py-1 text-[10px] font-black uppercase tracking-widest text-white"
                      style={{ backgroundColor: accentColor }}
                    >
                      TOP
                    </span>
                  )}
                </div>
                <p className="mt-2 text-xs text-slate-600">
                  {pickI18n('', plan.description_i18n, lang)}
                </p>
                <ul className="mt-3 space-y-1.5 text-xs font-semibold text-slate-700">
                  <li className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-emerald-600" />
                    PDFs: {plan.max_pdfs > 0 ? `${plan.max_pdfs} (máx. ${plan.max_pdf_mb} MB)` : 'Solo ficha digital'}
                  </li>
                  {plan.allow_raffles && (
                    <li className="flex items-center gap-2">
                      <Check className="h-4 w-4 text-emerald-600" />
                      Gestor propio de Rifas y Concursos
                    </li>
                  )}
                  {plan.allow_lead_export && (
                    <li className="flex items-center gap-2">
                      <Check className="h-4 w-4 text-emerald-600" />
                      Descarga CSV de Leads B2B/B2C
                    </li>
                  )}
                  {plan.allow_di_guiski && (
                    <li className="flex items-center gap-2">
                      <Check className="h-4 w-4 text-emerald-600" />
                      Botón Experiencia Interactiva (Di Guiski)
                    </li>
                  )}
                </ul>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
