import { useEffect, useState, type ReactNode } from 'react';
import { AlertTriangle, Info, ShieldAlert } from 'lucide-react';

export function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(() => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReduced(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);
  return reduced;
}

export function LessonSection({ eyebrow, title, children }: { eyebrow?: string; title: string; children: ReactNode }) {
  return (
    <section className="space-y-5">
      <div>
        {eyebrow && (
          <p className="eyebrow mb-3">
            <span className="h-px w-8 bg-burgundy-400/60" />
            {eyebrow}
          </p>
        )}
        <h2 className="text-xl font-semibold text-snow sm:text-2xl">{title}</h2>
      </div>
      {children}
    </section>
  );
}

export function Prose({ children }: { children: ReactNode }) {
  return <div className="max-w-3xl space-y-4 text-[15px] font-light leading-8 text-silver-200">{children}</div>;
}

export function Panel({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`glass gradient-border relative overflow-hidden rounded-3xl p-5 sm:p-7 ${className}`}>{children}</div>;
}

const calloutTones = {
  info: { box: 'border-indigo-400/25 bg-indigo-900/40', icon: 'text-indigo-300', Icon: Info },
  warning: { box: 'border-warning-500/25 bg-warning-900/30', icon: 'text-warning-300', Icon: AlertTriangle },
  danger: { box: 'border-danger-500/30 bg-danger-900/35', icon: 'text-danger-300', Icon: ShieldAlert },
};

export function Callout({ tone = 'info', title, children }: { tone?: keyof typeof calloutTones; title?: string; children: ReactNode }) {
  const meta = calloutTones[tone];
  return (
    <div className={`flex gap-4 rounded-2xl border px-5 py-4 ${meta.box}`}>
      <meta.Icon className={`mt-0.5 h-5 w-5 shrink-0 ${meta.icon}`} />
      <div className="space-y-1 text-sm leading-7 text-silver-200">
        {title && <p className="font-semibold text-snow">{title}</p>}
        <div>{children}</div>
      </div>
    </div>
  );
}

export function KeyPoints({ items }: { items: string[] }) {
  return (
    <ul className="grid gap-3 sm:grid-cols-2">
      {items.map((item, i) => (
        <li key={item} className="flex gap-3 rounded-2xl border hairline bg-white/[0.02] px-4 py-3 text-sm leading-7 text-silver-200">
          <span className="font-display text-lg leading-7 text-burgundy-300">{String(i + 1).padStart(2, '0')}</span>
          {item}
        </li>
      ))}
    </ul>
  );
}

type SegOption<T extends string> = { value: T; label: string };

export function Segmented<T extends string>({ options, value, onChange, label }: { options: SegOption<T>[]; value: T; onChange: (v: T) => void; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex flex-wrap gap-1 rounded-full border hairline bg-ink/60 p-1">
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(opt.value)}
            className={`rounded-full px-4 py-2 text-xs font-semibold transition-all duration-300 sm:text-sm ${
              active ? 'bg-gradient-to-l from-burgundy-600 to-indigo-600 text-snow shadow-glow' : 'text-silver-300 hover:bg-white/5 hover:text-snow'
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

export function RangeField({
  label,
  value,
  min,
  max,
  step = 1,
  onChange,
  display,
  accent = 'accent-indigo-400',
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (v: number) => void;
  display?: string;
  accent?: string;
}) {
  return (
    <label className="block">
      <span className="mb-2 flex items-center justify-between text-xs font-semibold text-silver-300">
        <span>{label}</span>
        <span className="font-display text-base text-snow" dir="ltr">
          {display ?? value}
        </span>
      </span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} className={`w-full cursor-pointer ${accent}`} />
    </label>
  );
}

export function Stat({ label, value, tone = 'text-snow', hint }: { label: string; value: string; tone?: string; hint?: string }) {
  return (
    <div className="rounded-2xl border hairline bg-ink/50 px-4 py-3">
      <p className="text-[11px] font-semibold uppercase tracking-wider text-silver-400">{label}</p>
      <p className={`mt-1 font-display text-2xl ${tone}`}>
        <span dir="ltr">{value}</span>
      </p>
      {hint && <p className="mt-1 text-xs text-silver-500">{hint}</p>}
    </div>
  );
}
