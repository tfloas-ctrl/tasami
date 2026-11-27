import { useMemo, useState } from 'react';
import { ArrowDownToLine, ArrowUpFromLine, Crown, ListFilter } from 'lucide-react';
import { useLang } from '@/lib/i18n';
import { formatDate, formatMoney } from '@/lib/format';
import { EmptyState, StatusBadge } from '@/components/ui/Status';
import { Chip } from '@/pages/member/ui';
import { useMemberData } from '@/pages/member/useMemberData';
import { subscriptionRef } from '@/pages/member/labels';
import { TransactionDetail, type TxItem } from '@/pages/member/TransactionDetail';

type Kind = 'all' | 'deposit' | 'withdrawal' | 'subscription';
type StatusGroup = 'all' | 'open' | 'done' | 'rejected';

const doneStatuses = ['approved', 'completed'];

export default function TransactionsTab() {
  const { t, lang } = useLang();
  const { deposits, withdrawals, subscriptions, plans } = useMemberData();
  const [kind, setKind] = useState<Kind>('all');
  const [status, setStatus] = useState<StatusGroup>('all');
  const [selected, setSelected] = useState<{ kind: TxItem['kind']; id: string } | null>(null);

  const items = useMemo<TxItem[]>(() => {
    const list: TxItem[] = [
      ...deposits.map((d) => ({ kind: 'deposit' as const, id: d.id, reference: d.reference, amount: d.amount, status: d.status, date: d.created_at, deposit: d })),
      ...withdrawals.map((w) => ({ kind: 'withdrawal' as const, id: w.id, reference: w.reference, amount: w.amount, status: w.status, date: w.created_at, withdrawal: w })),
      ...subscriptions.map((s) => {
        const plan = plans.find((p) => p.id === s.plan_id);
        return { kind: 'subscription' as const, id: s.id, reference: subscriptionRef(s.id), amount: s.charged_amount !== null ? Number(s.charged_amount) : plan?.price ?? null, status: s.status, date: s.created_at, subscription: s, plan };
      }),
    ];
    return list.sort((a, b) => b.date.localeCompare(a.date));
  }, [deposits, withdrawals, subscriptions, plans]);

  const isOpen = (item: TxItem) => item.status === 'pending' || item.status === 'info_requested' || item.status === 'under_review' || item.status === 'processing' || (item.kind === 'withdrawal' && item.status === 'approved');

  const filtered = items.filter((item) => {
    if (kind !== 'all' && item.kind !== kind) return false;
    if (status === 'open') return isOpen(item);
    if (status === 'done') return doneStatuses.includes(item.status) && !isOpen(item);
    if (status === 'rejected') return item.status === 'rejected';
    return true;
  });

  const current = selected ? items.find((i) => i.kind === selected.kind && i.id === selected.id) ?? null : null;

  const kinds: Array<[Kind, string, string]> = [['all', 'الكل', 'All'], ['deposit', 'الإيداعات', 'Deposits'], ['withdrawal', 'السحوبات', 'Withdrawals'], ['subscription', 'الاشتراكات', 'Subscriptions']];
  const statuses: Array<[StatusGroup, string, string]> = [['all', 'كل الحالات', 'Any status'], ['open', 'مفتوحة', 'Open'], ['done', 'مكتملة', 'Completed'], ['rejected', 'مرفوضة', 'Rejected']];

  const meta = {
    deposit: { icon: ArrowDownToLine, ar: 'إيداع', en: 'Deposit', color: 'bg-success-900/50 text-success-300' },
    withdrawal: { icon: ArrowUpFromLine, ar: 'سحب', en: 'Withdrawal', color: 'bg-burgundy-900/70 text-burgundy-200' },
    subscription: { icon: Crown, ar: 'اشتراك', en: 'Subscription', color: 'bg-indigo-800/60 text-indigo-200' },
  };

  return (
    <div className="space-y-5">
      <div className="space-y-3">
        <div className="flex gap-2 overflow-x-auto pb-1">{kinds.map(([k, ar, en]) => <Chip key={k} active={kind === k} onClick={() => setKind(k)}>{t(ar, en)}</Chip>)}</div>
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <ListFilter className="h-4 w-4 shrink-0 text-silver-500" />
          {statuses.map(([k, ar, en]) => <Chip key={k} active={status === k} onClick={() => setStatus(k)}>{t(ar, en)}</Chip>)}
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState title={items.length ? t('لا توجد عمليات مطابقة', 'No matching transactions') : t('لا توجد عمليات بعد', 'No transactions yet')}
          body={items.length ? t('جرّب تغيير عوامل التصفية.', 'Try changing the filters.') : t('ستظهر هنا طلبات الإيداع والسحب والاشتراك.', 'Your deposit, withdrawal and subscription requests will appear here.')} />
      ) : (
        <ul className="overflow-hidden rounded-3xl glass">
          {filtered.map((item) => {
            const m = meta[item.kind];
            const Icon = m.icon;
            return (
              <li key={`${item.kind}-${item.id}`} className="border-b hairline last:border-0">
                <button onClick={() => setSelected({ kind: item.kind, id: item.id })} className="flex w-full items-center gap-3 px-4 py-3.5 text-start transition hover:bg-white/[0.03] sm:px-5">
                  <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${m.color}`}><Icon className="h-4 w-4" /></span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm text-snow">{t(m.ar, m.en)}</p>
                    <p className="truncate font-mono text-[11px] text-silver-500" dir="ltr" style={{ textAlign: 'start' }}>{item.reference}</p>
                  </div>
                  <div className="hidden text-end text-[11px] text-silver-500 sm:block">{formatDate(item.date, lang, true)}</div>
                  <div className="flex flex-col items-end gap-1.5">
                    <span className="text-sm font-semibold tabular-nums text-snow">{item.amount !== null ? formatMoney(item.amount, lang) : '—'}</span>
                    <StatusBadge status={item.status} />
                  </div>
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <TransactionDetail item={current} onClose={() => setSelected(null)} />
    </div>
  );
}
