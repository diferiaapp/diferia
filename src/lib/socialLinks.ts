/**
 * Helpers for normalizing internet identity links (Instagram, TikTok, Web, Email, WhatsApp, Maps)
 * and formatting event date/time ranges.
 */

export function normalizeInstagramUrl(value?: string | null): string | null {
  const raw = value?.trim();
  if (!raw) return null;
  if (/^https?:\/\//i.test(raw)) return raw;
  if (/instagram\.com/i.test(raw)) return `https://${raw.replace(/^\/+/, '')}`;
  return `https://instagram.com/${raw.replace(/^@/, '')}`;
}

export function normalizeTikTokUrl(value?: string | null): string | null {
  const raw = value?.trim();
  if (!raw) return null;
  if (/^https?:\/\//i.test(raw)) return raw;
  if (/tiktok\.com/i.test(raw)) return `https://${raw.replace(/^\/+/, '')}`;
  const handle = raw.startsWith('@') ? raw : `@${raw}`;
  return `https://www.tiktok.com/${handle}`;
}

export function normalizeWebUrl(value?: string | null): string | null {
  const raw = value?.trim();
  if (!raw) return null;
  if (/^https?:\/\//i.test(raw)) return raw;
  return `https://${raw}`;
}

export function normalizeEmailUrl(value?: string | null): string | null {
  const raw = value?.trim();
  if (!raw) return null;
  return `mailto:${raw.replace(/^mailto:/i, '')}`;
}

export function normalizeWhatsAppUrl(value?: string | null, text?: string): string | null {
  const digits = value?.replace(/\D/g, '');
  if (!digits) return null;
  const query = text ? `?text=${encodeURIComponent(text)}` : '';
  return `https://wa.me/${digits}${query}`;
}

export function normalizeMapsUrl(value?: string | null): string | null {
  const raw = value?.trim();
  if (!raw) return null;
  if (/^https?:\/\//i.test(raw)) return raw;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(raw)}`;
}

export function formatEventDateRange(startsAt: string, endsAt?: string | null): string {
  const start = new Date(startsAt);
  if (Number.isNaN(start.getTime())) return '';
  const startDateStr = start.toLocaleDateString();
  const startTimeStr = start.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  if (!endsAt) {
    return `${startDateStr} · ${startTimeStr}`;
  }

  const end = new Date(endsAt);
  if (Number.isNaN(end.getTime())) {
    return `${startDateStr} · ${startTimeStr}`;
  }

  const endDateStr = end.toLocaleDateString();
  const endTimeStr = end.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  if (startDateStr === endDateStr) {
    return `${startDateStr} · ${startTimeStr} – ${endTimeStr}`;
  }
  return `${startDateStr} ${startTimeStr} → ${endDateStr} ${endTimeStr}`;
}
