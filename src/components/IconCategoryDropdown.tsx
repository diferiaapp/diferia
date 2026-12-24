import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { APP_LOGO_FALLBACK } from '../types';

export interface IconCategoryOption {
  value: string;
  label: string;
  icon: string;
}

interface IconCategoryDropdownProps {
  options: IconCategoryOption[];
  value: string;
  onChange: (value: string) => void;
  allLabel?: string;
}

export function IconCategoryDropdown({
  options,
  value,
  onChange,
  allLabel,
}: IconCategoryDropdownProps) {
  const [open, setOpen] = useState(false);
  const selected = options.find((o) => o.value.toLowerCase() === value.toLowerCase());

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="flex w-full items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 text-left text-xs font-bold text-slate-800 shadow-2xs"
      >
        <div className="flex min-w-0 items-center gap-2.5">
          {selected ? (
            <>
              <img
                src={selected.icon || APP_LOGO_FALLBACK}
                alt={selected.label}
                onError={(e) => {
                  e.currentTarget.src = APP_LOGO_FALLBACK;
                }}
                className="h-6 w-6 shrink-0 rounded-lg object-contain"
              />
              <span className="truncate">{selected.label}</span>
            </>
          ) : (
            <span className="truncate text-slate-600">{allLabel || 'Seleccionar categoría...'}</span>
          )}
        </div>
        <ChevronDown className={`h-4 w-4 shrink-0 text-slate-400 transition ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div className="absolute left-0 right-0 z-30 mt-1.5 max-h-60 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xl">
          {allLabel && (
            <button
              type="button"
              onClick={() => {
                onChange('');
                setOpen(false);
              }}
              className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-bold ${
                !value ? 'bg-slate-900 text-white' : 'text-slate-700 hover:bg-slate-50'
              }`}
            >
              <span>{allLabel}</span>
            </button>
          )}
          {options.map((opt) => {
            const active = opt.value.toLowerCase() === value.toLowerCase();
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-bold ${
                  active ? 'bg-slate-900 text-white' : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                <img
                  src={opt.icon || APP_LOGO_FALLBACK}
                  alt={opt.label}
                  onError={(e) => {
                    e.currentTarget.src = APP_LOGO_FALLBACK;
                  }}
                  className="h-6 w-6 shrink-0 rounded-lg bg-white object-contain p-0.5"
                />
                <span className="truncate">{opt.label}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
