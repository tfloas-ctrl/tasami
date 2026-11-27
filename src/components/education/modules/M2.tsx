import { useEffect, useMemo, useRef, useState } from 'react';
import { useLang } from '@/lib/i18n';
import { Callout, LessonSection, Panel, Prose, RangeField, usePrefersReducedMotion } from '../LessonKit';
import { clamp, linePath, mulberry32, scale } from '../chartUtils';

const sessions = [
  { key: 'syd', ar: 'سيدني', en: 'Sydney', start: 1, end: 10, color: 'bg-indigo-400/70' },
  { key: 'tok', ar: 'طوكيو', en: 'Tokyo', start: 3, end: 12, color: 'bg-indigo-300/70' },
  { key: 'lon', ar: 'لندن', en: 'London', start: 11, end: 20, color: 'bg-burgundy-400/80' },
  { key: 'ny', ar: 'نيويورك', en: 'New York', start: 16, end: 25, color: 'bg-burgundy-300/80' },
];

function riyadhHour() {
  const d = new Date();
  return (d.getUTCHours() + 3 + d.getUTCMinutes() / 60) % 24;
}

function PressureDemo() {
  const { t } = useLang();
  const reduced = usePrefersReducedMotion();
  const [buyers, setBuyers] = useState(55);
  const [sellers, setSellers] = useState(45);
  const target = 100 + (buyers - sellers) * 0.4;
  const [history, setHistory] = useState<number[]>(() => Array.from({ length: 48 }, () => 100));
  const targetRef = useRef(target);
  targetRef.current = target;

  useEffect(() => {
    if (reduced) {
      setHistory((h) => [...h.slice(1), targetRef.current]);
      return undefined;
    }
    const rand = mulberry32(7);
    const id = window.setInterval(() => {
      setHistory((h) => {
        const last = h[h.length - 1];
        const next = last + (targetRef.current - last) * 0.18 + (rand() - 0.5) * 1.2;
        return [...h.slice(1), next];
      });
    }, 380);
    return () => window.clearInterval(id);
  }, [reduced]);

  useEffect(() => {
    if (reduced) setHistory((h) => [...h.slice(1), target]);
  }, [reduced, target]);

  const W = 520;
  const H = 200;
  const y = scale(70, 130, H - 16, 16);
  const x = scale(0, history.length - 1, 0, W - 70);
  const path = linePath(history.map((v, i) => [x(i), y(clamp(v, 70, 130))]));
  const last = history[history.length - 1];
  const buyShare = buyers + sellers === 0 ? 50 : (buyers / (buyers + sellers)) * 100;
  const verdict =
    Math.abs(buyers - sellers) < 6
      ? t('توازن نسبي — السعر يتذبذب قرب مستواه', 'Relative balance — price hovers near its level')
      : buyers > sellers
        ? t('ضغط شراء أكبر — السعر يميل للارتفاع', 'Stronger buying — price tends to rise')
        : t('ضغط بيع أكبر — السعر يميل للانخفاض', 'Stronger selling — price tends to fall');

  return (
    <Panel>
      <p className="eyebrow">{t('محاكاة العرض والطلب', 'Supply & demand simulator')}</p>
      <h3 className="mt-2 text-lg font-semibold">{t('غيّر قوة المشترين والبائعين', 'Change buyer and seller pressure')}</h3>
      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
        <div className="space-y-6">
          <RangeField label={t('المشترون (الطلب)', 'Buyers (demand)')} value={buyers} min={0} max={100} onChange={setBuyers} accent="accent-success-400" />
          <RangeField label={t('البائعون (العرض)', 'Sellers (supply)')} value={sellers} min={0} max={100} onChange={setSellers} accent="accent-danger-400" />
          <div>
            <p className="mb-2 text-xs font-semibold text-silver-300">{t('تدفق الأوامر', 'Order flow')}</p>
            <div className="relative flex h-3 overflow-hidden rounded-full bg-ink" dir="ltr">
              <div className="h-full bg-gradient-to-r from-success-600 to-success-400 transition-all duration-700" style={{ width: `${buyShare}%` }} />
              <div className="h-full flex-1 bg-gradient-to-r from-danger-400 to-danger-600" />
              <div className="absolute inset-0 animate-shimmer bg-[linear-gradient(90deg,transparent,rgba(255,255,255,.18),transparent)] bg-[length:200%_100%]" />
            </div>
            <div className="mt-2 flex justify-between text-[11px] text-silver-400" dir="ltr">
              <span className="text-success-300">{buyShare.toFixed(0)}% {t('شراء', 'buy')}</span>
              <span className="text-danger-300">{(100 - buyShare).toFixed(0)}% {t('بيع', 'sell')}</span>
            </div>
          </div>
          <p className="rounded-2xl border hairline bg-ink/50 px-4 py-3 text-sm text-silver-200" aria-live="polite">
            {verdict}
          </p>
        </div>
        <div dir="ltr" className="rounded-2xl border hairline bg-ink/60 p-3">
          <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={t('رسم السعر', 'Price chart')}>
            <defs>
              <linearGradient id="m2line" x1="0" x2="1">
                <stop offset="0" stopColor="#7480F5" />
                <stop offset="1" stopColor="#93B4FD" />
              </linearGradient>
            </defs>
            {[80, 100, 120].map((v) => (
              <g key={v}>
                <line x1={0} x2={W - 70} y1={y(v)} y2={y(v)} stroke="rgba(215,212,221,.07)" />
                <text x={W - 64} y={y(v) + 4} fill="#7A7487" fontSize="11">
                  {v}
                </text>
              </g>
            ))}
            <line x1={0} x2={W - 70} y1={y(target)} y2={y(target)} stroke="#CDB48A" strokeDasharray="4 6" strokeOpacity=".5" />
            <path d={path} fill="none" stroke="url(#m2line)" strokeWidth="2.5" strokeLinejoin="round" />
            <circle cx={W - 70} cy={y(clamp(last, 70, 130))} r="5" fill="#F5F3F7" />
            <circle cx={W - 70} cy={y(clamp(last, 70, 130))} r="11" fill="#F5F3F7" opacity=".15" />
          </svg>
          <p className="px-1 pt-2 text-[11px] text-silver-500">{t('الخط المتقطع: مستوى التوازن الحالي', 'Dashed line: current balance level')}</p>
        </div>
      </div>
    </Panel>
  );
}

function SessionsTimeline() {
  const { t } = useLang();
  const [now, setNow] = useState(riyadhHour);
  useEffect(() => {
    const id = window.setInterval(() => setNow(riyadhHour()), 60000);
    return () => window.clearInterval(id);
  }, []);
  const pct = (h: number) => `${(h / 24) * 100}%`;
  const segments = useMemo(
    () =>
      sessions.flatMap((s) =>
        s.end > 24
          ? [
              { ...s, from: s.start, to: 24 },
              { ...s, from: 0, to: s.end - 24 },
            ]
          : [{ ...s, from: s.start, to: s.end }],
      ),
    [],
  );

  return (
    <Panel>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow">{t('بتوقيت الرياض', 'Riyadh time')}</p>
          <h3 className="mt-2 text-lg font-semibold">{t('جلسات التداول العالمية', 'Global trading sessions')}</h3>
        </div>
        <span className="text-xs text-silver-400">{t('أوقات تقريبية وتتغير بساعة مع التوقيت الصيفي', 'Approximate; shift by an hour with daylight saving')}</span>
      </div>
      <div dir="ltr" className="relative">
        <div className="space-y-3">
          {sessions.map((s) => (
            <div key={s.key} className="grid grid-cols-[72px_1fr] items-center gap-3">
              <span className="text-xs font-semibold text-silver-300">{t(s.ar, s.en)}</span>
              <div className="relative h-7 rounded-lg bg-white/[0.03]">
                {segments
                  .filter((seg) => seg.key === s.key)
                  .map((seg) => (
                    <div key={seg.from} className={`absolute inset-y-1 rounded-md ${s.color}`} style={{ left: pct(seg.from), width: pct(seg.to - seg.from) }} />
                  ))}
              </div>
            </div>
          ))}
          <div className="grid grid-cols-[72px_1fr] items-center gap-3">
            <span className="text-[11px] text-champagne-300">{t('تداخل', 'Overlap')}</span>
            <div className="relative h-4">
              <div className="absolute inset-y-0 rounded bg-champagne-400/40" style={{ left: pct(11), width: pct(1) }} />
              <div className="absolute inset-y-0 rounded bg-champagne-400/70" style={{ left: pct(16), width: pct(4) }} />
            </div>
          </div>
        </div>
        <div className="pointer-events-none absolute inset-y-0 start-[84px] end-0">
          <div className="absolute inset-y-0 w-px bg-snow/70" style={{ left: pct(now) }}>
            <span className="absolute -top-5 -translate-x-1/2 whitespace-nowrap rounded bg-snow px-1.5 text-[10px] font-semibold text-ink">{t('الآن', 'Now')}</span>
          </div>
        </div>
        <div className="mt-3 grid grid-cols-[72px_1fr] gap-3">
          <span />
          <div className="flex justify-between text-[10px] text-silver-500">
            {[0, 4, 8, 12, 16, 20, 24].map((h) => (
              <span key={h}>{String(h).padStart(2, '0')}:00</span>
            ))}
          </div>
        </div>
      </div>
      <p className="mt-6 text-sm leading-7 text-silver-300">
        {t(
          'تداخل جلستي لندن ونيويورك (نحو 4 مساءً إلى 8 مساءً بتوقيت الرياض) غالباً ما يشهد أعلى سيولة ونشاط في سوق العملات، بينما تكون الحركة أهدأ عادةً في ساعات الجلسة الآسيوية.',
          'The London–New York overlap (around 4 pm to 8 pm Riyadh time) often sees the highest liquidity and activity in forex, while the Asian session is usually calmer.',
        )}
      </p>
    </Panel>
  );
}

export default function M2() {
  const { t } = useLang();
  return (
    <div className="space-y-14">
      <LessonSection eyebrow={t('الأساس', 'Foundation')} title={t('مشترون وبائعون في كل لحظة', 'Buyers and sellers, every moment')}>
        <Prose>
          <p>
            {t(
              'السوق مكان يلتقي فيه من يريد الشراء بمن يريد البيع. كل صفقة تحتاج طرفين: مشترٍ يقبل سعراً، وبائع يقبل نفس السعر. السعر الذي تراه على الشاشة هو آخر سعر اتفق عليه الطرفان.',
              'A market is where those who want to buy meet those who want to sell. Every trade needs two sides: a buyer and a seller agreeing on the same price. The price you see on screen is the last price both sides agreed on.',
            )}
          </p>
          <p>
            {t(
              'عندما يكون الطلب (رغبة الشراء) أقوى من العرض، يضطر المشترون لقبول أسعار أعلى فيرتفع السعر. وعندما يكون العرض أقوى، يقبل البائعون أسعاراً أقل فينخفض. هكذا يتكوّن السعر باستمرار.',
              'When demand (the desire to buy) is stronger than supply, buyers must accept higher prices and price rises. When supply is stronger, sellers accept lower prices and price falls. This is how price forms, continuously.',
            )}
          </p>
        </Prose>
      </LessonSection>

      <PressureDemo />

      <LessonSection eyebrow={t('السيولة', 'Liquidity')} title={t('ما معنى أن يكون السوق سائلاً؟', 'What makes a market liquid?')}>
        <Prose>
          <p>
            {t(
              'السيولة تعني سهولة الشراء أو البيع دون تحريك السعر كثيراً. الأسواق عالية السيولة فيها عدد كبير من المشاركين، فتكون الفروق بين سعري الشراء والبيع (السبريد) أضيق عادةً. في السيولة المنخفضة قد يتحرك السعر بحدة وقد يتم التنفيذ بسعر مختلف عن المتوقع.',
              'Liquidity means how easily you can buy or sell without moving the price much. Highly liquid markets have many participants, so the gap between buy and sell prices (the spread) is usually tighter. In thin liquidity, price can move sharply and orders may fill at a different price than expected.',
            )}
          </p>
        </Prose>
      </LessonSection>

      <SessionsTimeline />

      <Callout tone="warning" title={t('تذكير', 'Reminder')}>
        {t(
          'فهم آلية السوق لا يعني القدرة على توقع حركته. الأخبار والأحداث المفاجئة قد تغيّر التوازن في لحظات، وقد تحدث خسائر.',
          'Understanding how a market works does not mean you can predict it. News and surprise events can shift the balance in moments, and losses can occur.',
        )}
      </Callout>
    </div>
  );
}
