import { ArrowDownToLine, ArrowUpFromLine, Bell, Crown, Sparkles, TrendingDown, TrendingUp, Wallet } from 'lucide-react';
import { useLang } from '@/lib/i18n';
import { Link } from '@/lib/router';
import { formatDate, formatMoney } from '@/lib/format';
import { Button, buttonClass } from '@/components/ui/Button';
import { StatusBadge } from '@/components/ui/Status';
import { Panel, PanelHeader, Stat } from '@/pages/member/ui';
import { OPEN_DEPOSIT, OPEN_WITHDRAWAL, useMemberData } from '@/pages/member/useMemberData';
import { signed } from '@/pages/member/labels';

export default function OverviewTab() {
  const { t, lang } = useLang();
  const { me, derived, deposits, withdrawals, ledger, notifications, openDeposit, openWithdraw } = useMemberData();
  const name = me.display_name || me.full_name || t('عضو التسامي', 'TASAMI member');

  const since = Date.now() - 30 * 86400000;
  const recent = ledger.filter((e) => new Date(e.created_at).getTime() >= since);
  const net30 = recent.reduce((sum, e) => sum + e.amount_sar, 0);
  const profit30 = recent.filter((e) => e.event_type === 'profit' || e.event_type === 'adjustment').reduce((sum, e) => sum + e.amount_sar, 0);

  const approvedDeposits = deposits.filter((d) => d.status === 'approved');
  const openDeposits = deposits.filter((d) => OPEN_DEPOSIT.includes(d.status));
  const completedWithdrawals = withdrawals.filter((w) => w.status === 'completed');
  const openWithdrawals = withdrawals.filter((w) => OPEN_WITHDRAWAL.includes(w.status));
  const sum = (list: { amount: number }[]) => list.reduce((s, x) => s + x.amount, 0);

  const planName = derived.currentPlan ? t(derived.currentPlan.name_ar, derived.currentPlan.name_en) : me.active_package || t('لا توجد باقة', 'No plan');

  return (
    <div className="space-y-6">
      <Panel glow className="noise">
        <div className="pointer-events-none absolute -top-24 end-0 h-64 w-64 rounded-full bg-burgundy-600/25 blur-3xl" />
        <div className="relative flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="eyebrow"><Sparkles className="h-3.5 w-3.5" />{t('أهلاً بعودتك', 'Welcome back')}</p>
            <h2 className="mt-3 text-2xl font-semibold text-snow sm:text-3xl">{name}</h2>
            <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-silver-400">
              <StatusBadge status={me.account_status} />
              <span className="inline-flex items-center gap-1.5 rounded-full border hairline px-2.5 py-1"><Crown className="h-3.5 w-3.5 text-champagne-300" />{planName}</span>
              {me.subscription_status !== 'none' && <StatusBadge status={me.subscription_status} />}
            </div>
          </div>
          <div className="text-start md:text-end">
            <p className="text-xs text-silver-400">{t('الرصيد الإجمالي', 'Total balance')}</p>
            <p className="mt-1 text-4xl font-semibold tabular-nums text-metal sm:text-5xl">{formatMoney(derived.balance, lang)}</p>
          </div>
        </div>
        <div className="relative mt-6 grid gap-3 sm:grid-cols-3">
          <Button onClick={openDeposit} icon={<ArrowDownToLine className="h-4 w-4" />}>{t('إيداع', 'Deposit')}</Button>
          <Button variant="secondary" onClick={openWithdraw} icon={<ArrowUpFromLine className="h-4 w-4" />}>{t('سحب', 'Withdraw')}</Button>
          <Link to="/dashboard/subscription" className={buttonClass('secondary')}><Crown className="h-4 w-4" />{t('ترقية الباقة', 'Upgrade plan')}</Link>
        </div>
      </Panel>

      <div className="grid gap-3 sm:grid-cols-3">
        <Stat icon={<Wallet className="h-3.5 w-3.5" />} label={t('الرصيد المتاح', 'Available balance')} value={formatMoney(derived.available, lang)}
          hint={derived.held > 0 ? t(`محجوز للسحب: ${formatMoney(derived.held, lang)}`, `Held for withdrawal: ${formatMoney(derived.held, lang)}`) : undefined} />
        <Stat icon={<ArrowDownToLine className="h-3.5 w-3.5" />} label={t('إيداعات قيد المراجعة', 'Deposits under review')} value={formatMoney(derived.pendingDeposits, lang)} tone="muted" />
        <Stat icon={net30 >= 0 ? <TrendingUp className="h-3.5 w-3.5" /> : <TrendingDown className="h-3.5 w-3.5" />} label={t('صافي التغير (30 يوماً)', 'Net change (30 days)')}
          value={recent.length ? signed(net30, formatMoney(net30, lang)) : '—'} tone={!recent.length ? 'muted' : net30 > 0 ? 'positive' : net30 < 0 ? 'negative' : 'default'}
          hint={recent.length ? t(`منها أرباح وتسويات: ${formatMoney(profit30, lang)}`, `Of which profit & adjustments: ${formatMoney(profit30, lang)}`) : t('لا توجد حركات في آخر 30 يوماً', 'No activity in the last 30 days')} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel>
          <PanelHeader title={t('ملخص الإيداعات', 'Deposits summary')} action={<Link to="/dashboard/transactions" className="text-xs text-indigo-300 hover:text-snow">{t('التفاصيل', 'Details')}</Link>} />
          <div className="grid grid-cols-2 gap-3">
            <Stat label={t('إيداعات معتمدة', 'Approved')} value={formatMoney(sum(approvedDeposits), lang)} hint={t(`${approvedDeposits.length} طلب`, `${approvedDeposits.length} requests`)} />
            <Stat label={t('قيد المراجعة', 'In review')} value={String(openDeposits.length)} tone="muted" />
          </div>
        </Panel>
        <Panel>
          <PanelHeader title={t('ملخص السحوبات', 'Withdrawals summary')} action={<Link to="/dashboard/transactions" className="text-xs text-indigo-300 hover:text-snow">{t('التفاصيل', 'Details')}</Link>} />
          <div className="grid grid-cols-2 gap-3">
            <Stat label={t('سحوبات مكتملة', 'Completed')} value={formatMoney(sum(completedWithdrawals), lang)} hint={t(`${completedWithdrawals.length} طلب`, `${completedWithdrawals.length} requests`)} />
            <Stat label={t('طلبات مفتوحة', 'Open requests')} value={String(openWithdrawals.length)} tone="muted" />
          </div>
        </Panel>
      </div>

      <Panel>
        <PanelHeader title={t('آخر الإشعارات', 'Latest notifications')} action={<Link to="/dashboard/notifications" className="text-xs text-indigo-300 hover:text-snow">{t('عرض الكل', 'View all')}</Link>} />
        {notifications.length === 0 ? (
          <p className="py-6 text-center text-sm text-silver-500">{t('لا توجد إشعارات بعد.', 'No notifications yet.')}</p>
        ) : (
          <ul className="divide-y divide-white/5">
            {notifications.slice(0, 4).map((n) => (
              <li key={n.id} className="flex gap-3 py-3">
                <span className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${n.read_at ? 'bg-white/5 text-silver-500' : 'bg-burgundy-800/60 text-burgundy-200'}`}><Bell className="h-4 w-4" /></span>
                <div className="min-w-0 flex-1">
                  <p className={`truncate text-sm ${n.read_at ? 'text-silver-300' : 'font-semibold text-snow'}`}>{t(n.title_ar, n.title_en)}</p>
                  <p className="truncate text-xs text-silver-500">{t(n.body_ar, n.body_en)}</p>
                </div>
                <span className="shrink-0 text-[11px] text-silver-600">{formatDate(n.created_at, lang)}</span>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}
