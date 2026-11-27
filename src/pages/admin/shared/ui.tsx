import type { ReactNode } from 'react';
import { Search } from 'lucide-react';
import { useLang } from '@/lib/i18n';

export function PageHeader({ eyebrow, title, description, actions }: { eyebrow: string; title: string; description?: string; actions?: ReactNode }) {
  return (
    <div className="mb-8 flex flex-col gap-4 border-b hairline pb-6 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h1 className="mt-3 text-2xl font-semibold text-snow sm:text-3xl">{title}</h1>
        {description && <p className="mt-2 max-w-2xl text-sm leading-relaxed text-silver-400">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Panel({ title, description, actions, children, className = '' }: { title?: string; description?: string; actions?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`glass rounded-2xl p-5 sm:p-6 ${className}`}>
      {(title || actions) && (
        <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
          <div>
            {title && <h2 className="text-base font-semibold text-snow">{title}</h2>}
            {description && <p className="mt-1 text-xs leading-relaxed text-silver-400">{description}</p>}
          </div>
          {actions}
        </div>
      )}
      {children}
    </section>
  );
}

export type ChipOption = { value: string; label: string; count?: number };

export function FilterChips({ options, value, onChange }: { options: ChipOption[]; value: string; onChange: (value: string) => void }) {
  return (
    <div className="flex flex-wrap gap-2" role="tablist">
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button key={option.value} role="tab" aria-selected={active} onClick={() => onChange(option.value)}
            className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
              active ? 'border-burgundy-400/50 bg-burgundy-900/50 text-snow' : 'border-white/10 text-silver-400 hover:border-white/20 hover:text-snow'
            }`}>
            {option.label}
            {option.count !== undefined && <span className={`rounded-full px-1.5 text-[10px] ${active ? 'bg-burgundy-700 text-snow' : 'bg-white/5'}`}>{option.count}</span>}
          </button>
        );
      })}
    </div>
  );
}

export function SearchInput({ value, onChange, placeholder }: { value: string; onChange: (value: string) => void; placeholder: string }) {
  return (
    <label className="relative block w-full sm:max-w-sm">
      <Search className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-silver-500" />
      <input type="search" value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} className="field ps-10" />
    </label>
  );
}

export type Column<T> = { key: string; header: string; cell: (row: T) => ReactNode; className?: string };

export function DataList<T>({ rows, columns, rowKey, onRowClick }: { rows: T[]; columns: Column<T>[]; rowKey: (row: T) => string; onRowClick?: (row: T) => void }) {
  return (
    <>
      <div className="hidden overflow-x-auto rounded-2xl border hairline md:block">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b hairline bg-white/[0.02]">
              {columns.map((column) => (
                <th key={column.key} className={`px-4 py-3 text-start text-[11px] font-semibold uppercase tracking-wider text-silver-500 ${column.className ?? ''}`}>{column.header}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={rowKey(row)} onClick={onRowClick ? () => onRowClick(row) : undefined}
                className={`border-b hairline last:border-0 transition ${onRowClick ? 'cursor-pointer hover:bg-indigo-900/20' : ''}`}>
                {columns.map((column) => (
                  <td key={column.key} className={`px-4 py-3.5 align-middle text-silver-200 ${column.className ?? ''}`}>{column.cell(row)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="space-y-3 md:hidden">
        {rows.map((row) => (
          <div key={rowKey(row)} onClick={onRowClick ? () => onRowClick(row) : undefined}
            className={`glass rounded-2xl p-4 ${onRowClick ? 'cursor-pointer active:scale-[.99]' : ''}`}>
            <dl className="space-y-2">
              {columns.map((column) => (
                <div key={column.key} className="flex items-start justify-between gap-4 text-sm">
                  <dt className="shrink-0 text-xs text-silver-500">{column.header}</dt>
                  <dd className="min-w-0 text-end text-silver-200">{column.cell(row)}</dd>
                </div>
              ))}
            </dl>
          </div>
        ))}
      </div>
    </>
  );
}

export function DetailGrid({ items }: { items: Array<[string, ReactNode]> }) {
  return (
    <dl className="grid gap-px overflow-hidden rounded-2xl border hairline bg-white/[0.04] sm:grid-cols-2">
      {items.map(([label, value]) => (
        <div key={label} className="bg-ink/80 px-4 py-3">
          <dt className="text-[11px] font-semibold uppercase tracking-wider text-silver-500">{label}</dt>
          <dd className="mt-1 break-words text-sm text-snow">{value === null || value === undefined || value === '' ? '—' : value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Toggle({ checked, onChange, label, hint, disabled }: { checked: boolean; onChange: (value: boolean) => void; label: string; hint?: string; disabled?: boolean }) {
  return (
    <label className={`flex items-start gap-3 ${disabled ? 'opacity-50' : 'cursor-pointer'}`}>
      <button type="button" role="switch" aria-checked={checked} disabled={disabled} onClick={() => onChange(!checked)}
        className={`relative mt-0.5 h-6 w-11 shrink-0 rounded-full border transition ${checked ? 'border-indigo-400/60 bg-indigo-600' : 'border-white/15 bg-white/5'}`}>
        <span className={`absolute top-0.5 h-[18px] w-[18px] rounded-full bg-snow shadow transition-all ${checked ? 'start-[22px]' : 'start-0.5'}`} />
      </button>
      <span>
        <span className="block text-sm font-semibold text-snow">{label}</span>
        {hint && <span className="mt-0.5 block text-xs leading-relaxed text-silver-400">{hint}</span>}
      </span>
    </label>
  );
}

export function Notice({ tone = 'warning', children }: { tone?: 'warning' | 'info' | 'danger'; children: ReactNode }) {
  const styles = {
    warning: 'border-warning-500/25 bg-warning-900/30 text-warning-300',
    info: 'border-indigo-400/25 bg-indigo-900/40 text-indigo-200',
    danger: 'border-danger-500/25 bg-danger-900/30 text-danger-300',
  };
  return <div className={`rounded-xl border px-4 py-3 text-xs leading-relaxed ${styles[tone]}`}>{children}</div>;
}

export function ConfigBadge({ ok, unknown }: { ok: boolean; unknown?: boolean }) {
  const { t } = useLang();
  if (unknown) return <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] font-semibold text-silver-400">{t('غير متاح', 'Unavailable')}</span>;
  return ok ? (
    <span className="rounded-full border border-success-500/25 bg-success-900/50 px-2.5 py-1 text-[11px] font-semibold text-success-300">{t('مُهيأ', 'Configured')}</span>
  ) : (
    <span className="rounded-full border border-danger-500/25 bg-danger-900/50 px-2.5 py-1 text-[11px] font-semibold text-danger-300">{t('غير مُهيأ', 'Missing')}</span>
  );
}

export function JsonCompact({ value }: { value: Record<string, unknown> | null | undefined }) {
  const entries = Object.entries(value ?? {}).filter(([, v]) => v !== null && v !== undefined && v !== '');
  if (!entries.length) return <span className="text-silver-600">—</span>;
  return (
    <span className="flex flex-wrap gap-1.5">
      {entries.map(([key, v]) => (
        <span key={key} className="max-w-[16rem] truncate rounded-md border border-white/[0.06] bg-white/[0.03] px-1.5 py-0.5 font-mono text-[11px] text-silver-300" dir="ltr" title={`${key}: ${typeof v === 'object' ? JSON.stringify(v) : String(v)}`}>
          <span className="text-silver-500">{key}:</span> {typeof v === 'object' ? JSON.stringify(v) : String(v)}
        </span>
      ))}
    </span>
  );
}

export function MiniChart({ series, className = 'h-16 w-full' }: { series: number[]; className?: string }) {
  if (series.length < 2) return <div className={`${className} flex items-center justify-center rounded-xl border border-dashed border-white/10 text-[11px] text-silver-600`}>—</div>;
  const min = Math.min(...series);
  const max = Math.max(...series);
  const span = max - min || 1;
  const points = series.map((v, i) => `${(i / (series.length - 1)) * 100},${36 - ((v - min) / span) * 32}`).join(' ');
  const up = series[series.length - 1] >= series[0];
  const stroke = up ? '#9da8fb' : '#93b4fd';
  return (
    <svg viewBox="0 0 100 40" preserveAspectRatio="none" className={className} aria-hidden="true">
      <polygon points={`0,40 ${points} 100,40`} fill={stroke} opacity="0.12" />
      <polyline points={points} fill="none" stroke={stroke} strokeWidth="1.6" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
    </svg>
  );
}
