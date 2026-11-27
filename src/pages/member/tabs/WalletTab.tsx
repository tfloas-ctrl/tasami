import { ArrowDownToLine, ArrowUpFromLine, Clock3, History, Lock, Wallet } from 'lucide-react';
import { useLang } from '@/lib/i18n';
import { formatDate, formatMoney } from '@/lib/format';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/Status';
import { Panel, PanelHeader, Stat } from '@/pages/member/ui';
import { useMemberData } from '@/pages/member/useMemberData';
import { eventLabel, signed } from '@/pages/member/labels';

export default function WalletTab() {
  const { t, lang } = useLang();
  const { derived, ledger, openDeposit, openWithdraw } = useMemberData();

  return (
    <div className="space-y-6">
      <Panel glow className="noise">
        <div className="pointer-events-none absolute -bottom-24 start-0 h-64 w-64 rounded-full bg-indigo-600/25 blur-3xl" />
        <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="flex items-center gap-2 text-xs text-silver-400"><Wallet className="h-4 w-4 text-indigo-300" />{t('الرصيد الإجمالي', 'Total balance')} · SAR</p>
            <p className="mt-2 text-4xl font-semibold tabular-nums text-metal sm:text-5xl">{formatMoney(derived.balance, lang)}</p>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:w-80">
            <Button onClick={openDeposit} icon={<ArrowDownToLine className="h-4 w-4" />}>{t('إيداع', 'Deposit')}</Button>
            <Button variant="secondary" onClick={openWithdraw} icon={<ArrowUpFromLine className="h-4 w-4" />}>{t('سحب', 'Withdraw')}</Button>
          </div>
        </div>
      </Panel>

      <div className="grid gap-3 sm:grid-cols-3">
        <Stat icon={<Wallet className="h-3.5 w-3.5" />} label={t('المتاح للسحب', 'Available')} value={formatMoney(derived.available, lang)} />
        <Stat icon={<Lock className="h-3.5 w-3.5" />} label={t('محجوز لطلبات السحب', 'Held for withdrawals')} value={formatMoney(derived.held, lang)} tone="muted" />
        <Stat icon={<Clock3 className="h-3.5 w-3.5" />} label={t('إيداعات معلّقة', 'Pending deposits')} value={formatMoney(derived.pendingDeposits, lang)} tone="muted"
          hint={t('تُضاف بعد اعتماد الإدارة', 'Added after approval')} />
      </div>

      <Panel>
        <PanelHeader title={t('حركة المحفظة الأخيرة', 'Recent wallet activity')} eyebrow={t('السجل', 'LEDGER')} />
        {ledger.length === 0 ? (
          <EmptyState icon={<History className="h-6 w-6" />} title={t('لا توجد حركات بعد', 'No activity yet')}
            body={t('ستظهر هنا كل حركة معتمدة على رصيدك.', 'Every approved movement on your balance will appear here.')} />
        ) : (
          <ul className="divide-y divide-white/5">
            {ledger.slice(0, 15).map((e) => {
              const label = eventLabel(e.event_type);
              const positive = e.amount_sar > 0;
              return (
                <li key={e.id} className="flex items-center gap-3 py-3.5">
                  <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${positive ? 'bg-success-900/50 text-success-300' : 'bg-danger-900/40 text-danger-300'}`}>
                    {positive ? <ArrowDownToLine className="h-4 w-4" /> : <ArrowUpFromLine className="h-4 w-4" />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm text-snow">{t(label.ar, label.en)}</p>
                    <p className="truncate text-[11px] text-silver-500">{formatDate(e.created_at, lang, true)}{e.reference ? ` · ${e.reference}` : ''}</p>
                  </div>
                  <div className="text-end">
                    <p className={`text-sm font-semibold tabular-nums ${positive ? 'text-success-300' : 'text-danger-300'}`} dir="ltr">{signed(e.amount_sar, formatMoney(e.amount_sar, lang))}</p>
                    <p className="text-[11px] tabular-nums text-silver-500">{formatMoney(e.balance_after_sar, lang)}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Panel>
    </div>
  );
}
