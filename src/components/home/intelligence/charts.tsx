import { useId, type ReactNode } from 'react';
import type { Analysis } from './data';

const W = 600;
const H = 240;
const PAD = 16;

function scaler(values: number[], top = PAD, bottom = H - PAD) {
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;
  return (v: number) => bottom - ((v - min) / range) * (bottom - top);
}

function xAt(i: number, n: number) {
  return PAD + (i / (n - 1)) * (W - PAD * 2);
}

function linePath(values: (number | null)[], y: (v: number) => number, n = values.length) {
  let d = '';
  values.forEach((v, i) => {
    if (v === null) return;
    d += `${d ? 'L' : 'M'}${xAt(i, n).toFixed(1)},${y(v).toFixed(1)}`;
  });
  return d;
}

function Grid() {
  return (
    <g>
      {[0.2, 0.4, 0.6, 0.8].map((f) => (
        <line key={f} x1={PAD} x2={W - PAD} y1={H * f} y2={H * f} stroke="#D7D4DD" strokeOpacity=".06" strokeDasharray="3 6" />
      ))}
    </g>
  );
}

const draw = { strokeDasharray: 1, strokeDashoffset: 1 } as const;

function Frame({ children, label }: { children: ReactNode; label: string }) {
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-full w-full" role="img" aria-label={label}>
      <Grid />
      {children}
    </svg>
  );
}

export function MarketChart({ a, label }: { a: Analysis; label: string }) {
  const id = useId().replace(/:/g, '');
  const y = scaler(a.series);
  const price = linePath(a.series, y);
  const area = `${price}L${xAt(a.series.length - 1, a.series.length)},${H}L${PAD},${H}Z`;
  const lx = xAt(a.series.length - 1, a.series.length);
  return (
    <Frame label={label}>
      <defs>
        <linearGradient id={`area-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#7480F5" stopOpacity=".35" />
          <stop offset="1" stopColor="#7480F5" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#area-${id})`} className="animate-fade-in" />
      <path d={linePath(a.ma, y)} fill="none" stroke="#93B4FD" strokeWidth="1.4" strokeDasharray="5 5" className="animate-fade-in [animation-delay:.6s]" />
      <path d={price} fill="none" stroke="#C3CAFE" strokeWidth="2" pathLength={1} style={draw} className="animate-draw-line" strokeLinejoin="round" />
      <circle cx={lx} cy={y(a.last)} r="4" fill="#F5F3F7" className="animate-fade-in [animation-delay:1.6s]" />
      <circle cx={lx} cy={y(a.last)} r="10" fill="none" stroke="#9DA8FB" strokeOpacity=".5" className="animate-fade-in [animation-delay:1.6s]" />
    </Frame>
  );
}

export function TrendChart({ a, label }: { a: Analysis; label: string }) {
  const n = a.series.length;
  const y = scaler(a.series);
  const start = n - 40;
  const fit = (i: number) => a.trend.m * (i - start) + a.trend.b;
  const residuals = a.series.slice(start).map((v, k) => v - fit(start + k));
  const band = Math.sqrt(residuals.reduce((s, r) => s + r * r, 0) / residuals.length) * 1.6;
  const x1 = xAt(start, n);
  const x2 = xAt(n - 1, n);
  const channel = `M${x1},${y(fit(start) + band)}L${x2},${y(fit(n - 1) + band)}L${x2},${y(fit(n - 1) - band)}L${x1},${y(fit(start) - band)}Z`;
  const color = a.trendLabel === 'up' ? '#4ADE80' : a.trendLabel === 'down' ? '#FB7185' : '#D7D4DD';
  return (
    <Frame label={label}>
      <rect x={x1} y={PAD} width={x2 - x1} height={H - PAD * 2} fill="#4F5BE6" fillOpacity=".06" />
      <path d={channel} fill={color} fillOpacity=".08" stroke={color} strokeOpacity=".25" strokeDasharray="4 6" className="animate-fade-in [animation-delay:.9s]" />
      <path d={linePath(a.series, y)} fill="none" stroke="#9A94A6" strokeOpacity=".7" strokeWidth="1.5" pathLength={1} style={draw} className="animate-draw-line" />
      <line x1={x1} y1={y(fit(start))} x2={x2} y2={y(fit(n - 1))} stroke={color} strokeWidth="2.4" strokeLinecap="round" pathLength={1} style={draw} className="animate-draw-line [animation-delay:.8s]" />
    </Frame>
  );
}

export function VolatilityChart({ a, label }: { a: Analysis; label: string }) {
  const values = a.vol.map((v) => v ?? 0);
  const max = Math.max(...values) || 1;
  const n = values.length;
  const bw = (W - PAD * 2) / n;
  const avgY = H - PAD - (a.volAvg / max) * (H - PAD * 2);
  return (
    <Frame label={label}>
      {values.map((v, i) => {
        const h = (v / max) * (H - PAD * 2);
        const high = v > a.volAvg;
        return (
          <rect
            key={i}
            x={PAD + i * bw + bw * 0.18}
            y={H - PAD - h}
            width={bw * 0.64}
            height={h}
            rx="1"
            fill={high ? '#6090FA' : '#4F5BE6'}
            fillOpacity={high ? 0.85 : 0.6}
            style={{ transformOrigin: `0 ${H - PAD}px`, transformBox: 'view-box', animation: `tasami-bar .8s cubic-bezier(.2,.7,.2,1) ${i * 12}ms both` }}
          />
        );
      })}
      <line x1={PAD} x2={W - PAD} y1={avgY} y2={avgY} stroke="#F5F3F7" strokeOpacity=".5" strokeDasharray="6 6" className="animate-fade-in [animation-delay:1s]" />
    </Frame>
  );
}

export function RiskChart({ a, label }: { a: Analysis; label: string }) {
  const id = useId().replace(/:/g, '');
  const n = a.dd.length;
  const min = Math.min(...a.dd, -0.01);
  const y = (v: number) => PAD + (v / min) * (H - PAD * 2);
  const line = linePath(a.dd, y);
  const area = `${line}L${xAt(n - 1, n)},${PAD}L${PAD},${PAD}Z`;
  const worst = a.dd.indexOf(Math.min(...a.dd));
  return (
    <Frame label={label}>
      <defs>
        <linearGradient id={`dd-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3B6EF0" stopOpacity=".05" />
          <stop offset="1" stopColor="#3B6EF0" stopOpacity=".5" />
        </linearGradient>
      </defs>
      <line x1={PAD} x2={W - PAD} y1={PAD} y2={PAD} stroke="#D7D4DD" strokeOpacity=".35" />
      <path d={area} fill={`url(#dd-${id})`} className="animate-fade-in" />
      <path d={line} fill="none" stroke="#93B4FD" strokeWidth="1.8" pathLength={1} style={draw} className="animate-draw-line" />
      <g className="animate-fade-in [animation-delay:1.4s]">
        <line x1={xAt(worst, n)} x2={xAt(worst, n)} y1={PAD} y2={y(a.dd[worst])} stroke="#FB7185" strokeOpacity=".6" strokeDasharray="3 4" />
        <circle cx={xAt(worst, n)} cy={y(a.dd[worst])} r="5" fill="#FB7185" />
      </g>
    </Frame>
  );
}

export function PatternChart({ a, label }: { a: Analysis; label: string }) {
  const n = a.series.length;
  const y = scaler(a.series);
  const topHigh = a.highs.length ? Math.max(...a.highs.map((i) => a.series[i])) : a.max;
  const lowLow = a.lows.length ? Math.min(...a.lows.map((i) => a.series[i])) : a.min;
  return (
    <Frame label={label}>
      <rect x={PAD} y={y(topHigh) - 6} width={W - PAD * 2} height="12" fill="#6090FA" fillOpacity=".1" className="animate-fade-in [animation-delay:1s]" />
      <rect x={PAD} y={y(lowLow) - 6} width={W - PAD * 2} height="12" fill="#4F5BE6" fillOpacity=".14" className="animate-fade-in [animation-delay:1s]" />
      <path d={linePath(a.series, y)} fill="none" stroke="#D7D4DD" strokeWidth="1.6" pathLength={1} style={draw} className="animate-draw-line" />
      {a.highs.map((i, k) => (
        <path
          key={`h${i}`}
          d={`M${xAt(i, n)},${y(a.series[i]) - 14}l-5,-8h10z`}
          fill="#93B4FD"
          className="animate-fade-in"
          style={{ animationDelay: `${1.1 + k * 0.08}s` }}
        />
      ))}
      {a.lows.map((i, k) => (
        <path
          key={`l${i}`}
          d={`M${xAt(i, n)},${y(a.series[i]) + 14}l-5,8h10z`}
          fill="#9DA8FB"
          className="animate-fade-in"
          style={{ animationDelay: `${1.1 + k * 0.08}s` }}
        />
      ))}
    </Frame>
  );
}

function Dial({ value, title, caption, color, delay }: { value: number; title: string; caption: string; color: string; delay: number }) {
  const r = 34;
  const c = 2 * Math.PI * r;
  const clamped = Math.max(0.04, Math.min(1, value));
  return (
    <div className="flex flex-col items-center gap-2 text-center">
      <svg viewBox="0 0 84 84" className="h-20 w-20 -rotate-90" aria-hidden="true">
        <circle cx="42" cy="42" r={r} fill="none" stroke="#D7D4DD" strokeOpacity=".08" strokeWidth="5" />
        <circle
          cx="42"
          cy="42"
          r={r}
          fill="none"
          stroke={color}
          strokeWidth="5"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c}
          style={{ animation: `tasami-dial 1.4s cubic-bezier(.2,.7,.2,1) ${delay}ms forwards`, ['--dial-to' as string]: `${(c * (1 - clamped)).toFixed(2)}px` }}
        />
      </svg>
      <div>
        <p className="text-xs font-semibold text-snow">{title}</p>
        <p className="mt-0.5 text-[11px] text-silver-500">{caption}</p>
      </div>
    </div>
  );
}

export function SummaryDials({ a, t }: { a: Analysis; t: (ar: string, en: string) => string }) {
  const trendStrength = Math.min(1, Math.abs(a.trend.pctPerBar) / 0.25);
  const volRatio = Math.min(1, a.volLast / (a.volAvg * 2));
  const ddDepth = Math.min(1, Math.abs(a.maxDd) / 25);
  const maGap = Math.min(1, Math.abs(a.last / a.lastMa - 1) * 20);
  const trendText = a.trendLabel === 'up' ? t('ميل صاعد', 'Upward slope') : a.trendLabel === 'down' ? t('ميل هابط', 'Downward slope') : t('مسار عرضي', 'Sideways');
  return (
    <div className="grid h-full grid-cols-2 place-content-center gap-6 sm:grid-cols-4">
      <Dial value={trendStrength} title={t('ميل الاتجاه', 'Trend slope')} caption={trendText} color="#9DA8FB" delay={0} />
      <Dial value={volRatio} title={t('التذبذب الحالي', 'Current volatility')} caption={a.volLast > a.volAvg ? t('أعلى من المتوسط', 'Above average') : t('دون المتوسط', 'Below average')} color="#6090FA" delay={150} />
      <Dial value={ddDepth} title={t('أقصى تراجع', 'Max drawdown')} caption={`${a.maxDd.toFixed(1)}%`} color="#FB7185" delay={300} />
      <Dial value={maGap} title={t('البعد عن المتوسط', 'Distance from MA')} caption={a.aboveMa ? t('فوق المتوسط', 'Above MA') : t('تحت المتوسط', 'Below MA')} color="#D7D4DD" delay={450} />
    </div>
  );
}

export const chartKeyframes =
  '@keyframes tasami-bar{from{transform:scaleY(0)}to{transform:scaleY(1)}}@keyframes tasami-dial{to{stroke-dashoffset:var(--dial-to)}}';
