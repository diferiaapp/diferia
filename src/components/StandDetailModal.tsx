import { useState, type ChangeEvent } from 'react';
import {
  Camera,
  CheckCircle2,
  FileText,
  MessageCircle,
  Send,
  Sparkles,
  Ticket,
  X,
} from 'lucide-react';
import { TRANSLATIONS, pickI18n } from '../i18n/translations';
import {
  compressImageToDataUrl,
  getVisitorProfile,
  queueLead,
  queueRaffleTicket,
  queueVisitorNote,
  saveVisitorProfile,
} from '../lib/offlineDb';
import type { Language, Plan, Raffle, Sponsor, Stand } from '../types';

interface StandDetailModalProps {
  stand: Stand | null;
  raffles: Raffle[];
  plans?: Plan[];
  sponsors?: Sponsor[];
  lang: Language;
  accentColor: string;
  onClose: () => void;
  onDataChanged: () => void;
}

export function StandDetailModal({
  stand,
  raffles,
  plans = [],
  sponsors = [],
  lang,
  accentColor,
  onClose,
  onDataChanged,
}: StandDetailModalProps) {
  const t = TRANSLATIONS[lang];
  const initialProfile = getVisitorProfile();

  const [fullName, setFullName] = useState(initialProfile.full_name);
  const [whatsapp, setWhatsapp] = useState(initialProfile.whatsapp);
  const [company, setCompany] = useState(initialProfile.company || '');
  const [leadType, setLeadType] = useState<'b2c' | 'b2b'>('b2c');
  const [leadDone, setLeadDone] = useState(false);

  const [issuedTicket, setIssuedTicket] = useState<string | null>(null);
  const [noteText, setNoteText] = useState('');
  const [notePhoto, setNotePhoto] = useState<string | undefined>(undefined);
  const [noteDone, setNoteDone] = useState(false);

  if (!stand) return null;

  const standRaffles = raffles.filter((r) => r.stand_id === stand.id && r.is_active);
  const summary = pickI18n(stand.summary, stand.summary_i18n, lang);

  const handleSendLead = async () => {
    if (!fullName.trim() || !whatsapp.trim()) return;
    const profile = getVisitorProfile();
    saveVisitorProfile({
      ...profile,
      full_name: fullName.trim(),
      whatsapp: whatsapp.trim(),
      company: company.trim(),
      preferred_lang: lang,
    });

    await queueLead({
      client_event_id: `lead_${stand.id}_${profile.visitor_uuid}_${Date.now()}`,
      fair_id: stand.fair_id,
      stand_id: stand.id,
      stand_name: stand.name,
      visitor_uuid: profile.visitor_uuid,
      visitor_name: fullName.trim(),
      visitor_whatsapp: whatsapp.trim(),
      visitor_company: company.trim() || undefined,
      lead_type: leadType,
      created_at: new Date().toISOString(),
    });

    setLeadDone(true);
    onDataChanged();
  };

  const handleJoinRaffle = async (raffle: Raffle) => {
    const profile = getVisitorProfile();
    const nameToUse = fullName.trim() || profile.full_name || 'Visitante Ferial';
    const waToUse = whatsapp.trim() || profile.whatsapp || 'Por confirmar';
    const code = `DF-${stand.stand_number.replace(/[^A-Z0-9]/gi, '')}-${Math.floor(1000 + Math.random() * 9000)}`;

    await queueRaffleTicket({
      client_event_id: `tkt_${raffle.id}_${profile.visitor_uuid}_${Date.now()}`,
      raffle_id: raffle.id,
      raffle_title: pickI18n(raffle.title, raffle.title_i18n, lang),
      stand_id: stand.id,
      visitor_uuid: profile.visitor_uuid,
      visitor_name: nameToUse,
      visitor_whatsapp: waToUse,
      ticket_code: code,
      created_at: new Date().toISOString(),
    });

    setIssuedTicket(code);
    onDataChanged();
  };

  const handlePhotoSelect = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageToDataUrl(file);
      setNotePhoto(compressed);
    } catch {
      // ignore invalid image
    }
  };

  const handleSaveNote = async () => {
    if (!noteText.trim() && !notePhoto) return;
    const profile = getVisitorProfile();
    await queueVisitorNote({
      client_event_id: `note_${stand.id}_${profile.visitor_uuid}_${Date.now()}`,
      fair_id: stand.fair_id,
      stand_id: stand.id,
      stand_name: stand.name,
      visitor_uuid: profile.visitor_uuid,
      note_text: noteText.trim(),
      photo_data_url: notePhoto,
      created_at: new Date().toISOString(),
    });
    setNoteText('');
    setNotePhoto(undefined);
    setNoteDone(true);
    onDataChanged();
  };

  const whatsappDirectUrl = stand.whatsapp
    ? `https://wa.me/${stand.whatsapp.replace(/\D/g, '')}?text=${encodeURIComponent(
        `Hola ${stand.name}, te contacto desde ¡Di Feria! (Stand ${stand.stand_number}).`
      )}`
    : null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-sm sm:items-center sm:p-4">
      <div className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-t-[2.5rem] bg-white p-6 shadow-2xl sm:rounded-[2.5rem]">
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span
                className="rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase tracking-widest text-white"
                style={{ backgroundColor: accentColor }}
              >
                {stand.stand_number}
              </span>
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold uppercase text-slate-600">
                {stand.plan_slug || 'bronce'}
              </span>
              {stand.approval_status === 'pendiente' && (
                <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-black uppercase text-amber-800">
                  {t.pendingApprovalBadge}
                </span>
              )}
              <span className="text-[11px] font-semibold text-slate-400">{stand.category}</span>
            </div>
            <h2 className="font-display mt-2 text-3xl font-black italic uppercase leading-none text-slate-900">
              {stand.name}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full bg-slate-100 p-2 text-slate-600 active:scale-95"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="mt-3 text-sm leading-relaxed text-slate-600">{summary}</p>

        {/* Catalog & Direct WhatsApp */}
        {stand.catalog_highlights && (
          <div className="mt-4 rounded-2xl border border-slate-100 bg-slate-50 p-4">
            <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">
              {t.catalogHighlights}
            </p>
            <p className="mt-1 text-xs font-medium text-slate-700">{stand.catalog_highlights}</p>
            {stand.catalog_pdf_url && (
              <a
                href={stand.catalog_pdf_url}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 inline-flex items-center gap-1.5 text-xs font-bold text-[#B91F1C] underline"
              >
                <FileText className="h-3.5 w-3.5" />
                {t.downloadPdf}
              </a>
            )}
          </div>
        )}

        <div className="mt-4 flex flex-col gap-2.5">
          {whatsappDirectUrl && (
            <a
              href={whatsappDirectUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-4 py-3 text-xs font-black uppercase tracking-wider text-white shadow-md transition active:scale-95"
            >
              <MessageCircle className="h-4 w-4" />
              {t.whatsappContact}
            </a>
          )}

          {stand.di_guiski_url && (
            <a
              href={stand.di_guiski_url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#B91F1C] to-rose-600 px-4 py-3 text-xs font-black uppercase tracking-wider text-white shadow-lg transition active:scale-95"
            >
              <Sparkles className="h-4 w-4" />
              {t.diGuiskiAction}
            </a>
          )}
        </div>

        {/* 1-Tap Lead Capture (Async B2B/B2C) */}
        <div className="mt-5 rounded-[2rem] border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-black uppercase tracking-wider text-slate-900">
            {t.oneTapLead}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500">{t.fillYourData}</p>

          {leadDone ? (
            <div className="mt-3 flex items-center gap-2 rounded-2xl bg-emerald-50 p-3 text-xs font-bold text-emerald-700">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              {t.leadSent}
            </div>
          ) : (
            <div className="mt-3 space-y-2.5">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setLeadType('b2c')}
                  className={`rounded-xl py-2 text-[11px] font-bold ${
                    leadType === 'b2c' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {t.leadTypeB2C}
                </button>
                <button
                  type="button"
                  onClick={() => setLeadType('b2b')}
                  className={`rounded-xl py-2 text-[11px] font-bold ${
                    leadType === 'b2b' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {t.leadTypeB2B}
                </button>
              </div>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder={t.yourName}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium outline-none focus:border-slate-900"
              />
              <input
                type="tel"
                value={whatsapp}
                onChange={(e) => setWhatsapp(e.target.value)}
                placeholder={t.yourWhatsapp}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium outline-none focus:border-slate-900"
              />
              {leadType === 'b2b' && (
                <input
                  type="text"
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  placeholder={t.yourCompany}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium outline-none focus:border-slate-900"
                />
              )}
              <button
                type="button"
                onClick={() => void handleSendLead()}
                className="flex w-full items-center justify-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-black uppercase tracking-wider text-white transition active:scale-95"
                style={{ backgroundColor: accentColor }}
              >
                <Send className="h-3.5 w-3.5" />
                {t.sendLead}
              </button>
            </div>
          )}
        </div>

        {/* Stand Raffles */}
        {standRaffles.length > 0 && (
          <div className="mt-4 rounded-[2rem] bg-[#EDBBA4]/25 p-4">
            <p className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-slate-900">
              <Ticket className="h-4 w-4 text-[#B91F1C]" />
              {t.rafflesTitle}
            </p>
            {standRaffles.map((r) => (
              <div key={r.id} className="mt-2 rounded-2xl bg-white p-3 shadow-sm">
                <p className="text-xs font-extrabold text-slate-900">
                  {pickI18n(r.title, r.title_i18n, lang)}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500">{r.prize}</p>
                {issuedTicket ? (
                  <p className="mt-2 rounded-xl bg-amber-50 px-3 py-1.5 text-xs font-black text-amber-800">
                    {t.ticketIssued} {issuedTicket}
                  </p>
                ) : (
                  <button
                    type="button"
                    onClick={() => void handleJoinRaffle(r)}
                    className="mt-2 w-full rounded-xl bg-slate-900 py-2 text-[11px] font-black uppercase tracking-wider text-white active:scale-95"
                  >
                    {t.joinRaffle}
                  </button>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Offline Notes + Compressed Photo */}
        <div className="mt-4 rounded-[2rem] border border-slate-200 bg-slate-50 p-4">
          <p className="text-xs font-black uppercase tracking-wider text-slate-800">
            {t.notesTitle}
          </p>
          <textarea
            rows={2}
            value={noteText}
            onChange={(e) => {
              setNoteText(e.target.value);
              setNoteDone(false);
            }}
            placeholder={t.notePlaceholder}
            className="mt-2 w-full rounded-xl border border-slate-200 bg-white p-2.5 text-xs outline-none focus:border-slate-900"
          />
          {notePhoto && (
            <img
              src={notePhoto}
              alt="Stand note"
              className="mt-2 h-28 w-full rounded-xl object-cover"
            />
          )}
          <div className="mt-2 flex items-center gap-2">
            <label className="flex cursor-pointer items-center gap-1.5 rounded-xl bg-white px-3 py-2 text-[11px] font-bold text-slate-700 shadow-sm">
              <Camera className="h-3.5 w-3.5" />
              {t.addPhoto}
              <input type="file" accept="image/*" capture="environment" className="hidden" onChange={handlePhotoSelect} />
            </label>
            <button
              type="button"
              onClick={() => void handleSaveNote()}
              className="flex-1 rounded-xl bg-slate-900 py-2 text-[11px] font-black uppercase tracking-wider text-white active:scale-95"
            >
              {t.saveNote}
            </button>
          </div>
          {noteDone && (
            <p className="mt-2 text-[11px] font-bold text-emerald-700">{t.noteSaved}</p>
          )}
        </div>

        {/* Sponsor Banner for Paid Plans */}
        {(() => {
          const standPlan = plans.find((p) => p.id === stand.plan_id || p.slug === stand.plan_slug);
          const sponsor =
            standPlan?.allow_sponsor_banner && stand.sponsor_id
              ? sponsors.find((s) => s.id === stand.sponsor_id)
              : undefined;
          if (!sponsor || !sponsor.banner_patrocinio) return null;
          return (
            <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50 p-3">
              <p className="mb-1.5 text-[10px] font-black uppercase tracking-widest text-slate-400">
                {t.sponsoredBy} {sponsor.name}
              </p>
              <img
                src={sponsor.banner_patrocinio}
                alt={sponsor.name}
                className="h-20 w-full rounded-xl object-cover"
              />
            </div>
          );
        })()}
      </div>
    </div>
  );
}
