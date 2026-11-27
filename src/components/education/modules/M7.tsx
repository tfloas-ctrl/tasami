import { useMemo, useState } from 'react';
import { useLang } from '@/lib/i18n';
import { Callout, LessonSection, Panel, Prose, RangeField } from '../LessonKit';
import { extent, generateCloses, linePath, macd, rsi, scale, sma } from '../chartUtils';

const W = 680;
const N = 140;

function Toggle({ on, onClick, label, color }: { on: boolean; onClick: () => void; label: string; color: string }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold transition-all duration-300 ${on ? 'border-white/20 bg-white/10 text-snow' : 'hairline text-silver-400 hover:text-snow'}`}
    >
      <span className="h-2 w-2 rounded-full" style={{ background: on ? color : 'rgba(215,212,221,.25)' }} />
      {label}
    </button>
  );
}

export default function M7() {
  const { t } = useLang();
  const closes = useMemo(() => generateCloses(N, 77, { start: 100, vol: 1.3, cycle: 46, cycleAmp: 9, drift: 0.05 }), []);
  const [showMa, setShowMa] = useState(true);
  const [period, setPeriod] = useState(20);
  const [showRsi, setShowRsi] = useState(true);
  const [showMacd, setShowMacd] = useState(true);

  const ma = useMemo(() => sma(closes, period), [closes, period]);
  const r = useMemo(() => rsi(closes, 14), [closes]);
  const m = useMemo(() => macd(closes), [closes]);

  const x = scale(0, N - 1, 4, W - 44);
  const MH = 240;
  const [lo, hi] = extent(closes, 0.08);
  const y = scale(lo, hi, MH - 8, 8);
  const priceLine = linePath(closes.map((v, i) => [x(i), y(v)]));
  const maLine = linePath(ma.map((v, i) => [x(i), y(v)]));

  const RH = 110;
  const ry = scale(0, 100, RH - 6, 6);
  const rsiLine = linePath(r.map((v, i) => [x(i), ry(v)]));

  const HH = 110;
  const histMax = Math.max(...m.hist.slice(26).map(Math.abs), 0.01);
  const lineMax = Math.max(...m.line.slice(26).map(Math.abs), ...m.signal.slice(26).map(Math.abs), 0.01);
  const span = Math.max(histMax, lineMax);
  const hy = scale(-span, span, HH - 6, 6);
  const bw = (W - 48) / N;

  const lastRsi = r[r.length - 1];
  const lastMa = ma[ma.length - 1];
  const lastClose = closes[closes.length - 1];

  return (
    <div className="space-y-14">
      <LessonSection eyebrow={t('أدوات مساعدة', 'Supporting tools')} title={t('مؤشرات تُحسب من السعر نفسه', 'Indicators computed from price itself')}>
        <Prose>
          <p>
            {t(
              'المؤشرات الفنية معادلات رياضية تُطبَّق على بيانات السعر السابقة. لا تضيف معلومات جديدة، بل تعيد عرض السعر بطريقة قد تساعد على رؤية الاتجاه أو الزخم بوضوح أكبر.',
              'Technical indicators are mathematical formulas applied to past price data. They add no new information; they re-present price in a way that may help you see trend or momentum more clearly.',
            )}
          </p>
        </Prose>
        <div className="grid gap-4 md:grid-cols-3">
          {[
            [t('المتوسط المتحرك (MA)', 'Moving average (MA)'), t('متوسط أسعار الإغلاق لعدد محدد من الفترات. يُنعّم الحركة ويساعد على رؤية الاتجاه العام، لكنه متأخر بطبيعته.', 'The average close over a set number of periods. It smooths movement and helps show the general trend, but it lags by nature.')],
            [t('مؤشر القوة النسبية (RSI)', 'Relative Strength Index (RSI)'), t('يقيس سرعة وقوة التحركات بين 0 و100. فوق 70 يُعتبر تشبعاً شرائياً وتحت 30 تشبعاً بيعياً — وقد يبقى كذلك طويلاً.', 'Measures the speed and strength of moves from 0 to 100. Above 70 is called overbought and below 30 oversold — and it can stay there for long.')],
            ['MACD', t('الفرق بين متوسطين أسيّين (12 و26) مع خط إشارة (9). الأعمدة تُظهر الفرق بين الخطين كمقياس للزخم.', 'The difference between two exponential averages (12 and 26) plus a signal line (9). The histogram shows the gap between them as a momentum gauge.')],
          ].map(([title, body]) => (
            <div key={title} className="rounded-2xl border hairline bg-white/[0.02] p-5">
              <p className="font-semibold text-snow">{title}</p>
              <p className="mt-2 text-sm leading-7 text-silver-300">{body}</p>
            </div>
          ))}
        </div>
      </LessonSection>

      <Panel>
        <div className="mb-5 flex flex-wrap items-center gap-2">
          <Toggle on={showMa} onClick={() => setShowMa((v) => !v)} label={`MA ${period}`} color="#CDB48A" />
          <Toggle on={showRsi} onClick={() => setShowRsi((v) => !v)} label="RSI 14" color="#9DA8FB" />
          <Toggle on={showMacd} onClick={() => setShowMacd((v) => !v)} label="MACD 12·26·9" color="#93B4FD" />
        </div>
        {showMa && (
          <div className="mb-5 max-w-sm">
            <RangeField label={t('فترة المتوسط', 'MA period')} value={period} min={5} max={50} onChange={setPeriod} accent="accent-champagne-400" />
          </div>
        )}
        <div dir="ltr" className="space-y-2 rounded-2xl border hairline bg-ink/60 p-2">
          <svg viewBox={`0 0 ${W} ${MH}`} className="h-auto w-full" role="img" aria-label={t('السعر', 'Price')}>
            {[0.25, 0.5, 0.75].map((f) => (
              <line key={f} x1={0} x2={W - 44} y1={MH * f} y2={MH * f} stroke="rgba(215,212,221,.06)" />
            ))}
            <path d={priceLine} fill="none" stroke="#D7D4DD" strokeWidth={1.6} />
            {showMa && <path d={maLine} fill="none" stroke="#CDB48A" strokeWidth={2.2} className="transition-all duration-300" />}
            <text x={W - 40} y={y(lastClose) + 4} fontSize={10} fill="#F5F3F7">
              {lastClose.toFixed(1)}
            </text>
          </svg>
          {showRsi && (
            <svg viewBox={`0 0 ${W} ${RH}`} className="h-auto w-full animate-fade-in border-t hairline" role="img" aria-label="RSI">
              <rect x={0} y={ry(70)} width={W - 44} height={ry(30) - ry(70)} fill="rgba(79,91,230,.08)" />
              <line x1={0} x2={W - 44} y1={ry(70)} y2={ry(70)} stroke="#FB7185" strokeDasharray="4 4" strokeOpacity=".6" />
              <line x1={0} x2={W - 44} y1={ry(30)} y2={ry(30)} stroke="#4ADE80" strokeDasharray="4 4" strokeOpacity=".6" />
              <text x={W - 40} y={ry(70) + 4} fontSize={10} fill="#FB7185">70</text>
              <text x={W - 40} y={ry(30) + 4} fontSize={10} fill="#4ADE80">30</text>
              <path d={rsiLine} fill="none" stroke="#9DA8FB" strokeWidth={1.6} />
              <text x={6} y={14} fontSize={10} fill="#9A94A6">RSI 14</text>
            </svg>
          )}
          {showMacd && (
            <svg viewBox={`0 0 ${W} ${HH}`} className="h-auto w-full animate-fade-in border-t hairline" role="img" aria-label="MACD">
              <line x1={0} x2={W - 44} y1={hy(0)} y2={hy(0)} stroke="rgba(215,212,221,.15)" />
              {m.hist.map((v, i) =>
                i < 26 ? null : (
                  <rect key={i} x={x(i) - bw * 0.35} width={bw * 0.7} y={Math.min(hy(v), hy(0))} height={Math.abs(hy(v) - hy(0))} fill={v >= 0 ? '#4ADE80' : '#FB7185'} opacity={0.55} />
                ),
              )}
              <path d={linePath(m.line.map((v, i) => [x(i), i < 26 ? NaN : hy(v)]))} fill="none" stroke="#93B4FD" strokeWidth={1.5} />
              <path d={linePath(m.signal.map((v, i) => [x(i), i < 26 ? NaN : hy(v)]))} fill="none" stroke="#7480F5" strokeWidth={1.5} />
              <text x={6} y={14} fontSize={10} fill="#9A94A6">MACD</text>
            </svg>
          )}
        </div>
        <div className="mt-5 grid gap-3 text-sm sm:grid-cols-2">
          {showMa && Number.isFinite(lastMa) && (
            <p className="rounded-2xl border hairline bg-ink/50 px-4 py-3 text-silver-200">
              {lastClose > lastMa
                ? t('السعر الأخير فوق المتوسط — قد يُقرأ كميل صاعد، لا كإشارة مؤكدة.', 'Last price is above the MA — may be read as an upward bias, not a confirmed signal.')
                : t('السعر الأخير تحت المتوسط — قد يُقرأ كميل هابط، لا كإشارة مؤكدة.', 'Last price is below the MA — may be read as a downward bias, not a confirmed signal.')}
            </p>
          )}
          {showRsi && (
            <p className="rounded-2xl border hairline bg-ink/50 px-4 py-3 text-silver-200">
              RSI: <span className="font-display text-base text-snow">{lastRsi.toFixed(1)}</span> —{' '}
              {lastRsi > 70 ? t('منطقة تشبع شرائي', 'overbought zone') : lastRsi < 30 ? t('منطقة تشبع بيعي', 'oversold zone') : t('منطقة محايدة', 'neutral zone')}
            </p>
          )}
        </div>
      </Panel>

      <Callout tone="danger" title={t('ليست أدوات تنبؤ مضمونة', 'Not guaranteed predictors')}>
        {t(
          'المؤشرات تتأخر عن السعر، وقد تعطي إشارات متضاربة أو خاطئة، خاصة في الأسواق العرضية أو عند الأخبار. استخدمها كأدوات مساعدة ضمن خطة متكاملة لإدارة المخاطر، فالخسائر ممكنة دائماً.',
          'Indicators lag price and can give conflicting or false signals, especially in ranging markets or around news. Use them as supporting tools within a complete risk plan — losses are always possible.',
        )}
      </Callout>
    </div>
  );
}
