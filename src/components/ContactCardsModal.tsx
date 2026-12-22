import { useState } from 'react';
import { Briefcase, CheckCircle2, User, X } from 'lucide-react';
import { TRANSLATIONS } from '../i18n/translations';
import { getVisitorProfile, saveVisitorProfile } from '../lib/offlineDb';
import type { ContactCard, Language } from '../types';

interface ContactCardsModalProps {
  open: boolean;
  lang: Language;
  accentColor: string;
  onClose: () => void;
}

export function ContactCardsModal({
  open,
  lang,
  accentColor,
  onClose,
}: ContactCardsModalProps) {
  const t = TRANSLATIONS[lang];
  const initial = getVisitorProfile();

  const [personal, setPersonal] = useState<ContactCard>(
    initial.personal_card || {
      full_name: initial.full_name || '',
      whatsapp: initial.whatsapp || '',
      email: '',
    }
  );

  const [business, setBusiness] = useState<ContactCard>(
    initial.business_card || {
      full_name: initial.full_name || '',
      whatsapp: initial.whatsapp || '',
      company: initial.company || '',
      role: '',
      email: '',
    }
  );

  const [saved, setSaved] = useState(false);

  if (!open) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const current = getVisitorProfile();
    saveVisitorProfile({
      ...current,
      full_name: personal.full_name.trim() || business.full_name.trim() || current.full_name,
      whatsapp: personal.whatsapp.trim() || business.whatsapp.trim() || current.whatsapp,
      company: business.company?.trim() || current.company,
      personal_card: {
        full_name: personal.full_name.trim(),
        whatsapp: personal.whatsapp.trim(),
        email: personal.email?.trim() || '',
      },
      business_card: {
        full_name: business.full_name.trim(),
        whatsapp: business.whatsapp.trim(),
        company: business.company?.trim() || '',
        role: business.role?.trim() || '',
        email: business.email?.trim() || '',
      },
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/65 backdrop-blur-sm sm:items-center sm:p-4">
      <div className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-t-[2.5rem] bg-[#FAF8F5] p-6 shadow-2xl sm:rounded-[2.5rem]">
        <div className="flex items-center justify-between border-b border-slate-200/70 pb-4">
          <div>
            <h2 className="font-display text-2xl font-black italic uppercase text-slate-900">
              {t.contactCardsMenu}
            </h2>
            <p className="text-[11px] text-slate-500">{t.contactCardsBannerSub}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full bg-white p-2 text-slate-600 shadow-xs active:scale-95"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSave} className="mt-4 space-y-4">
          {/* Personal Card */}
          <div className="rounded-[2rem] border border-slate-200/80 bg-white p-4 shadow-xs">
            <div className="flex items-center gap-2">
              <div
                className="flex h-8 w-8 items-center justify-center rounded-xl text-white"
                style={{ backgroundColor: accentColor }}
              >
                <User className="h-4 w-4" />
              </div>
              <h3 className="font-display text-lg font-black italic uppercase text-slate-900">
                {t.personalCardTitle}
              </h3>
            </div>
            <div className="mt-3 space-y-2">
              <input
                type="text"
                value={personal.full_name}
                onChange={(e) => setPersonal({ ...personal, full_name: e.target.value })}
                placeholder={t.yourName}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-slate-900"
              />
              <input
                type="tel"
                value={personal.whatsapp}
                onChange={(e) => setPersonal({ ...personal, whatsapp: e.target.value })}
                placeholder={t.yourWhatsapp}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-slate-900"
              />
              <input
                type="email"
                value={personal.email || ''}
                onChange={(e) => setPersonal({ ...personal, email: e.target.value })}
                placeholder="Email (opcional)"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-slate-900"
              />
            </div>
          </div>

          {/* Business Card */}
          <div className="rounded-[2rem] border border-slate-200/80 bg-white p-4 shadow-xs">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-slate-900 text-[#EDBBA4]">
                <Briefcase className="h-4 w-4" />
              </div>
              <h3 className="font-display text-lg font-black italic uppercase text-slate-900">
                {t.businessCardTitle}
              </h3>
            </div>
            <div className="mt-3 space-y-2">
              <input
                type="text"
                value={business.company || ''}
                onChange={(e) => setBusiness({ ...business, company: e.target.value })}
                placeholder={t.yourCompany}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-slate-900"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={business.full_name}
                  onChange={(e) => setBusiness({ ...business, full_name: e.target.value })}
                  placeholder={t.yourName}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-slate-900"
                />
                <input
                  type="text"
                  value={business.role || ''}
                  onChange={(e) => setBusiness({ ...business, role: e.target.value })}
                  placeholder={t.cardRolePlaceholder}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-slate-900"
                />
              </div>
              <input
                type="tel"
                value={business.whatsapp}
                onChange={(e) => setBusiness({ ...business, whatsapp: e.target.value })}
                placeholder={t.yourWhatsapp}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-slate-900"
              />
              <input
                type="email"
                value={business.email || ''}
                onChange={(e) => setBusiness({ ...business, email: e.target.value })}
                placeholder="Email corporativo (opcional)"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-slate-900"
              />
            </div>
          </div>

          {saved && (
            <div className="flex items-center justify-center gap-1.5 rounded-2xl bg-emerald-50 p-2.5 text-xs font-bold text-emerald-700">
              <CheckCircle2 className="h-4 w-4" />
              {t.cardsSavedMsg}
            </div>
          )}

          <button
            type="submit"
            className="w-full rounded-2xl py-3 text-xs font-black uppercase tracking-wider text-white shadow-md active:scale-95"
            style={{ backgroundColor: accentColor }}
          >
            {t.saveCardsBtn}
          </button>
        </form>
      </div>
    </div>
  );
}
