import { useMemo, useState, type PointerEvent } from 'react';
import { useLang } from '@/lib/i18n';
import { Callout, LessonSection, Panel, Prose, RangeField, Stat } from '../LessonKit';
import { clamp, extent, generateCandles, scale } from '../chartUtils';

const UP = '#4ADE80';
const DOWN = '#FB7185';

function CandleBuilder() {
  const { t } = useLang();
  const [v, setV] = useState({ o: 40, h: 82, l: 22, c: 68 });
  const update = (key: 'o' | 'h' | 'l' | 'c', value: number) =>
    setV((p) => {
      const n = { ...p, [key]: value };
      if (key === 'o' || key === 'c') {
        n.h = Math.max(n.h, n.o, n.c);
        n.l = Math.min(n.l, n.o, n.c);
      }
      if (key === 'h') n.h = Math.max(value, n.o, n.c);
      if (key === 'l') n.l = Math.min(value, n.o, n.c);
      return n;
    });

  const bull = v.c >= v.o;
  const color = bull ? UP : DOWN;
  const H = 320;
  const y = scale(0, 100, H - 20, 20);
  const cx = 110;
  const top = y(Math.max(v.o, v.c));
  const bodyH = Math.max(2, Math.abs(y(v.o) - y(v.c)));
  const labels = [
    { key: 'h', ar: 'القمة', en: 'High', val: v.h },
    { key: 'o', ar: 'الافتتاح', en: 'Open', val: v.o },
    { key: 'c', ar: 'الإغلاق', en: 'Close', val: v.c },
    { key: 'l', ar: 'القاع', en: 'Low', val: v.l },
  ];

  return (
    <Panel>
      <p className="eyebrow">{t('صانع الشمعة', 'Candle builder')}</p>
      <h3 className="mt-2 text-lg font-semibold">{t('ابنِ شمعتك وافهم مكوناتها', 'Build a candle and learn its anatomy')}</h3>
      <div className="mt-6 grid items-center gap-8 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="space-y-5">
          <RangeField label={t('الافتتاح (Open)', 'Open')} value={v.o} min={5} max={95} onChange={(n) => update('o', n)} />
          <RangeField label={t('القمة (High)', 'High')} value={v.h} min={5} max={100} onChange={(n) => update('h', n)} />
          <RangeField label={t('القاع (Low)', 'Low')} value={v.l} min={0} max={95} onChange={(n) => update('l', n)} />
          <RangeField label={t('الإغلاق (Close)', 'Close')} value={v.c} min={5} max={95} onChange={(n) => update('c', n)} />
          <div className={`rounded-2xl border px-4 py-3 text-sm ${bull ? 'border-success-500/30 bg-success-900/30 text-success-300' : 'border-danger-500/30 bg-danger-900/30 text-danger-300'}`} aria-live="polite">
            {bull
              ? t('شمعة صاعدة: الإغلاق أعلى من الافتتاح — المشترون سيطروا خلال الفترة.', 'Bullish candle: close above open — buyers controlled the period.')
              : t('شمعة هابطة: الإغلاق أدنى من الافتتاح — البائعون سيطروا خلال الفترة.', 'Bearish candle: close below open — sellers controlled the period.')}
          </div>
        </div>
        <div dir="ltr" className="relative mx-auto w-full max-w-[320px] rounded-3xl border hairline bg-ink/60 p-4">
          <svg viewBox={`0 0 300 ${H}`} className="h-auto w-full" role="img" aria-label={t('الشمعة', 'Candle')}>
            <defs>
              <filter id="m4glow" x="-50%" y="-50%" width="200%" height="200%">
                <feGaussianBlur stdDeviation="8" />
              </filter>
            </defs>
            <rect x={cx - 34} y={top} width={68} height={bodyH} rx={6} fill={color} opacity={0.35} filter="url(#m4glow)" />
            <line x1={cx} x2={cx} y1={y(v.h)} y2={y(v.l)} stroke={color} strokeWidth={3} strokeLinecap="round" style={{ transition: 'all .3s' }} />
            <rect x={cx - 30} y={top} width={60} height={bodyH} rx={5} fill={color} fillOpacity={bull ? 0.9 : 0.85} style={{ transition: 'all .3s' }} />
            {labels.map((lb) => (
              <g key={lb.key} style={{ transition: 'all .3s' }}>
                <line x1={cx + 36} x2={180} y1={y(lb.val)} y2={y(lb.val)} stroke="rgba(215,212,221,.25)" strokeDasharray="3 4" />
                <text x={186} y={y(lb.val) + 4} fill="#D7D4DD" fontSize="13" fontWeight={600}>
                  {t(lb.ar, lb.en)} · {lb.val}
                </text>
              </g>
            ))}
            <text x={cx - 46} y={(y(v.h) + top) / 2 + 4} fill="#7A7487" fontSize="10" textAnchor="end">
              {t('الظل', 'Wick')}
            </text>
            <text x={cx - 46} y={top + bodyH / 2 + 4} fill="#7A7487" fontSize="10" textAnchor="end">
              {t('الجسم', 'Body')}
            </text>
          </svg>
        </div>
      </div>
    </Panel>
  );
}

function HoverChart() {
  const { t } = useLang();
  const candles = useMemo(() => generateCandles(32, 41, { start: 1.085, vol: 0.0018, drift: 0.0002 }), []);
  const [idx, setIdx] = useState(candles.length - 1);
  const W = 640;
  const H = 240;
  const [lo, hi] = extent(candles.flatMap((c) => [c.h, c.l]), 0.08);
  const y = scale(lo, hi, H - 10, 10);
  const step = W / candles.length;
  const c = candles[idx];
  const onMove = (e: PointerEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const rel = ((e.clientX - rect.left) / rect.width) * W;
    setIdx(clamp(Math.floor(rel / step), 0, candles.length - 1));
  };
  const fmt = (n: number) => n.toFixed(4);

  return (
    <Panel>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow">{t('شارت تفاعلي', 'Interactive chart')}</p>
          <h3 className="mt-2 text-lg font-semibold">{t('مرّر فوق أي شمعة لقراءة بياناتها', 'Hover any candle to read its data')}</h3>
        </div>
        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${c.c >= c.o ? 'bg-success-900/60 text-success-300' : 'bg-danger-900/60 text-danger-300'}`}>
          {c.c >= c.o ? t('صاعدة', 'Bullish') : t('هابطة', 'Bearish')}
        </span>
      </div>
      <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label={t('افتتاح', 'Open')} value={fmt(c.o)} />
        <Stat label={t('قمة', 'High')} value={fmt(c.h)} />
        <Stat label={t('قاع', 'Low')} value={fmt(c.l)} />
        <Stat label={t('إغلاق', 'Close')} value={fmt(c.c)} tone={c.c >= c.o ? 'text-success-400' : 'text-danger-400'} />
      </div>
      <div dir="ltr" className="rounded-2xl border hairline bg-ink/60 p-2">
        <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full touch-none" onPointerMove={onMove} onPointerDown={onMove} role="img" aria-label={t('شارت الشموع', 'Candlestick chart')}>
          <rect x={idx * step} y={0} width={step} height={H} fill="rgba(116,128,245,.12)" />
          {candles.map((k, i) => {
            const col = k.c >= k.o ? UP : DOWN;
            const x = i * step + step / 2;
            return (
              <g key={i} opacity={i === idx ? 1 : 0.75}>
                <line x1={x} x2={x} y1={y(k.h)} y2={y(k.l)} stroke={col} strokeWidth={1.4} />
                <rect x={x - step * 0.3} y={y(Math.max(k.o, k.c))} width={step * 0.6} height={Math.max(1.5, Math.abs(y(k.o) - y(k.c)))} fill={col} rx={1.5} />
              </g>
            );
          })}
        </svg>
      </div>
    </Panel>
  );
}

export default function M4() {
  const { t } = useLang();
  return (
    <div className="space-y-14">
      <LessonSection eyebrow={t('الشموع اليابانية', 'Candlesticks')} title={t('أربعة أسعار في شكل واحد', 'Four prices in one shape')}>
        <Prose>
          <p>
            {t(
              'كل شمعة تلخّص حركة السعر خلال فترة زمنية محددة — دقيقة أو ساعة أو يوم. تُظهر أربعة أسعار: الافتتاح (أول سعر في الفترة)، والإغلاق (آخر سعر)، والقمة (أعلى سعر)، والقاع (أدنى سعر).',
              'Each candle summarizes price movement over a fixed period — a minute, an hour or a day. It shows four prices: open (first price of the period), close (last price), high (highest) and low (lowest).',
            )}
          </p>
          <p>
            {t(
              'الجسم هو المسافة بين الافتتاح والإغلاق، والظلال (الفتائل) تمتد إلى القمة والقاع. الشمعة الصاعدة تُغلق أعلى من افتتاحها، والهابطة تُغلق أدنى منه.',
              'The body spans open to close, and the wicks (shadows) extend to the high and low. A bullish candle closes above its open; a bearish one closes below it.',
            )}
          </p>
        </Prose>
      </LessonSection>
      <CandleBuilder />
      <HoverChart />
      <Callout tone="info" title={t('قراءة لا توقّع', 'Reading, not predicting')}>
        {t(
          'الشموع تصف ما حدث في الماضي. أنماطها قد تساعد في فهم سلوك السوق، لكنها لا تضمن ما سيحدث بعدها.',
          'Candles describe what already happened. Their patterns can help you understand market behavior, but they do not guarantee what comes next.',
        )}
      </Callout>
    </div>
  );
}
