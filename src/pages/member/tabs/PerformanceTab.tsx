import { useMemo, useState } from 'react';
import { LineChart, ShieldAlert } from 'lucide-react';
import { useLang } from '@/lib/i18n';
import { formatDate, formatMoney } from '@/lib/format';
import type { LedgerEntry } from '@/lib/types';
import { EmptyState } from '@/components/ui/Status';
import { Chip, Panel, PanelHeader, Stat } from '@/pages/member/ui';
import { BalanceChart, type ChartPoint } from '@/pages/member/BalanceChart';
import { useMemberData } from '@/pages/member/useMemberData';
import { eventLabel, signed } from '@/pages/member/labels';

type Period = '7' | '30' | '90' | 'all';
type Bucket = 'day' | 'week' | 'month';

function bucketKey(date: Date, bucket: Bucket) {
  const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  if (bucket === 'week') d.setUTCDate(d.getUTCDate() - d.getUTCDay());
  if (bucket === 'month') d.setUTCDate(1);
  return d.getTime();
}

export default function PerformanceTab() {
  const { t, lang } = useLang();
  const { ledger, perf, perfHistory } = useMemberData();
  const [period, setPeriod] = useState<Period>('30');
  const [bucket, setBucket] = useState<Bucket>('day');

  const ascending = useMemo(() => [...ledger].sort((a, b) => a.created_at.localeCompare(b.created_at)), [ledger]);

  const inPeriod = useMemo(() => {
    if (period === 'all') return ascending;
    const since = Date.now() - Number(period) * 86400000;
    return ascending.filter((e) => new Date(e.created_at).getTime() >= since);
  }, [ascending, period]);

  const points = useMemo<ChartPoint[]>(() => {
    const map = new Map<number, LedgerEntry>();
    for (const entry of inPeriod) map.set(bucketKey(new Date(entry.created_at), bucket), entry);
    return [...map.entries()].map(([key, entry]) => {
      const iso = new Date(key).toISOString();
      const label = bucket === 'month'
        ? new Intl.DateTimeFormat(lang === 'ar' ? 'ar-SA' : 'en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(key))
        : bucket === 'week' ? t(`أسبوع ${formatDate(iso, lang)}`, `Week of ${formatDate(iso, lang)}`) : formatDate(iso, lang);
      return { time: key, value: entry.balance_after_sar, label };
    });
  }, [inPeriod, bucket, lang, t]);

  const stats = useMemo(() => {
    const total = (types: string[]) => inPeriod.filter((e) => types.includes(e.event_type)).reduce((s, e) => s + e.amount_sar, 0);
    const opening = inPeriod.length ? inPeriod[0].balance_after_sar - inPeriod[0].amount_sar : 0;
    const closing = inPeriod.length ? inPeriod[inPeriod.length - 1].balance_after_sar : 0;
    const profit = total(['profit']);
    const adjustments = total(['adjustment']);
    const pnl = profit + adjustments;
    const pct = opening > 0 ? (pnl / opening) * 100 : null;
    return { profit, adjustments, pnl, pct, net: closing - opening, flows: total(['deposit', 'funding', 'withdrawal', 'subscription', 'activation', 'package_change']) };
  }, [inPeriod]);

  if (ledger.length === 0 && !perf) {
    return (
      <EmptyState icon={<LineChart className="h-6 w-6" />} title={t('لا توجد بيانات أداء بعد', 'No performance data yet')}
        body={t('يظهر الأداء من سجل حسابك المعتمد فقط. بعد أول حركة معتمدة سيظهر الرسم البياني هنا.', 'Performance comes only from your approved account ledger. Your chart will appear after the first approved movement.')} />
    );
  }

  const tone = (v: number) => (v > 0 ? 'positive' : v < 0 ? 'negative' : 'default') as 'positive' | 'negative' | 'default';
  const periods: Array<[Period, string, string]> = [['7', '7 أيام', '7 days'], ['30', '30 يوماً', '30 days'], ['90', '90 يوماً', '90 days'], ['all', 'الكل', 'All']];
  const buckets: Array<[Bucket, string, string]> = [['day', 'يومي', 'Daily'], ['week', 'أسبوعي', 'Weekly'], ['month', 'شهري', 'Monthly']];

  return (
    <div className="space-y-6">
      <Panel>
        <PanelHeader title={t('أدائك الفردي', 'Your individual performance')} eyebrow={t('مُدخل من الإدارة', 'OWNER-ENTERED')} />
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Stat label={t('الرصيد الابتدائي', 'Starting balance')} value={formatMoney(Number(perf?.starting_balance ?? 0), lang)} />
          <Stat label={t('الأرباح', 'Profit')} value={signed(Number(perf?.profit_amount ?? 0), formatMoney(Number(perf?.profit_amount ?? 0), lang))}
            tone={Number(perf?.profit_amount ?? 0) >= 0 ? 'positive' : 'negative'} hint={`${Number(perf?.profit_pct ?? 0)}%`} />
          <Stat label={t('الخسائر', 'Losses')} value={formatMoney(Number(perf?.loss_amount ?? 0), lang)} tone="muted" />
          <Stat label={t('نسبة الأداء', 'Performance')} value={`${Number(perf?.performance_pct ?? 0)}%`}
            tone={Number(perf?.performance_pct ?? 0) >= 0 ? 'positive' : 'negative'} />
        </div>
        <div className="mt-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Stat label={t('يومي', 'Daily')} value={`${Number(perf?.daily_pct ?? 0)}%`} tone="muted" />
          <Stat label={t('أسبوعي', 'Weekly')} value={`${Number(perf?.weekly_pct ?? 0)}%`} tone="muted" />
          <Stat label={t('شهري', 'Monthly')} value={`${Number(perf?.monthly_pct ?? 0)}%`} tone="muted" />
          <Stat label={t('كلي', 'Total')} value={`${Number(perf?.total_pct ?? 0)}%`} tone="muted" />
        </div>
        {perfHistory.length > 1 && (
          <div className="mt-5">
            <BalanceChart points={perfHistory.slice().reverse().map((row) => ({
              time: new Date(row.created_at).getTime(),
              value: Number(row.snapshot.starting_balance ?? 0) + Number(row.snapshot.profit_amount ?? 0) - Number(row.snapshot.loss_amount ?? 0),
              label: formatDate(row.created_at, lang),
            }))} />
          </div>
        )}
        {perf?.updated_at && <p className="mt-3 text-xs text-silver-500">{t('آخر تحديث من الإدارة:', 'Last updated by administration:')} {formatDate(String(perf.updated_at), lang, true)}</p>}
        <div className="mt-3 flex gap-3 rounded-2xl border border-warning-500/20 bg-warning-900/20 p-4 text-xs leading-6 text-silver-300">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-warning-300" />
          <p>{t('هذه الأرقام تُدخل وتحدَّث من إدارة المنصة لأداء حسابك، وليست نتائج سوق موثقة من طرف ثالث.',
            'These figures are entered and updated by platform administration for your account; they are not third-party verified market results.')}</p>
        </div>
      </Panel>

      <Panel glow>
        <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex gap-2 overflow-x-auto pb-1">{periods.map(([key, ar, en]) => <Chip key={key} active={period === key} onClick={() => setPeriod(key)}>{t(ar, en)}</Chip>)}</div>
          <div className="flex gap-1 rounded-full border hairline bg-ink/50 p-1">
            {buckets.map(([key, ar, en]) => (
              <button key={key} onClick={() => setBucket(key)} aria-pressed={bucket === key}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition ${bucket === key ? 'bg-indigo-700/70 text-snow' : 'text-silver-400 hover:text-snow'}`}>{t(ar, en)}</button>
            ))}
          </div>
        </div>
        {points.length === 0 ? (
          <p className="py-16 text-center text-sm text-silver-500">{t('لا توجد حركات في هذه الفترة.', 'No activity in this period.')}</p>
        ) : (
          <BalanceChart points={points} />
        )}
      </Panel>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label={t('الربح/الخسارة', 'P/L')} value={signed(stats.pnl, formatMoney(stats.pnl, lang))} tone={tone(stats.pnl)}
          hint={stats.pct !== null ? `${stats.pct >= 0 ? '+' : ''}${stats.pct.toFixed(2)}%` : undefined} />
        <Stat label={t('أرباح مسجّلة', 'Recorded profit')} value={signed(stats.profit, formatMoney(stats.profit, lang))} tone={tone(stats.profit)} />
        <Stat label={t('تسويات', 'Adjustments')} value={signed(stats.adjustments, formatMoney(stats.adjustments, lang))} tone={tone(stats.adjustments)} />
        <Stat label={t('صافي تغير الرصيد', 'Net balance change')} value={signed(stats.net, formatMoney(stats.net, lang))} tone={tone(stats.net)}
          hint={t(`منها إيداعات وسحوبات: ${formatMoney(stats.flows, lang)}`, `Incl. deposits/withdrawals: ${formatMoney(stats.flows, lang)}`)} />
      </div>

      <Panel>
        <PanelHeader title={t('سجل الحركات', 'Movement history')} eyebrow={t('ضمن الفترة المحددة', 'SELECTED PERIOD')} />
        <div className="-mx-5 overflow-x-auto sm:-mx-6">
          <table className="w-full min-w-[560px] text-sm">
            <thead>
              <tr className="border-b hairline text-start text-[11px] text-silver-500">
                <th className="px-5 py-2 text-start font-semibold sm:px-6">{t('التاريخ', 'Date')}</th>
                <th className="px-3 py-2 text-start font-semibold">{t('النوع', 'Type')}</th>
                <th className="px-3 py-2 text-start font-semibold">{t('المبلغ', 'Amount')}</th>
                <th className="px-3 py-2 text-start font-semibold">{t('الرصيد بعد', 'Balance after')}</th>
                <th className="px-5 py-2 text-start font-semibold sm:px-6">{t('المرجع', 'Reference')}</th>
              </tr>
            </thead>
            <tbody>
              {[...inPeriod].reverse().slice(0, 100).map((e) => {
                const label = eventLabel(e.event_type);
                return (
                  <tr key={e.id} className="border-b hairline last:border-0 hover:bg-white/[0.02]">
                    <td className="whitespace-nowrap px-5 py-3 text-silver-400 sm:px-6">{formatDate(e.created_at, lang, true)}</td>
                    <td className="px-3 py-3 text-snow">{t(label.ar, label.en)}</td>
                    <td className={`whitespace-nowrap px-3 py-3 font-semibold tabular-nums ${e.amount_sar >= 0 ? 'text-success-300' : 'text-danger-300'}`}>{signed(e.amount_sar, formatMoney(e.amount_sar, lang))}</td>
                    <td className="whitespace-nowrap px-3 py-3 tabular-nums text-silver-200">{formatMoney(e.balance_after_sar, lang)}</td>
                    <td className="px-5 py-3 font-mono text-[11px] text-silver-500 sm:px-6" dir="ltr">{e.reference || '—'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Panel>

      <div className="flex gap-3 rounded-2xl border border-warning-500/20 bg-warning-900/20 p-4 text-xs leading-6 text-silver-300">
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-warning-300" />
        <p>{t('تعكس هذه الأرقام السجل المعتمد لحسابك فقط. الأداء السابق لا يضمن النتائج المستقبلية، والتداول في الأسواق المالية ينطوي على مخاطر قد تؤدي إلى خسارة جزء من رأس المال أو كله.', 'These figures reflect only your approved account ledger. Past performance does not guarantee future results; trading financial markets carries risk, including the loss of part or all of your capital.')}</p>
      </div>
    </div>
  );
}
