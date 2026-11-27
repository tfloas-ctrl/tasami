import { useMemo, useState } from 'react';
import { useLang } from '@/lib/i18n';
import { Callout, LessonSection, Panel, Prose, Segmented } from '../LessonKit';
import { linePath, mulberry32, scale, type Point } from '../chartUtils';

type Trend = 'up' | 'down' | 'side';

const swings: Record<Trend, number[]> = {
  up: [20, 40, 31, 55, 45, 70, 60, 86],
  down: [85, 62, 72, 47, 57, 33, 43, 16],
  side: [50, 69, 35, 70, 34, 68, 36, 66],
};

function swingLabel(trend: Trend, i: number, isHigh: boolean) {
  if (i < 2) return null;
  if (trend === 'up') return isHigh ? 'HH' : 'HL';
  if (trend === 'down') return isHigh ? 'LH' : 'LL';
  return isHigh ? 'R' : 'S';
}

export default function M5() {
  const { t } = useLang();
  const [trend, setTrend] = useState<Trend>('up');
  const W = 640;
  const H = 300;
  const padX = 30;
  const x = scale(0, swings[trend].length - 1, padX, W - padX);
  const y = scale(0, 100, H - 24, 24);

  const { path, anchors } = useMemo(() => {
    const rand = mulberry32(trend === 'up' ? 3 : trend === 'down' ? 9 : 15);
    const pts = swings[trend];
    const out: Point[] = [];
    pts.forEach((p, i) => {
      if (i === 0) {
        out.push([x(0), y(p)]);
        return;
      }
      const prev = pts[i - 1];
      for (let s = 1; s <= 4; s += 1) {
        const f = s / 4;
        const noise = s < 4 ? (rand() - 0.5) * 6 : 0;
        out.push([x(i - 1 + f), y(prev + (p - prev) * f + noise)]);
      }
    });
    const firstHigh = pts[1] > pts[0];
    return {
      path: linePath(out),
      anchors: pts.map((p, i) => ({ i, p, isHigh: firstHigh ? i % 2 === 1 : i % 2 === 0 })),
    };
  }, [trend, x, y]);

  const highs = anchors.filter((a) => a.isHigh);
  const lows = anchors.filter((a) => !a.isHigh);
  const guide =
    trend === 'up'
      ? linePath(lows.map((a) => [x(a.i), y(a.p)]))
      : trend === 'down'
        ? linePath(highs.map((a) => [x(a.i), y(a.p)]))
        : '';

  const copy: Record<Trend, [string, string]> = {
    up: [
      'الاتجاه الصاعد: قمم أعلى (HH) وقيعان أعلى (HL). كل تراجع يتوقف فوق القاع السابق، ما يعكس أن المشترين ما زالوا مسيطرين. ينتهي هذا الوصف عندما يكسر السعر آخر قاع أعلى.',
      'Uptrend: higher highs (HH) and higher lows (HL). Each pullback stops above the previous low, showing buyers remain in control. The description no longer holds once price breaks the last higher low.',
    ],
    down: [
      'الاتجاه الهابط: قمم أدنى (LH) وقيعان أدنى (LL). كل ارتداد يفشل تحت القمة السابقة، ما يعكس سيطرة البائعين. ينتهي هذا الوصف عندما يتجاوز السعر آخر قمة أدنى.',
      'Downtrend: lower highs (LH) and lower lows (LL). Each bounce fails below the previous high, showing sellers in control. The description no longer holds once price breaks above the last lower high.',
    ],
    side: [
      'الاتجاه العرضي: يتحرك السعر بين حدّين تقريبيين دون قمم أو قيعان أعلى أو أدنى بشكل واضح. يعكس توازناً نسبياً بين المشترين والبائعين، وقد يسبق حركة قوية في أي اتجاه.',
      'Sideways: price oscillates between rough boundaries without clear higher or lower swings. It reflects relative balance between buyers and sellers, and may precede a strong move in either direction.',
    ],
  };

  const stroke = trend === 'up' ? '#4ADE80' : trend === 'down' ? '#FB7185' : '#9DA8FB';

  return (
    <div className="space-y-14">
      <LessonSection eyebrow={t('هيكل السوق', 'Market structure')} title={t('القمم والقيعان تحكي القصة', 'Highs and lows tell the story')}>
        <Prose>
          <p>
            {t(
              'الاتجاه هو الوجهة العامة لحركة السعر عبر الزمن. أبسط طريقة لقراءته هي متابعة القمم والقيعان المتتالية بدلاً من التركيز على شمعة واحدة.',
              'A trend is the general direction of price over time. The simplest way to read it is to follow successive swing highs and lows rather than focusing on a single candle.',
            )}
          </p>
        </Prose>
      </LessonSection>

      <Panel>
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <Segmented
            label={t('نوع الاتجاه', 'Trend type')}
            value={trend}
            onChange={setTrend}
            options={[
              { value: 'up', label: t('صاعد', 'Uptrend') },
              { value: 'down', label: t('هابط', 'Downtrend') },
              { value: 'side', label: t('عرضي', 'Sideways') },
            ]}
          />
        </div>
        <div dir="ltr" className="rounded-2xl border hairline bg-ink/60 p-2">
          <svg key={trend} viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={t('رسم الاتجاه', 'Trend chart')}>
            <defs>
              <linearGradient id="m5fade" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor={stroke} stopOpacity=".18" />
                <stop offset="1" stopColor={stroke} stopOpacity="0" />
              </linearGradient>
            </defs>
            {[25, 50, 75].map((g) => (
              <line key={g} x1={0} x2={W} y1={y(g)} y2={y(g)} stroke="rgba(215,212,221,.06)" />
            ))}
            {trend === 'side' && (
              <g className="animate-fade-in" style={{ animationDelay: '1.2s' }}>
                <rect x={padX} y={y(70)} width={W - padX * 2} height={y(34) - y(70)} fill="rgba(157,168,251,.06)" />
                <line x1={padX} x2={W - padX} y1={y(70)} y2={y(70)} stroke="#FB7185" strokeDasharray="6 6" strokeOpacity=".6" />
                <line x1={padX} x2={W - padX} y1={y(34)} y2={y(34)} stroke="#4ADE80" strokeDasharray="6 6" strokeOpacity=".6" />
              </g>
            )}
            {guide && (
              <path d={guide} fill="none" stroke="#CDB48A" strokeWidth={1.5} strokeDasharray="6 6" strokeOpacity=".7" className="animate-fade-in" style={{ animationDelay: '1.4s' }} />
            )}
            <path d={path} fill="none" stroke={stroke} strokeWidth={3} strokeLinejoin="round" strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1} className="animate-draw-line" />
            {anchors.map((a) => {
              const lb = swingLabel(trend, a.i, a.isHigh);
              if (!lb) return null;
              const delay = `${0.3 + (a.i / anchors.length) * 2}s`;
              return (
                <g key={a.i} className="animate-fade-in" style={{ animationDelay: delay }}>
                  <circle cx={x(a.i)} cy={y(a.p)} r={5} fill="#08090D" stroke={stroke} strokeWidth={2} />
                  <rect x={x(a.i) - 17} y={a.isHigh ? y(a.p) - 32 : y(a.p) + 12} width={34} height={20} rx={10} fill="rgba(21,26,64,.9)" stroke="rgba(215,212,221,.15)" />
                  <text x={x(a.i)} y={a.isHigh ? y(a.p) - 18 : y(a.p) + 26} textAnchor="middle" fill="#F5F3F7" fontSize={11} fontWeight={600}>
                    {lb}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
        <p key={`${trend}-copy`} className="mt-6 animate-fade-in text-[15px] font-light leading-8 text-silver-200">
          {t(copy[trend][0], copy[trend][1])}
        </p>
      </Panel>

      <div className="grid gap-4 sm:grid-cols-3">
        {[
          [t('صاعد', 'Up'), 'HH + HL', 'text-success-300'],
          [t('هابط', 'Down'), 'LH + LL', 'text-danger-300'],
          [t('عرضي', 'Sideways'), t('نطاق', 'Range'), 'text-indigo-300'],
        ].map(([a, b, c]) => (
          <div key={a} className="rounded-2xl border hairline bg-white/[0.02] p-5">
            <p className="text-xs text-silver-400">{a}</p>
            <p className={`mt-1 font-display text-2xl ${c}`}>{b}</p>
          </div>
        ))}
      </div>

      <Callout tone="warning">
        {t(
          'الاتجاه وصف لما حدث حتى الآن، وقد يتغير في أي لحظة. لا يوجد اتجاه مضمون الاستمرار، والخسائر واردة حتى في الاتجاهات الواضحة.',
          'A trend describes what has happened so far and can change at any moment. No trend is guaranteed to continue, and losses can occur even in clear trends.',
        )}
      </Callout>
    </div>
  );
}
