import { useMemo, useRef, useState, type PointerEvent } from 'react';
import { useLang } from '@/lib/i18n';
import { Callout, LessonSection, Panel, Prose, RangeField } from '../LessonKit';
import { clamp, generateCandles, scale } from '../chartUtils';

const W = 680;
const H = 300;
const MIN = 88;
const MAX = 112;

export default function M6() {
  const { t } = useLang();
  const candles = useMemo(() => generateCandles(56, 23, { start: 100, vol: 1.1, cycle: 18, cycleAmp: 7 }), []);
  const [support, setSupport] = useState(94);
  const [resistance, setResistance] = useState(106);
  const [dragging, setDragging] = useState<'s' | 'r' | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const y = scale(MIN, MAX, H - 12, 12);
  const toValue = scale(H - 12, 12, MIN, MAX);
  const step = (W - 60) / candles.length;
  const tol = 0.6;

  const setS = (v: number) => setSupport(clamp(Number(v.toFixed(1)), MIN + 1, resistance - 1));
  const setR = (v: number) => setResistance(clamp(Number(v.toFixed(1)), support + 1, MAX - 1));

  const onMove = (e: PointerEvent<SVGSVGElement>) => {
    if (!dragging || !svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const v = toValue(((e.clientY - rect.top) / rect.height) * H);
    if (dragging === 's') setS(v);
    else setR(v);
  };

  const touches = candles.map((c) => ({
    s: Math.abs(c.l - support) <= tol || (c.l < support && c.c > support),
    r: Math.abs(c.h - resistance) <= tol || (c.h > resistance && c.c < resistance),
  }));
  const sCount = touches.filter((x) => x.s).length;
  const rCount = touches.filter((x) => x.r).length;
  const breaks = candles.filter((c) => c.c > resistance + tol || c.c < support - tol).length;

  const handle = (kind: 's' | 'r', value: number, color: string, label: string) => (
    <g
      className="cursor-ns-resize"
      onPointerDown={(e) => {
        e.currentTarget.ownerSVGElement?.setPointerCapture(e.pointerId);
        setDragging(kind);
      }}
    >
      <rect x={0} y={y(value) - 10} width={W} height={20} fill="transparent" />
      <line x1={0} x2={W - 60} y1={y(value)} y2={y(value)} stroke={color} strokeWidth={dragging === kind ? 2.5 : 1.6} strokeDasharray="8 5" />
      <rect x={0} y={y(value) - 8} width={W - 60} height={16} fill={color} opacity={0.06} />
      <rect x={W - 58} y={y(value) - 11} width={56} height={22} rx={11} fill={color} />
      <text x={W - 30} y={y(value) + 4} textAnchor="middle" fontSize={11} fontWeight={700} fill="#08090D">
        {value.toFixed(1)}
      </text>
      <text x={8} y={y(value) - 12} fontSize={11} fontWeight={600} fill={color}>
        {label}
      </text>
    </g>
  );

  return (
    <div className="space-y-14">
      <LessonSection eyebrow={t('مناطق التفاعل', 'Reaction zones')} title={t('أين قد يتوقف السعر أو يرتد؟', 'Where might price pause or turn?')}>
        <Prose>
          <p>
            {t(
              'الدعم منطقة سعرية ظهر عندها اهتمام شرائي في الماضي فتوقف الهبوط أو ارتد. والمقاومة منطقة ظهر عندها ضغط بيعي فتوقف الصعود. كلما تكرر تفاعل السعر مع منطقة ما، زاد انتباه المتداولين لها.',
              'Support is a price area where buying interest appeared in the past and a decline paused or reversed. Resistance is an area where selling pressure appeared and a rise paused. The more often price reacts at an area, the more attention traders give it.',
            )}
          </p>
          <p>
            {t(
              'من الأفضل التفكير فيها كمناطق وليس خطوطاً دقيقة. وعندما يُكسر الدعم قد يتحول إلى مقاومة، والعكس صحيح.',
              'It is better to think of them as zones rather than exact lines. When support breaks it may later act as resistance, and vice versa.',
            )}
          </p>
        </Prose>
      </LessonSection>

      <Panel>
        <p className="eyebrow">{t('اسحب الخطوط', 'Drag the lines')}</p>
        <h3 className="mt-2 text-lg font-semibold">{t('ارسم الدعم والمقاومة بنفسك', 'Draw support and resistance yourself')}</h3>
        <div dir="ltr" className="mt-6 select-none rounded-2xl border hairline bg-ink/60 p-2">
          <svg
            ref={svgRef}
            viewBox={`0 0 ${W} ${H}`}
            className="h-auto w-full touch-none"
            onPointerMove={onMove}
            onPointerUp={() => setDragging(null)}
            onPointerCancel={() => setDragging(null)}
            role="img"
            aria-label={t('شارت الدعم والمقاومة', 'Support and resistance chart')}
          >
            {candles.map((c, i) => {
              const col = c.c >= c.o ? '#4ADE80' : '#FB7185';
              const x = i * step + step / 2;
              return (
                <g key={i} opacity={0.85}>
                  <line x1={x} x2={x} y1={y(c.h)} y2={y(c.l)} stroke={col} strokeWidth={1.2} />
                  <rect x={x - step * 0.3} y={y(Math.max(c.o, c.c))} width={step * 0.6} height={Math.max(1.5, Math.abs(y(c.o) - y(c.c)))} fill={col} rx={1} />
                  {touches[i].s && <circle cx={x} cy={y(c.l)} r={6} fill="none" stroke="#4ADE80" strokeWidth={1.5} className="animate-fade-in" />}
                  {touches[i].r && <circle cx={x} cy={y(c.h)} r={6} fill="none" stroke="#FB7185" strokeWidth={1.5} className="animate-fade-in" />}
                </g>
              );
            })}
            {handle('r', resistance, '#FB7185', t('مقاومة', 'Resistance'))}
            {handle('s', support, '#4ADE80', t('دعم', 'Support'))}
          </svg>
        </div>
        <div className="mt-6 grid gap-6 md:grid-cols-2">
          <RangeField label={t('مستوى المقاومة', 'Resistance level')} value={resistance} min={MIN + 2} max={MAX - 1} step={0.1} onChange={setR} display={resistance.toFixed(1)} accent="accent-danger-400" />
          <RangeField label={t('مستوى الدعم', 'Support level')} value={support} min={MIN + 1} max={MAX - 2} step={0.1} onChange={setS} display={support.toFixed(1)} accent="accent-success-400" />
        </div>
        <div className="mt-6 grid grid-cols-3 gap-3 text-center">
          <div className="rounded-2xl border hairline bg-ink/50 p-3">
            <p className="font-display text-2xl text-success-400">{sCount}</p>
            <p className="text-[11px] text-silver-400">{t('ملامسات الدعم', 'Support touches')}</p>
          </div>
          <div className="rounded-2xl border hairline bg-ink/50 p-3">
            <p className="font-display text-2xl text-danger-400">{rCount}</p>
            <p className="text-[11px] text-silver-400">{t('ملامسات المقاومة', 'Resistance touches')}</p>
          </div>
          <div className="rounded-2xl border hairline bg-ink/50 p-3">
            <p className="font-display text-2xl text-warning-300">{breaks}</p>
            <p className="text-[11px] text-silver-400">{t('إغلاقات خارج النطاق', 'Closes outside')}</p>
          </div>
        </div>
        <p className="mt-5 text-xs leading-6 text-silver-400">
          {t(
            'جرّب وضع الخطوط حيث يرتد السعر أكثر من مرة. الدوائر تشير إلى الشموع التي لامست المستوى أو اخترقته ثم عادت.',
            'Try placing the lines where price turned more than once. Circles mark candles that touched the level or pierced it and came back.',
          )}
        </p>
      </Panel>

      <Callout tone="warning" title={t('مناطق محتملة، لا ضمانات', 'Possible zones, not guarantees')}>
        {t(
          'الدعم والمقاومة مناطق قد يتفاعل عندها السعر، وليست ضماناً لارتداده. الكسر الحاد وارد في أي وقت، ولذلك تبقى إدارة المخاطر ووقف الخسارة ضرورية.',
          'Support and resistance are areas where price may react — not a guarantee it will. Sharp breaks can happen at any time, which is why risk management and stop losses remain essential.',
        )}
      </Callout>
    </div>
  );
}
