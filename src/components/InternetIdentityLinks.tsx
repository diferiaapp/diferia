import { ExternalLink, Globe, Instagram, Mail, Music2 } from 'lucide-react';
import {
  normalizeEmailUrl,
  normalizeInstagramUrl,
  normalizeTikTokUrl,
  normalizeWebUrl,
} from '../lib/socialLinks';

interface InternetIdentityLinksProps {
  instagram?: string | null;
  tiktok?: string | null;
  web?: string | null;
  email?: string | null;
  hideInstagram?: boolean;
}

export function InternetIdentityLinks({
  instagram,
  tiktok,
  web,
  email,
  hideInstagram = false,
}: InternetIdentityLinksProps) {
  const igUrl = hideInstagram ? null : normalizeInstagramUrl(instagram);
  const ttUrl = normalizeTikTokUrl(tiktok);
  const webUrl = normalizeWebUrl(web);
  const mailUrl = normalizeEmailUrl(email);

  if (!igUrl && !ttUrl && !webUrl && !mailUrl) return null;

  return (
    <div className="grid grid-cols-2 gap-2">
      {igUrl && (
        <a
          href={igUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-between gap-2 rounded-2xl border border-pink-200 bg-pink-50/70 px-3 py-2.5 text-xs font-bold text-pink-900 transition hover:bg-pink-100 active:scale-95"
        >
          <span className="flex min-w-0 items-center gap-1.5">
            <Instagram className="h-4 w-4 shrink-0 text-pink-600" />
            <span className="truncate">{instagram}</span>
          </span>
          <ExternalLink className="h-3 w-3 shrink-0 opacity-60" />
        </a>
      )}
      {ttUrl && (
        <a
          href={ttUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-bold text-slate-900 transition hover:bg-slate-100 active:scale-95"
        >
          <span className="flex min-w-0 items-center gap-1.5">
            <Music2 className="h-4 w-4 shrink-0 text-slate-700" />
            <span className="truncate">{tiktok}</span>
          </span>
          <ExternalLink className="h-3 w-3 shrink-0 opacity-60" />
        </a>
      )}
      {webUrl && (
        <a
          href={webUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-between gap-2 rounded-2xl border border-sky-200 bg-sky-50/70 px-3 py-2.5 text-xs font-bold text-sky-900 transition hover:bg-sky-100 active:scale-95"
        >
          <span className="flex min-w-0 items-center gap-1.5">
            <Globe className="h-4 w-4 shrink-0 text-sky-600" />
            <span className="truncate">{web}</span>
          </span>
          <ExternalLink className="h-3 w-3 shrink-0 opacity-60" />
        </a>
      )}
      {mailUrl && (
        <a
          href={mailUrl}
          className="flex items-center justify-between gap-2 rounded-2xl border border-emerald-200 bg-emerald-50/70 px-3 py-2.5 text-xs font-bold text-emerald-900 transition hover:bg-emerald-100 active:scale-95"
        >
          <span className="flex min-w-0 items-center gap-1.5">
            <Mail className="h-4 w-4 shrink-0 text-emerald-600" />
            <span className="truncate">{email}</span>
          </span>
          <ExternalLink className="h-3 w-3 shrink-0 opacity-60" />
        </a>
      )}
    </div>
  );
}
