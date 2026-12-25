import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import jsQR from 'jsqr';
import {
  AlertTriangle,
  Briefcase,
  Camera,
  CheckCircle2,
  Lock,
  MessageCircle,
  QrCode,
  Star,
  User,
  X,
} from 'lucide-react';
import { TRANSLATIONS } from '../i18n/translations';
import {
  compressImageToDataUrl,
  getFavorites,
  getVisitorProfile,
  queueLead,
  queueVisitorNote,
  toggleFavoriteStand,
} from '../lib/offlineDb';
import {
  APP_LOGO_FALLBACK,
  type Language,
  type Plan,
  type Raffle,
  type Sponsor,
  type Stand,
} from '../types';
import { InternetIdentityLinks } from './InternetIdentityLinks';

interface StandDetailModalProps {
  stand: Stand | null;
  allStands?: Stand[];
  raffles?: Raffle[];
  plans?: Plan[];
  sponsors?: Sponsor[];
  lang: Language;
  primaryColor: string;
  accentColor: string;
  onClose: () => void;
  onDataChanged: () => void;
  onOpenCards?: () => void;
}

export function StandDetailModal({
  stand,
  allStands = [],
  plans = [],
  sponsors = [],
  lang,
  primaryColor,
  accentColor,
  onClose,
  onDataChanged,
  onOpenCards,
}: StandDetailModalProps) {
  const t = TRANSLATIONS[lang];
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [scannedStand, setScannedStand] = useState<Stand | null>(null);
  const [scannedRaw, setScannedRaw] = useState<string | null>(null);
  const [manualCode, setManualCode] = useState('');

  const [isFavorite, setIsFavorite] = useState(false);
  const [noteText, setNoteText] = useState('');
  const [notePhoto, setNotePhoto] = useState<string | undefined>(undefined);
  const [noteDone, setNoteDone] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    if (stand) {
      setIsFavorite(getFavorites().some((f) => f.stand_id === stand.id));
      setScannedStand(null);
      setScannedRaw(null);
      setCameraActive(false);
      setCameraError(null);
      setNoteDone(false);
    }
  }, [stand]);

  const stopCamera = () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((tr) => tr.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((tr) => tr.stop());
      }
    };
  }, []);

  if (!stand) return null;

  const activeStand = scannedStand || stand;
  const isPendingApproval = activeStand.approval_status === 'pendiente';
  const profile = getVisitorProfile();

  const hasPersonalCard = Boolean(
    profile.personal_card?.full_name?.trim() && profile.personal_card?.whatsapp?.trim()
  );
  const hasBusinessCard = Boolean(
    profile.business_card?.full_name?.trim() && profile.business_card?.whatsapp?.trim()
  );
  const hasAnyCard = hasPersonalCard || hasBusinessCard;

  const resolveScannedCode = (rawValue: string) => {
    if (isPendingApproval) return;
    const trimmed = rawValue.trim();
    if (!trimmed) return;
    let codeToFind = trimmed;
    try {
      if (trimmed.startsWith('http')) {
        const url = new URL(trimmed);
        codeToFind = url.searchParams.get('stand') || trimmed;
      }
    } catch {
      // keep raw
    }

    const found = allStands.find(
      (s) =>
        s.code.toLowerCase() === codeToFind.toLowerCase() ||
        s.stand_number.toLowerCase() === codeToFind.toLowerCase()
    );

    setScannedStand(found || stand);
    setScannedRaw(codeToFind);
    stopCamera();
  };

  const startCamera = async () => {
    if (isPendingApproval) return;
    setCameraError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      });
      streamRef.current = stream;
      setCameraActive(true);

      setTimeout(() => {
        if (!videoRef.current) return;
        videoRef.current.srcObject = stream;
        void videoRef.current.play();

        const scanLoop = () => {
          const video = videoRef.current;
          const canvas = canvasRef.current;
          if (!video || !canvas || video.readyState !== video.HAVE_ENOUGH_DATA) {
            rafRef.current = requestAnimationFrame(scanLoop);
            return;
          }
          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
            const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
            const code = jsQR(imageData.data, imageData.width, imageData.height);
            if (code?.data) {
              resolveScannedCode(code.data);
              return;
            }
          }
          rafRef.current = requestAnimationFrame(scanLoop);
        };
        rafRef.current = requestAnimationFrame(scanLoop);
      }, 150);
    } catch {
      setCameraError('No se pudo acceder a la cámara. Usa el código manual debajo.');
      setCameraActive(false);
    }
  };

  const handleToggleFavorite = () => {
    const next = toggleFavoriteStand(activeStand);
    setIsFavorite(next.some((f) => f.stand_id === activeStand.id));
    onDataChanged();
  };

  const handleSendCardWhatsApp = async (cardType: 'personal' | 'business') => {
    const isCardReady = cardType === 'personal' ? hasPersonalCard : hasBusinessCard;
    if (!isCardReady) return;

    const card = cardType === 'business' ? profile.business_card! : profile.personal_card!;
    const senderName = card.full_name.trim();
    const senderWa = card.whatsapp.trim();
    const senderCompany = cardType === 'business' ? card.company?.trim() : '';
    const senderRole = cardType === 'business' ? card.role?.trim() : '';
    const senderEmail = card.email?.trim() || '';

    await queueLead({
      client_event_id: `lead_${activeStand.id}_${profile.visitor_uuid}_${Date.now()}`,
      fair_id: activeStand.fair_id,
      stand_id: activeStand.id,
      stand_name: activeStand.name,
      visitor_uuid: profile.visitor_uuid,
      visitor_name: senderName,
      visitor_whatsapp: senderWa,
      visitor_company: senderCompany || undefined,
      lead_type: cardType === 'business' ? 'b2b' : 'b2c',
      created_at: new Date().toISOString(),
    });
    onDataChanged();

    const lines = [
      `Hola *${activeStand.name}* (Stand ${activeStand.stand_number}), te comparto mi ficha desde *¡Di Feria!*:`,
      `• Nombre: ${senderName}`,
      senderCompany ? `• Empresa: ${senderCompany}${senderRole ? ` (${senderRole})` : ''}` : null,
      `• WhatsApp: ${senderWa}`,
      senderEmail ? `• Email: ${senderEmail}` : null,
    ].filter(Boolean);

    const targetPhone = activeStand.whatsapp ? activeStand.whatsapp.replace(/\D/g, '') : '';
    const waUrl = `https://wa.me/${targetPhone}?text=${encodeURIComponent(lines.join('\n'))}`;
    window.open(waUrl, '_blank', 'noopener,noreferrer');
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
    await queueVisitorNote({
      client_event_id: `note_${activeStand.id}_${profile.visitor_uuid}_${Date.now()}`,
      fair_id: activeStand.fair_id,
      expo_id: activeStand.expo_id || null,
      stand_id: activeStand.id,
      stand_name: activeStand.name,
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

  const standPlan = plans.find((p) => p.id === activeStand.plan_id || p.slug === activeStand.plan_slug);
  const sponsor =
    standPlan?.allow_sponsor_banner && activeStand.sponsor_id
      ? sponsors.find((s) => s.id === activeStand.sponsor_id)
      : undefined;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/65 backdrop-blur-sm sm:items-center sm:p-4">
      <div className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-t-[2.5rem] bg-[#FAF8F5] p-6 shadow-2xl sm:rounded-[2.5rem]">
        {/* Clean Header: Logo + Smaller Name + No Description + Favorite */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <img
              src={activeStand.logo_url || APP_LOGO_FALLBACK}
              alt={activeStand.name}
              onError={(e) => {
                e.currentTarget.src = APP_LOGO_FALLBACK;
              }}
              className="h-14 w-14 shrink-0 rounded-2xl border border-slate-200 bg-white object-cover shadow-xs"
            />
            <div>
              <div className="flex flex-wrap items-center gap-1.5">
                <span
                  className="rounded-full px-2 py-0.5 text-[10px] font-black uppercase tracking-widest"
                  style={{ backgroundColor: accentColor, color: primaryColor }}
                >
                  {activeStand.stand_number}
                </span>
                {isPendingApproval && (
                  <span className="rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-black uppercase text-red-700">
                    {t.pendingApprovalBadge}
                  </span>
                )}
              </div>
              <h2 className="font-display mt-1 text-xl font-black italic uppercase leading-tight text-slate-900">
                {activeStand.name}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleToggleFavorite}
              aria-label="Favorite"
              className="rounded-full bg-white p-2 text-slate-600 shadow-xs active:scale-95"
            >
              <Star
                className={`h-4 w-4 ${isFavorite ? 'fill-yellow-400 text-yellow-500' : 'text-slate-400'}`}
              />
            </button>
            <button
              type="button"
              onClick={() => {
                stopCamera();
                onClose();
              }}
              className="rounded-full bg-white p-2 text-slate-600 shadow-xs active:scale-95"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Referential Image (16:9) */}
        {activeStand.imagen_referencial && (
          <div className="mt-4 aspect-video w-full overflow-hidden rounded-[1.8rem] border border-slate-200 bg-white shadow-xs">
            <img
              src={activeStand.imagen_referencial}
              alt={activeStand.name}
              onError={(e) => {
                e.currentTarget.style.display = 'none';
              }}
              className="h-full w-full object-cover"
            />
          </div>
        )}

        {/* Internet Identity Links */}
        <div className="mt-4">
          <InternetIdentityLinks
            instagram={activeStand.instagram_cta || activeStand.social_1}
            tiktok={activeStand.tiktok_cta}
            web={activeStand.pagina_cta || activeStand.social_2}
            email={activeStand.correo_cta || activeStand.email}
          />
        </div>

        {/* Pending Approval Block Notice */}
        {isPendingApproval && (
          <div className="mt-4 flex items-start gap-2 rounded-2xl border border-red-200 bg-red-50 p-3.5 text-xs font-bold text-red-700">
            <Lock className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{t.standPendingBlocked}</span>
          </div>
        )}

        {/* Attention Alert if Visitor has NO contact cards configured */}
        {!hasAnyCard && (
          <div className="mt-4 rounded-2xl border border-amber-300 bg-amber-50 p-3.5">
            <p className="flex items-start gap-2 text-xs font-bold text-amber-900">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <span>{t.cardsMissingAlert}</span>
            </p>
            {onOpenCards && (
              <button
                type="button"
                onClick={onOpenCards}
                className="mt-2.5 w-full rounded-xl bg-amber-600 py-2 text-[11px] font-black uppercase tracking-wider text-white active:scale-95"
              >
                {t.configureCardsBtn}
              </button>
            )}
          </div>
        )}

        {/* Big QR Scanner Button (Before Scan) */}
        {!scannedStand && (
          <div className="mt-5 space-y-3">
            {!cameraActive ? (
              <button
                type="button"
                disabled={isPendingApproval}
                onClick={() => void startCamera()}
                className="flex w-full items-center justify-center gap-3 rounded-[2rem] py-5 text-sm font-black uppercase tracking-wider shadow-xl transition active:scale-95 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-500 disabled:shadow-none"
                style={!isPendingApproval ? { backgroundColor: accentColor, color: primaryColor } : undefined}
              >
                {isPendingApproval ? <Lock className="h-6 w-6" /> : <QrCode className="h-6 w-6" />}
                {t.scanStandQrBtn}
              </button>
            ) : (
              <div className="overflow-hidden rounded-[2rem] border border-slate-200 bg-black p-2 shadow-lg">
                <video ref={videoRef} className="h-56 w-full rounded-[1.5rem] object-cover" playsInline muted />
                <canvas ref={canvasRef} className="hidden" />
                <button
                  type="button"
                  onClick={stopCamera}
                  className="mt-2 w-full rounded-xl bg-white/15 py-2 text-xs font-bold text-white"
                >
                  {t.stopCameraBtn}
                </button>
              </div>
            )}

            {cameraError && (
              <p className="rounded-xl bg-amber-50 p-2.5 text-center text-[11px] font-semibold text-amber-800">
                {cameraError}
              </p>
            )}

            {!isPendingApproval && (
              <div className="flex gap-2">
                <input
                  type="text"
                  value={manualCode}
                  onChange={(e) => setManualCode(e.target.value)}
                  placeholder={activeStand.code}
                  className="flex-1 rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs outline-none"
                />
                <button
                  type="button"
                  onClick={() => resolveScannedCode(manualCode || activeStand.code)}
                  className="rounded-2xl bg-emerald-500 px-4 py-2.5 text-xs font-black uppercase text-white shadow-xs transition hover:bg-emerald-600 active:scale-95"
                >
                  {t.scanGo}
                </button>
              </div>
            )}
          </div>
        )}

        {/* After QR Scan: Preview + (A) WhatsApp Personal/Empresa + (B) Offline Note/Photo */}
        {scannedStand && (
          <div className="mt-5 space-y-4">
            <div className="rounded-[1.8rem] border border-emerald-200 bg-emerald-50 p-4">
              <div className="flex items-center gap-2 text-xs font-black uppercase text-emerald-800">
                <CheckCircle2 className="h-4 w-4" />
                {t.qrScanPreviewTitle} · {scannedRaw}
              </div>
              <p className="mt-1 text-xs font-bold text-slate-800">
                {activeStand.stand_number} · {activeStand.name} ({activeStand.category})
              </p>
            </div>

            {/* A) Send Contact Card via WhatsApp (Blocked if respective card is missing) */}
            <div className="rounded-[2rem] border border-slate-200/80 bg-white p-4 shadow-xs">
              <div className="flex items-center justify-between">
                <p className="text-xs font-black uppercase tracking-wider text-slate-900">
                  {t.whatsappContact}
                </p>
                {onOpenCards && (
                  <button
                    type="button"
                    onClick={onOpenCards}
                    className="text-[11px] font-bold text-[#B91F1C] underline"
                  >
                    {t.configureCardsBtn}
                  </button>
                )}
              </div>
              <div className="mt-3 grid grid-cols-1 gap-2">
                <button
                  type="button"
                  disabled={!hasPersonalCard}
                  onClick={() => void handleSendCardWhatsApp('personal')}
                  className="flex items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-4 py-3 text-xs font-black uppercase tracking-wider text-white shadow-sm active:scale-95 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400 disabled:shadow-none"
                >
                  {!hasPersonalCard ? <Lock className="h-4 w-4" /> : <User className="h-4 w-4" />}
                  <MessageCircle className="h-4 w-4" />
                  {t.sendCardPersonal}
                </button>
                <button
                  type="button"
                  disabled={!hasBusinessCard}
                  onClick={() => void handleSendCardWhatsApp('business')}
                  className="flex items-center justify-center gap-2 rounded-2xl bg-emerald-500 px-4 py-3 text-xs font-black uppercase tracking-wider text-white shadow-sm transition hover:bg-emerald-600 active:scale-95 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400 disabled:shadow-none"
                >
                  {!hasBusinessCard ? (
                    <Lock className="h-4 w-4" />
                  ) : (
                    <Briefcase className="h-4 w-4 text-[#EDBBA4]" />
                  )}
                  <MessageCircle className={`h-4 w-4 ${hasBusinessCard ? 'text-emerald-400' : ''}`} />
                  {t.sendCardBusiness}
                </button>
              </div>
            </div>

            {/* B) Offline Notes + Compressed Photo */}
            <div className="rounded-[2rem] border border-slate-200/80 bg-white p-4 shadow-xs">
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
                className="mt-2 w-full rounded-xl border border-slate-200 bg-[#FAF8F5] p-2.5 text-xs outline-none focus:border-slate-900"
              />
              {notePhoto && (
                <img
                  src={notePhoto}
                  alt="Stand note"
                  className="mt-2 h-28 w-full rounded-xl object-cover"
                />
              )}
              <div className="mt-2 flex items-center gap-2">
                <label className="flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-[#FAF8F5] px-3 py-2 text-[11px] font-bold text-slate-700">
                  <Camera className="h-3.5 w-3.5" />
                  {t.addPhoto}
                  <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    className="hidden"
                    onChange={handlePhotoSelect}
                  />
                </label>
                <button
                  type="button"
                  onClick={() => void handleSaveNote()}
                  className="flex-1 rounded-xl bg-emerald-500 py-2 text-[11px] font-black uppercase tracking-wider text-white shadow-xs transition hover:bg-emerald-600 active:scale-95"
                >
                  {t.saveNote}
                </button>
              </div>
              {noteDone && (
                <p className="mt-2 text-[11px] font-bold text-emerald-700">{t.noteSaved}</p>
              )}
            </div>
          </div>
        )}

        {/* Sponsor Banner for Paid Plans */}
        {sponsor && sponsor.banner_patrocinio && (
          <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-3">
            <p className="mb-1.5 text-[10px] font-black uppercase tracking-widest text-slate-400">
              {t.sponsoredBy} {sponsor.name}
            </p>
            <img
              src={sponsor.banner_patrocinio}
              alt={sponsor.name}
              className="h-20 w-full rounded-xl object-cover"
            />
          </div>
        )}
      </div>
    </div>
  );
}
