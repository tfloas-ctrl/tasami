import { useMemo, useRef, useState, type PointerEvent } from 'react';
import { useLang } from '@/lib/i18n';
import { formatDate, formatMoney } from '@/lib/format';

export type ChartPoint = { time: number; value: number; label: string };

const W = 640;
const H = 260;
const PAD = { top: 20, right: 16, bottom: 28, left: 72 };

export function BalanceChart({ points }: { points: ChartPoint[] }) {
  const { lang } = useLang();
  const ref = useRef<SVGSVGElement>(null);
  const [hover, setHover] = useState<number | null>(null);

  const geometry = useMemo(() => {
    const values = points.map((p) => p.value);
    let min = Math.min(...values);
    let max = Math.max(...values);
    if (min === max) {
      const pad = Math.abs(min) * 0.05 || 1;
      min -= pad;
      max += pad;
    }
    const span = max - min;
    min -= span * 0.08;
    max += span * 0.08;
    const t0 = points[0]?.time ?? 0;
    const t1 = points[points.length - 1]?.time ?? 1;
    const x = (time: number) => (t1 === t0 ? PAD.left + (W - PAD.left - PAD.right) / 2 : PAD.left + ((time - t0) / (t1 - t0)) * (W - PAD.left - PAD.right));
    const y = (value: number) => PAD.top + (1 - (value - min) / (max - min)) * (H - PAD.top - PAD.bottom);
    const coords = points.map((p) => ({ x: x(p.time), y: y(p.value) }));
    const line = coords.length === 1
      ? `M${PAD.left},${coords[0].y} L${W - PAD.right},${coords[0].y}`
      : coords.map((c, i) => `${i ? 'L' : 'M'}${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ');
    const base = H - PAD.bottom;
    const area = coords.length === 1
      ? `M${PAD.left},${coords[0].y} L${W - PAD.right},${coords[0].y} L${W - PAD.right},${base} L${PAD.left},${base} Z`
      : `${line} L${coords[coords.length - 1].x.toFixed(1)},${base} L${coords[0].x.toFixed(1)},${base} Z`;
    const ticks = [max, (max + min) / 2, min].map((v) => ({ v, y: y(v) }));
    return { coords, line, area, ticks };
  }, [points]);

  const onMove = (event: PointerEvent<SVGSVGElement>) => {
    const svg = ref.current;
    if (!svg || !geometry.coords.length) return;
    const rect = svg.getBoundingClientRect();
    const px = ((event.clientX - rect.left) / rect.width) * W;
    let best = 0;
    geometry.coords.forEach((c, i) => {
      if (Math.abs(c.x - px) < Math.abs(geometry.coords[best].x - px)) best = i;
    });
    setHover(best);
  };

  const active = hover !== null ? points[hover] : null;
  const activeCoord = hover !== null ? geometry.coords[hover] : null;
  const rising = points.length > 1 && points[points.length - 1].value >= points[0].value;
  const stroke = points.length < 2 ? '#9DA8FB' : rising ? '#93B4FD' : '#FB7185';

  return (
    <div className="relative" dir="ltr">
      <svg ref={ref} viewBox={`0 0 ${W} ${H}`} className="h-auto w-full touch-none select-none" role="img"
        aria-label="Balance chart" onPointerMove={onMove} onPointerLeave={() => setHover(null)}>
        <defs>
          <linearGradient id="bal-area" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#3B6EF0" stopOpacity=".35" />
            <stop offset="1" stopColor="#4F5BE6" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="bal-line" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#7480F5" />
            <stop offset="1" stopColor={stroke} />
          </linearGradient>
        </defs>
        {geometry.ticks.map((tick) => (
          <g key={tick.y}>
            <line x1={PAD.left} x2={W - PAD.right} y1={tick.y} y2={tick.y} stroke="rgba(215,212,221,.08)" strokeDasharray="3 5" />
            <text x={PAD.left - 10} y={tick.y + 4} textAnchor="end" fontSize="11" fill="#7A7487">{Math.round(tick.v).toLocaleString('en-US')}</text>
          </g>
        ))}
        <path d={geometry.area} fill="url(#bal-area)" />
        <path d={geometry.line} fill="none" stroke="url(#bal-line)" strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round" />
        {points.length > 0 && (
          <>
            <text x={PAD.left} y={H - 8} fontSize="11" fill="#7A7487">{formatDate(new Date(points[0].time).toISOString(), lang)}</text>
            <text x={W - PAD.right} y={H - 8} fontSize="11" textAnchor="end" fill="#7A7487">{formatDate(new Date(points[points.length - 1].time).toISOString(), lang)}</text>
          </>
        )}
        {activeCoord && (
          <g>
            <line x1={activeCoord.x} x2={activeCoord.x} y1={PAD.top} y2={H - PAD.bottom} stroke="rgba(215,212,221,.25)" />
            <circle cx={activeCoord.x} cy={activeCoord.y} r="5" fill="#0A1230" stroke="#F5F3F7" strokeWidth="2" />
          </g>
        )}
      </svg>
      {active && activeCoord && (
        <div className="glass-strong pointer-events-none absolute top-2 rounded-xl px-3 py-2 text-xs shadow-luxe"
          style={{ left: `${(activeCoord.x / W) * 100}%`, transform: `translateX(${activeCoord.x > W / 2 ? '-105%' : '5%'})` }}>
          <p className="text-silver-400">{active.label}</p>
          <p className="mt-0.5 font-semibold tabular-nums text-snow">{formatMoney(active.value, lang)}</p>
        </div>
      )}
    </div>
  );
}
