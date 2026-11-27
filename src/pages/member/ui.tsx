import type { ReactNode } from 'react';

export function Panel({ children, className = '', glow = false }: { children: ReactNode; className?: string; glow?: boolean }) {
  return (
    <section className={`relative overflow-hidden rounded-3xl glass p-5 sm:p-6 ${glow ? 'gradient-border shadow-luxe' : ''} ${className}`}>
      {children}
    </section>
  );
}

export function PanelHeader({ title, eyebrow, action }: { title: string; eyebrow?: string; action?: ReactNode }) {
  return (
    <div className="mb-5 flex items-end justify-between gap-4">
      <div>
        {eyebrow && <p className="mb-1.5 text-[11px] font-semibold tracking-[0.2em] text-burgundy-300">{eyebrow}</p>}
        <h2 className="text-base font-semibold text-snow sm:text-lg">{title}</h2>
      </div>
      {action}
    </div>
  );
}

export function Stat({ label, value, hint, tone = 'default', icon }: { label: string; value: string; hint?: string; tone?: 'default' | 'positive' | 'negative' | 'muted'; icon?: ReactNode }) {
  const color = tone === 'positive' ? 'text-success-300' : tone === 'negative' ? 'text-danger-300' : tone === 'muted' ? 'text-silver-300' : 'text-snow';
  return (
    <div className="rounded-2xl border hairline bg-ink/40 p-4">
      <div className="flex items-center gap-2 text-xs text-silver-400">
        {icon && <span className="text-indigo-300">{icon}</span>}
        {label}
      </div>
      <p className={`mt-2 truncate text-xl font-semibold tabular-nums sm:text-2xl ${color}`} dir="ltr" style={{ textAlign: 'start' }}>{value}</p>
      {hint && <p className="mt-1 text-[11px] text-silver-500">{hint}</p>}
    </div>
  );
}

export function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={active}
      className={`whitespace-nowrap rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${active ? 'border-indigo-400/60 bg-indigo-700/50 text-snow' : 'hairline bg-white/[0.02] text-silver-400 hover:text-snow'}`}>
      {children}
    </button>
  );
}

export function DetailRow({ label, value, mono = false }: { label: string; value: ReactNode; mono?: boolean }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b hairline py-3 text-sm last:border-0">
      <span className="text-silver-400">{label}</span>
      <span className={`text-end text-snow ${mono ? 'font-mono text-xs tracking-wide' : ''}`} dir={mono ? 'ltr' : undefined}>{value}</span>
    </div>
  );
}
