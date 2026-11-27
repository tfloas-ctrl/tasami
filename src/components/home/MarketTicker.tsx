import { useEffect, useRef, useState } from 'react';
import { ArrowDownRight, ArrowUpRight } from 'lucide-react';
import { useLang } from '@/lib/i18n';

type Instrument = { symbol: string; ar: string; en: string; base: number; digits: number; vol: number };

const instruments: Instrument[] = [
  { symbol: 'GOLD', ar: 'الذهب XAU/USD', en: 'Gold XAU/USD', base: 2350, digits: 2, vol: 0.0007 },
  { symbol: 'NASDAQ', ar: 'ناسداك المركب', en: 'Nasdaq Composite', base: 16800, digits: 2, vol: 0.0006 },
  { symbol: 'NAS100', ar: 'ناسداك 100', en: 'Nasdaq 100', base: 18400, digits: 2, vol: 0.0006 },
  { symbol: 'EUR/USD', ar: 'اليورو/الدولار', en: 'Euro / Dollar', base: 1.085, digits: 4, vol: 0.0003 },
  { symbol: 'BTC/USD', ar: 'بيتكوين', en: 'Bitcoin', base: 64000, digits: 0, vol: 0.0015 },
  { symbol: 'US30', ar: 'داو جونز 30', en: 'Dow Jones 30', base: 39000, digits: 0, vol: 0.0005 },
  { symbol: 'OIL', ar: 'النفط WTI', en: 'Crude oil WTI', base: 78.5, digits: 2, vol: 0.0009 },
];

const HISTORY = 24;

function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function initialHistory(inst: Instrument, index: number) {
  const rand = seeded(97 + index * 131);
  const points: number[] = [];
  let value = inst.base * (1 - inst.vol * 6);
  for (let i = 0; i < HISTORY; i += 1) {
    value *= 1 + (rand() - 0.48) * inst.vol * 2.2;
    points.push(value);
  }
  return points;
}

const fmt = (value: number, digits: number) =>
  new Intl.NumberFormat('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(value);

function AnimatedNumber({ value, digits }: { value: number; digits: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const previous = useRef(value);

  useEffect(() => {
    const node = ref.current;
    if (!node) return undefined;
    const from = previous.current;
    previous.current = value;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || from === value) {
      node.textContent = fmt(value, digits);
      return undefined;
    }
    const start = performance.now();
    let frame = 0;
    const step = (now: number) => {
      const p = Math.min(1, (now - start) / 700);
      const eased = 1 - Math.pow(1 - p, 3);
      node.textContent = fmt(from + (value - from) * eased, digits);
      if (p < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [value, digits]);

  return <span ref={ref}>{fmt(value, digits)}</span>;
}

function Sparkline({ points, up }: { points: number[]; up: boolean }) {
  const min = Math.min(...points);
  const max = Math.max(...points);
  const range = max - min || 1;
  const d = points.map((p, i) => `${((i / (points.length - 1)) * 64).toFixed(1)},${(20 - ((p - min) / range) * 18).toFixed(1)}`).join(' ');
  const color = up ? '#4ADE80' : '#FB7185';
  return (
    <svg viewBox="0 0 64 22" className="h-6 w-16 shrink-0" aria-hidden="true" fill="none">
      <polyline points={d} stroke={color} strokeOpacity=".85" strokeWidth="1.3" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}

function TickerItem({ inst, history }: { inst: Instrument; history: number[] }) {
  const { t } = useLang();
  const price = history[history.length - 1];
  const change = ((price - inst.base) / inst.base) * 100;
  const up = change >= 0;
  const Icon = up ? ArrowUpRight : ArrowDownRight;
  return (
    <div className="flex shrink-0 items-center gap-4 border-e hairline px-6 py-1" dir="ltr">
      <div className="flex flex-col leading-tight">
        <span className="font-display text-base font-semibold tracking-wider text-snow">{inst.symbol}</span>
        <span className="text-[10px] text-silver-500" dir="auto">{t(inst.ar, inst.en)}</span>
      </div>
      <Sparkline points={history} up={up} />
      <div className="flex flex-col items-end leading-tight">
        <span className="font-display text-base tabular-nums text-silver-100">
          <AnimatedNumber value={price} digits={inst.digits} />
        </span>
        <span className={`flex items-center gap-0.5 text-[11px] tabular-nums ${up ? 'text-success-400' : 'text-danger-400'}`}>
          <Icon className="h-3 w-3" aria-hidden="true" />
          {up ? '+' : ''}
          {change.toFixed(2)}%
        </span>
      </div>
    </div>
  );
}

export function MarketTicker() {
  const { t, dir } = useLang();
  const [histories, setHistories] = useState(() => instruments.map(initialHistory));
  useEffect(() => {
    const id = window.setInterval(() => {
      if (document.hidden) return;
      setHistories((current) =>
        current.map((points, i) => {
          const inst = instruments[i];
          const last = points[points.length - 1];
          const drift = (inst.base - last) / inst.base;
          const next = last * (1 + (Math.random() - 0.5) * inst.vol * 2 + drift * 0.08);
          return [...points.slice(1), next];
        }),
      );
    }, 3000);
    return () => window.clearInterval(id);
  }, []);

  const list = instruments.map((inst, i) => <TickerItem key={inst.symbol} inst={inst} history={histories[i]} />);

  return (
    <section aria-label={t('شريط أسعار توضيحي', 'Illustrative price ticker')} className="relative z-10 -mt-6 px-0 sm:px-5">
      <div className="glass mx-auto flex max-w-[1400px] overflow-hidden border-x-0 sm:rounded-2xl sm:border-x">
        <div
          className="group relative flex-1 overflow-hidden py-3 [mask-image:linear-gradient(to_right,transparent,black_6%,black_94%,transparent)]"
          aria-hidden="true"
        >
          <div className={`flex w-max ${dir === 'rtl' ? 'animate-marquee-rtl' : 'animate-marquee'} [animation-duration:55s] group-hover:[animation-play-state:paused]`}>
            <div className="flex">{list}</div>
            <div className="flex">{instruments.map((inst, i) => <TickerItem key={`dup-${inst.symbol}`} inst={inst} history={histories[i]} />)}</div>
          </div>
        </div>
        <p className="sr-only">
          {t(
            'شريط يعرض أرقاماً توضيحية متغيرة للذهب وناسداك واليورو دولار والبيتكوين، وليست أسعار سوق حقيقية.',
            'A ticker showing changing illustrative figures for gold, Nasdaq, EUR/USD and Bitcoin. These are not real market prices.',
          )}
        </p>
      </div>
    </section>
  );
}
