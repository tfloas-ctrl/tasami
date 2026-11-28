import type { ReactNode } from 'react';

type BilingualProps = {
  label: string;
  ar: string;
  en: string;
  onChange: (next: { ar: string; en: string }) => void;
  rows?: number;
  hint?: string;
  maxLength?: number;
};

function LangTag({ children }: { children: ReactNode }) {
  return <span className="pointer-events-none absolute end-3 top-3 rounded bg-white/5 px-1.5 py-0.5 font-display text-[10px] tracking-widest text-silver-500">{children}</span>;
}

export function BilingualField({ label, ar, en, onChange, rows, hint, maxLength }: BilingualProps) {
  const Input = rows ? 'textarea' : 'input';
  return (
    <div>
      <span className="label">{label}</span>
      <div className="grid gap-3 md:grid-cols-2">
        <div className="relative">
          <Input dir="rtl" lang="ar" value={ar} rows={rows} maxLength={maxLength} onChange={(event) => onChange({ ar: event.target.value, en })}
            className={`field pe-12 ${rows ? 'resize-y leading-relaxed' : ''}`} />
          <LangTag>AR</LangTag>
        </div>
        <div className="relative">
          <Input dir="ltr" lang="en" value={en} rows={rows} maxLength={maxLength} onChange={(event) => onChange({ ar, en: event.target.value })}
            className={`field pe-12 ${rows ? 'resize-y leading-relaxed' : ''}`} />
          <LangTag>EN</LangTag>
        </div>
      </div>
      {hint && <p className="mt-1.5 text-xs text-silver-500">{hint}</p>}
    </div>
  );
}

type TextFieldProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  placeholder?: string;
  hint?: string;
  dir?: 'ltr' | 'rtl' | 'auto';
  error?: string | null;
  rows?: number;
  inputMode?: 'decimal' | 'numeric' | 'text' | 'url';
  maxLength?: number;
};

export function TextField({ label, value, onChange, type = 'text', placeholder, hint, dir, error, rows, inputMode, maxLength }: TextFieldProps) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      {rows ? (
        <textarea value={value} rows={rows} dir={dir} maxLength={maxLength} placeholder={placeholder} onChange={(event) => onChange(event.target.value)} className="field resize-y leading-relaxed" />
      ) : (
        <input type={type} value={value} dir={dir} inputMode={inputMode} maxLength={maxLength} placeholder={placeholder} onChange={(event) => onChange(event.target.value)}
          className={`field ${error ? 'border-danger-500/60' : ''}`} />
      )}
      {error ? <p className="mt-1.5 text-xs text-danger-300">{error}</p> : hint && <p className="mt-1.5 text-xs text-silver-500">{hint}</p>}
    </label>
  );
}

export function parseNullableNumber(value: string): number | null | 'invalid' {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) ? parsed : 'invalid';
}
