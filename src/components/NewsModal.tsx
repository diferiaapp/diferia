import { Calendar, ExternalLink, X } from 'lucide-react';
import { TRANSLATIONS } from '../i18n/translations';
import { APP_LOGO_FALLBACK, type FairNews, type Language } from '../types';

interface NewsModalProps {
  news: FairNews | null;
  lang: Language;
  accentColor: string;
  onClose: () => void;
}

export function NewsModal({ news, lang, accentColor, onClose }: NewsModalProps) {
  if (!news) return null;
  const t = TRANSLATIONS[lang];

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/65 backdrop-blur-sm sm:items-center sm:p-4">
      <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-t-[2.5rem] bg-[#FAF8F5] p-6 shadow-2xl sm:rounded-[2.5rem]">
        <div className="flex items-center justify-between border-b border-slate-200/70 pb-3">
          <span
            className="rounded-full px-3 py-1 text-[10px] font-black uppercase tracking-widest text-white"
            style={{ backgroundColor: accentColor }}
          >
            {news.news_type}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full bg-white p-2 text-slate-600 shadow-sm active:scale-95"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <img
          src={news.image_url || APP_LOGO_FALLBACK}
          alt={news.title}
          onError={(e) => {
            e.currentTarget.src = APP_LOGO_FALLBACK;
          }}
          className="mt-4 h-48 w-full rounded-[1.8rem] border border-slate-200 bg-white object-cover shadow-sm"
        />

        <div className="mt-4 flex items-center gap-2 text-[11px] font-bold text-slate-400">
          <Calendar className="h-3.5 w-3.5" />
          <span>{new Date(news.published_at).toLocaleDateString()}</span>
          {news.source && <span>· {news.source}</span>}
        </div>

        <h2 className="font-display mt-2 text-3xl font-black italic uppercase leading-tight text-slate-900">
          {news.title}
        </h2>

        <p className="mt-3 text-sm leading-relaxed text-slate-700">{news.summary}</p>

        {news.external_url && (
          <a
            href={news.external_url}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-5 flex w-full items-center justify-center gap-2 rounded-2xl py-3 text-xs font-black uppercase tracking-wider text-white shadow-md active:scale-95"
            style={{ backgroundColor: accentColor }}
          >
            <ExternalLink className="h-4 w-4" />
            {t.externalLinkLabel}
          </a>
        )}
      </div>
    </div>
  );
}
