import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { BadgeCheck, LineChart } from 'lucide-react';
import { useLang } from '@/lib/i18n';
import { supabase } from '@/lib/supabase';
import { friendlyError } from '@/lib/errors';
import { formatNumber } from '@/lib/format';
import type { PerformanceRecord } from '@/lib/types';
import { Reveal } from '@/components/ui/Reveal';
import { EmptyState, ErrorState } from '@/components/ui/Status';

function RecordBadge({ record }: { record: PerformanceRecord }) {
  const { t } = useLang();
  if (record.is_verified) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-success-500/30 bg-success-900/50 px-2.5 py-1 text-[11px] font-semibold text-success-300">
        <BadgeCheck className="h-3.5 w-3.5" />
        {t('أداء موثّق', 'Verified')}
      </span>
    );
  }
  return null;
}

function AreaChart({ series, height = 220, positive }: { series: number[]; height?: number; positive: boolean }) {
  const gid = useId().replace(/:/g, '');
  const ref = useRef<SVGSVGElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return undefined;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.3 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const width = 600;
  const { line, area } = useMemo(() => {
    const points = series.length > 1 ? series : series.length === 1 ? [series[0], series[0]] : [0, 0];
    const min = Math.min(...points);
    const max = Math.max(...points);
    const span = max - min || 1;
    const pad = 12;
    const coords = points.map((value, index) => {
      const x = (index / (points.length - 1)) * width;
      const y = pad + (1 - (value - min) / span) * (height - pad * 2);
      return [x, y] as const;
    });
    const path = coords.map(([x, y], index) => `${index === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ');
    return { line: path, area: `${path} L${width} ${height} L0 ${height} Z` };
  }, [series, height]);

  const stroke = positive ? '#6090FA' : '#7480F5';

  return (
    <svg ref={ref} viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" className="h-full w-full" aria-hidden="true">
      <defs>
        <linearGradient id={`fill-${gid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={stroke} stopOpacity="0.35" />
          <stop offset="1" stopColor={stroke} stopOpacity="0" />
        </linearGradient>
        <linearGradient id={`stroke-${gid}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#7480F5" />
          <stop offset="1" stopColor={stroke} />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#fill-${gid})`} className="transition-opacity duration-[1600ms]" style={{ opacity: visible ? 1 : 0 }} />
      <path
        d={line}
        fill="none"
        stroke={`url(#stroke-${gid})`}
        strokeWidth="2.5"
        vectorEffect="non-scaling-stroke"
        pathLength={1}
        strokeDasharray={1}
        strokeDashoffset={visible ? 0 : 1}
        style={{ transition: 'stroke-dashoffset 2.2s cubic-bezier(.2,.7,.2,1)' }}
      />
    </svg>
  );
}

function ReturnValue({ value, className = '' }: { value: number | null; className?: string }) {
  const { lang } = useLang();
  if (value === null || value === undefined) return null;
  const positive = value >= 0;
  return (
    <span dir="ltr" className={`font-display ${positive ? 'text-success-300' : 'text-danger-300'} ${className}`}>
      {positive ? '+' : ''}
      {formatNumber(value, lang, 2)}%
    </span>
  );
}

export function PerformanceShowcase() {
  const { t, lang } = useLang();
  const [records, setRecords] = useState<PerformanceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [activeId, setActiveId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setFailed(false);
    const { data, error } = await supabase.from('performance_records').select('*').eq('is_published', true).order('sort_order');
    if (error) {
      friendlyError(error);
      setFailed(true);
    } else {
      const list = (data as PerformanceRecord[]) ?? [];
      setRecords(list);
      setActiveId(list[0]?.id ?? null);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const active = records.find((record) => record.id === activeId) ?? records[0];
  return (
    <section id="performance" className="relative scroll-mt-24 overflow-hidden py-24 sm:py-32">
      <div aria-hidden className="pointer-events-none absolute end-[-8%] top-10 h-[480px] w-[480px] rounded-full bg-indigo-700/25 blur-[150px]" />
      <div aria-hidden className="pointer-events-none absolute bottom-0 start-[-8%] h-[420px] w-[420px] rounded-full bg-burgundy-700/25 blur-[150px]" />

      <div className="relative mx-auto max-w-7xl px-5 sm:px-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <Reveal>
              <span className="eyebrow">
                <LineChart className="h-4 w-4" />
                {t('نماذج الأداء', 'Performance showcase')}
              </span>
            </Reveal>
            <Reveal delay={80}>
              <h2 className="mt-5 text-3xl font-light text-snow sm:text-5xl">
                {t('قراءة شفافة ', 'A transparent look ')}
                <span className="text-gradient">{t('للأداء', 'at performance')}</span>
              </h2>
            </Reveal>
          </div>
        </div>

        <div className="mt-14">
          {loading ? (
            <div className="grid gap-6 lg:grid-cols-12">
              <div className="glass h-[460px] animate-pulse rounded-[28px] lg:col-span-8" />
              <div className="space-y-4 lg:col-span-4">
                {[0, 1, 2].map((key) => (
                  <div key={key} className="glass h-24 animate-pulse rounded-2xl" />
                ))}
              </div>
            </div>
          ) : failed ? (
            <div className="mx-auto max-w-lg">
              <ErrorState message={t('تعذر تحميل بيانات الأداء الآن.', 'Could not load performance data right now.')} onRetry={() => void load()} />
            </div>
          ) : !active ? (
            <EmptyState
              icon={<LineChart className="h-6 w-6" />}
              title={t('لا توجد نماذج أداء منشورة حالياً', 'No performance records published yet')}
              body={t('ستُعرض هنا نماذج الأداء عند نشرها من قبل الإدارة.', 'Performance records will appear here once published by the administration.')}
            />
          ) : (
            <div className="grid gap-6 lg:grid-cols-12">
              <Reveal className="lg:col-span-8">
                <article key={active.id} className="glass-strong gradient-border relative overflow-hidden rounded-[28px] p-6 animate-fade-in sm:p-8">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <div className="flex flex-wrap items-center gap-3">
                        <h3 className="text-2xl font-semibold text-snow">{active.display_name}</h3>
                        <RecordBadge record={active} />
                      </div>
                      <p className="mt-2 text-sm text-silver-400">
                        <span className="me-1.5">{active.country_flag}</span>
                        {active.country}
                        <span className="mx-2 text-silver-600">·</span>
                        {active.plan_name}
                        <span className="mx-2 text-silver-600">·</span>
                        {t('عضو منذ', 'Member for')} {active.membership_duration}
                      </p>
                    </div>
                    <div className="text-end">
                      <ReturnValue value={active.return_pct} className="text-5xl font-light sm:text-6xl" />
                      <p className="mt-1 text-xs text-silver-500">{active.period_label}</p>
                    </div>
                  </div>
                  <div className="mt-8 h-56 sm:h-64">
                    <AreaChart key={active.id} series={active.series ?? []} positive={(active.return_pct ?? 0) >= 0} />
                  </div>
                  {(lang === 'ar' ? active.summary_ar : active.summary_en) && (
                    <p className="mt-6 border-t hairline pt-6 text-sm leading-7 text-silver-300">
                      {lang === 'ar' ? active.summary_ar : active.summary_en}
                    </p>
                  )}
                </article>
              </Reveal>

              <div className="lg:col-span-4">
                <ul className="flex snap-x gap-3 overflow-x-auto pb-2 lg:max-h-[560px] lg:flex-col lg:overflow-y-auto lg:overflow-x-visible lg:pb-0 lg:pe-1">
                  {records.map((record) => {
                    const selected = record.id === active.id;
                    return (
                      <li key={record.id} className="w-[78%] shrink-0 snap-start sm:w-[46%] lg:w-auto">
                        <button
                          onClick={() => setActiveId(record.id)}
                          aria-pressed={selected}
                          className={`w-full rounded-2xl border p-4 text-start transition duration-300 ${
                            selected ? 'border-burgundy-400/50 bg-burgundy-900/40 shadow-glow-burgundy' : 'hairline bg-white/[0.02] hover:border-white/20 hover:bg-white/[0.04]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-3">
                            <span className="truncate text-sm font-semibold text-snow">
                              <span className="me-1.5">{record.country_flag}</span>
                              {record.display_name}
                            </span>
                            <ReturnValue value={record.return_pct} className="text-xl" />
                          </div>
                          <div className="mt-2 flex items-center justify-between gap-3">
                            <span className="truncate text-xs text-silver-500">{record.period_label}</span>
                            <RecordBadge record={record} />
                          </div>
                          <div className="mt-3 h-10 opacity-80">
                            <AreaChart series={record.series ?? []} height={60} positive={(record.return_pct ?? 0) >= 0} />
                          </div>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </div>
          )}
        </div>

      </div>
    </section>
  );
}
