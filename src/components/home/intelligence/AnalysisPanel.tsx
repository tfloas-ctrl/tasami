import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { Activity, BarChart3, Gauge, Radar, ScanSearch, ShieldAlert, Sparkles } from 'lucide-react';
import { useLang } from '@/lib/i18n';
import { analyze, instrumentList, type Analysis, type InstrumentKey } from './data';
import { MarketChart, PatternChart, RiskChart, SummaryDials, TrendChart, VolatilityChart, chartKeyframes } from './charts';

type TabKey = 'market' | 'trend' | 'volatility' | 'risk' | 'patterns' | 'summary';

const tabs: { key: TabKey; ar: string; en: string; icon: typeof Activity }[] = [
  { key: 'market', ar: 'تحليل السوق', en: 'Market analysis', icon: BarChart3 },
  { key: 'trend', ar: 'رصد الاتجاه', en: 'Trend detection', icon: Activity },
  { key: 'volatility', ar: 'تحليل التذبذب', en: 'Volatility analysis', icon: Gauge },
  { key: 'risk', ar: 'الوعي بالمخاطر', en: 'Risk awareness', icon: ShieldAlert },
  { key: 'patterns', ar: 'استكشاف الأنماط الفنية', en: 'Pattern exploration', icon: ScanSearch },
  { key: 'summary', ar: 'ملخص السوق', en: 'Market summary', icon: Sparkles },
];

function useTypewriter(text: string) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setCount(text.length);
      return undefined;
    }
    setCount(0);
    const id = window.setInterval(() => {
      setCount((c) => {
        if (c >= text.length) {
          window.clearInterval(id);
          return c;
        }
        return c + 2;
      });
    }, 22);
    return () => window.clearInterval(id);
  }, [text]);
  return text.slice(0, count);
}

function describe(tab: TabKey, a: Analysis, name: string, digits: number, t: (ar: string, en: string) => string) {
  const n = (v: number, d = 2) => v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
  const trendAr = a.trendLabel === 'up' ? 'صاعداً' : a.trendLabel === 'down' ? 'هابطاً' : 'عرضياً';
  const trendEn = a.trendLabel === 'up' ? 'upward' : a.trendLabel === 'down' ? 'downward' : 'sideways';
  const volHigh = a.volLast > a.volAvg;
  switch (tab) {
    case 'market':
      return t(
        `في البيانات التوضيحية لـ${name}، يظهر السعر ${a.aboveMa ? 'فوق' : 'تحت'} متوسطه المتحرك لـ20 فترة، وقد تغيّر بنسبة ${n(a.change)}% منذ بداية العينة.`,
        `In the ${name} sample data, price sits ${a.aboveMa ? 'above' : 'below'} its 20-period moving average and has changed ${n(a.change)}% since the start of the sample.`,
      );
    case 'trend':
      return t(
        `خلال آخر 40 فترة من العينة، اتخذ خط الانحدار مساراً ${trendAr} بمتوسط ${n(a.trend.pctPerBar, 3)}% لكل فترة. هذا وصف لما حدث في البيانات، وليس مؤشراً على ما سيحدث.`,
        `Over the last 40 sample periods, the regression line took a ${trendEn} path averaging ${n(a.trend.pctPerBar, 3)}% per period. This describes what happened in the data, not what will happen.`,
      );
    case 'volatility':
      return t(
        `بلغ التذبذب في آخر 10 فترات ${n(a.volLast)}% مقابل متوسط ${n(a.volAvg)}% في العينة، أي ${volHigh ? 'أعلى' : 'أقل'} من المعتاد ضمن هذه البيانات.`,
        `Volatility over the last 10 periods was ${n(a.volLast)}% versus a sample average of ${n(a.volAvg)}% — ${volHigh ? 'higher' : 'lower'} than usual within this data.`,
      );
    case 'risk':
      return t(
        `أقصى تراجع من قمة إلى قاع في العينة بلغ ${n(a.maxDd)}%. فهم حجم التراجعات المحتملة يساعد على تحديد حجم المركز ووقف الخسارة بوعي، ولا يلغي المخاطرة.`,
        `The largest peak-to-trough decline in the sample was ${n(a.maxDd)}%. Understanding possible drawdowns helps size positions and stops consciously — it never removes risk.`,
      );
    case 'patterns':
      return t(
        `رُصدت ${a.highs.length} قمم محلية و${a.lows.length} قيعان محلية في العينة. المناطق المظللة تمثل أعلى قمة وأدنى قاع ضمن البيانات، وهي مراجع تعليمية وليست مستويات مضمونة.`,
        `${a.highs.length} local highs and ${a.lows.length} local lows were identified in the sample. Shaded zones mark the highest high and lowest low in the data — educational references, not guaranteed levels.`,
      );
    default:
      return t(
        `ملخص العينة التوضيحية لـ${name}: تراوح السعر بين ${n(a.min, digits)} و${n(a.max, digits)}، واتخذ آخر جزء منها مساراً ${trendAr}، مع تذبذب ${volHigh ? 'أعلى' : 'أقل'} من متوسطه، وأقصى تراجع ${n(a.maxDd)}%. تُعرض هذه القراءة لأغراض تعليمية فقط.`,
        `Summary of the ${name} illustrative sample: price ranged between ${n(a.min, digits)} and ${n(a.max, digits)}, the latest segment followed a ${trendEn} path, volatility was ${volHigh ? 'above' : 'below'} its average and the maximum drawdown was ${n(a.maxDd)}%. Shown for educational purposes only.`,
      );
  }
}

export function AnalysisPanel() {
  const { t, lang } = useLang();
  const [tab, setTab] = useState<TabKey>('market');
  const [instrument, setInstrument] = useState<InstrumentKey>('GOLD');
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const analyses = useMemo(() => Object.fromEntries(instrumentList.map((i) => [i.key, analyze(i.key)])) as Record<InstrumentKey, Analysis>, []);
  const inst = instrumentList.find((i) => i.key === instrument) ?? instrumentList[0];
  const a = analyses[instrument];
  const name = t(inst.ar, inst.en);
  const text = describe(tab, a, name, inst.digits, t);
  const typed = useTypewriter(tab === 'summary' ? text : '');
  const activeTab = tabs.find((x) => x.key === tab) ?? tabs[0];
  const chartLabel = t(`رسم توضيحي: ${activeTab.ar} — ${name}`, `Illustrative chart: ${activeTab.en} — ${name}`);
  const fmt = (v: number, d = inst.digits) => v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });

  const onTabKey = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const forward = lang === 'ar' ? 'ArrowLeft' : 'ArrowRight';
    const back = lang === 'ar' ? 'ArrowRight' : 'ArrowLeft';
    let next = -1;
    if (event.key === forward) next = (index + 1) % tabs.length;
    if (event.key === back) next = (index - 1 + tabs.length) % tabs.length;
    if (event.key === 'Home') next = 0;
    if (event.key === 'End') next = tabs.length - 1;
    if (next < 0) return;
    event.preventDefault();
    setTab(tabs[next].key);
    tabRefs.current[next]?.focus();
  };

  const chart = {
    market: <MarketChart a={a} label={chartLabel} />,
    trend: <TrendChart a={a} label={chartLabel} />,
    volatility: <VolatilityChart a={a} label={chartLabel} />,
    risk: <RiskChart a={a} label={chartLabel} />,
    patterns: <PatternChart a={a} label={chartLabel} />,
    summary: <SummaryDials a={a} t={t} />,
  }[tab];

  return (
    <div className="glass-strong relative overflow-hidden rounded-3xl shadow-luxe">
      <style>{chartKeyframes}</style>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b hairline px-5 py-4 sm:px-6">
        <div className="flex items-center gap-3">
          <span className="flex gap-1.5" aria-hidden="true">
            <span className="h-2 w-2 rounded-full bg-burgundy-400/70" />
            <span className="h-2 w-2 rounded-full bg-silver-500/60" />
            <span className="h-2 w-2 rounded-full bg-indigo-400/70" />
          </span>
          <p className="text-sm font-semibold text-snow">
            {t('واجهة التحليل', 'Analysis interface')}
            <span className="ms-2 font-display text-xs font-normal tracking-[0.2em] text-silver-500">TMF · DEMO</span>
          </p>
        </div>
        <div role="radiogroup" aria-label={t('اختر الأداة', 'Choose instrument')} className="flex rounded-full border hairline bg-ink/50 p-1" dir="ltr">
          {instrumentList.map((i) => (
            <button
              key={i.key}
              type="button"
              role="radio"
              aria-checked={instrument === i.key}
              onClick={() => setInstrument(i.key)}
              className={`rounded-full px-3 py-1.5 font-display text-xs font-semibold tracking-wider transition sm:px-3.5 ${
                instrument === i.key ? 'bg-indigo-600/70 text-snow shadow-glow' : 'text-silver-400 hover:text-snow'
              }`}
            >
              {i.label}
            </button>
          ))}
        </div>
      </div>

      <div role="tablist" aria-label={t('أنواع التحليل', 'Analysis types')} className="flex gap-1 overflow-x-auto border-b hairline px-3 py-2 [scrollbar-width:none] sm:px-4">
        {tabs.map((x, index) => {
          const Icon = x.icon;
          const selected = tab === x.key;
          return (
            <button
              key={x.key}
              ref={(el) => {
                tabRefs.current[index] = el;
              }}
              type="button"
              role="tab"
              id={`ai-tab-${x.key}`}
              aria-selected={selected}
              aria-controls="ai-tabpanel"
              tabIndex={selected ? 0 : -1}
              onClick={() => setTab(x.key)}
              onKeyDown={(e) => onTabKey(e, index)}
              className={`relative flex shrink-0 items-center gap-2 rounded-xl px-3.5 py-2.5 text-xs transition sm:text-sm ${
                selected ? 'bg-white/[0.06] text-snow' : 'text-silver-400 hover:bg-white/[0.03] hover:text-silver-200'
              }`}
            >
              <Icon className={`h-4 w-4 ${selected ? 'text-burgundy-300' : ''}`} aria-hidden="true" />
              {t(x.ar, x.en)}
              {selected && <span aria-hidden="true" className="absolute inset-x-3 -bottom-2 h-px bg-gradient-to-r from-burgundy-400 to-indigo-400" />}
            </button>
          );
        })}
      </div>

      <div id="ai-tabpanel" role="tabpanel" aria-labelledby={`ai-tab-${tab}`} className="p-5 sm:p-6">
        <div className="grid grid-cols-3 gap-3 text-start" dir="ltr">
          {[
            { k: t('آخر قيمة', 'Last value'), v: fmt(a.last) },
            { k: t('التغير في العينة', 'Sample change'), v: `${a.change >= 0 ? '+' : ''}${a.change.toFixed(2)}%`, tone: a.change >= 0 ? 'text-success-400' : 'text-danger-400' },
            { k: t('النطاق', 'Range'), v: `${fmt(a.min)} – ${fmt(a.max)}` },
          ].map((s) => (
            <div key={s.k} className="min-w-0 rounded-xl border hairline bg-ink/40 px-3 py-2.5">
              <p className="truncate text-[10px] uppercase tracking-wider text-silver-500" dir="auto">{s.k}</p>
              <p className={`mt-1 truncate font-display text-sm tabular-nums sm:text-base ${s.tone ?? 'text-snow'}`}>{s.v}</p>
            </div>
          ))}
        </div>

        <div key={`${tab}-${instrument}`} className={`relative mt-4 w-full rounded-2xl border hairline bg-ink/40 p-2 animate-fade-in ${tab === 'summary' ? 'px-4 py-10' : 'aspect-[5/2] min-h-[160px]'}`}>
          {chart}
          <span className="pointer-events-none absolute end-3 top-3 rounded-full bg-ink/70 px-2.5 py-1 text-[10px] text-warning-300">
            {t('بيانات توضيحية', 'Sample data')}
          </span>
        </div>

        <div className="mt-4 flex min-h-[96px] gap-3 rounded-2xl border hairline bg-gradient-to-br from-indigo-900/40 to-burgundy-950/40 p-4">
          <Radar className="mt-0.5 h-4 w-4 shrink-0 text-indigo-300" aria-hidden="true" />
          {tab === 'summary' ? (
            <p className="text-sm leading-loose text-silver-200">
              <span className="sr-only">{text}</span>
              <span aria-hidden="true">
                {typed}
                {typed.length < text.length && <span className="ms-0.5 inline-block h-4 w-px translate-y-0.5 animate-pulse bg-indigo-300" />}
              </span>
            </p>
          ) : (
            <p key={`${tab}-${instrument}-t`} className="animate-fade-in text-sm leading-loose text-silver-200">{text}</p>
          )}
        </div>
      </div>
    </div>
  );
}
