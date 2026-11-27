import { ArrowDownToLine, ArrowUpFromLine, BadgeCheck, ChevronLeft, ChevronRight, UserPlus } from 'lucide-react';
import { useLang } from '@/lib/i18n';
import { Link } from '@/lib/router';
import { supabase } from '@/lib/supabase';
import { useSettings } from '@/lib/settings';
import { formatDate } from '@/lib/format';
import type { AdminAction } from '@/lib/types';
import { ErrorState, Spinner, EmptyState } from '@/components/ui/Status';
import { actionLabels, fetchCounts, fetchTelegramStatus } from '../shared/data';
import { must, useQuery } from '../shared/hooks';
import { ConfigBadge, JsonCompact, PageHeader, Panel } from '../shared/ui';

export default function OverviewTab() {
  const { t, lang } = useLang();
  const { settings } = useSettings();
  const counts = useQuery(fetchCounts, []);
  const recent = useQuery(async () => must(await supabase.from('admin_actions').select('*').order('created_at', { ascending: false }).limit(8)) as AdminAction[], []);
  const telegram = useQuery(fetchTelegramStatus, []);
  const Chevron = lang === 'ar' ? ChevronLeft : ChevronRight;

  const cards = [
    { to: '/admin/users', ar: 'حسابات بانتظار الاعتماد', en: 'Accounts awaiting approval', value: counts.data?.accounts, icon: UserPlus },
    { to: '/admin/deposits', ar: 'إيداعات بانتظار المراجعة', en: 'Deposits awaiting review', value: counts.data?.deposits, icon: ArrowDownToLine },
    { to: '/admin/withdrawals', ar: 'سحوبات مفتوحة', en: 'Open withdrawals', value: counts.data?.withdrawals, icon: ArrowUpFromLine },
    { to: '/admin/subscriptions', ar: 'طلبات اشتراك معلقة', en: 'Pending subscriptions', value: counts.data?.subscriptions, icon: BadgeCheck },
  ];

  const tg = telegram.data;
  const statusRows: Array<[string, boolean, boolean, boolean]> = [
    [t('تنبيهات تيليجرام', 'Telegram alerts'), !!tg && tg.bot_token && tg.owner_chat, !tg, telegram.loading],
    [t('أوامر تيليجرام (Webhook)', 'Telegram commands (webhook)'), !!tg && tg.webhook_secret, !tg, telegram.loading],
    [t('مصدر بيانات السوق', 'Market data source'), !!settings.market_data_source, false, false],
    [t('وضع الصيانة متوقف', 'Maintenance mode off'), !settings.maintenance_mode, false, false],
  ];

  return (
    <>
      <PageHeader eyebrow={t('غرفة العمليات', 'Operations')} title={t('نظرة عامة', 'Overview')}
        description={t('ما يحتاج انتباهك الآن، وآخر القرارات الإدارية، وحالة الأنظمة.', 'What needs your attention now, the latest administrative decisions and system health.')} />

      {counts.error && <div className="mb-6"><ErrorState message={t('تعذر تحميل المؤشرات.', 'Could not load indicators.')} onRetry={counts.reload} /></div>}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => {
          const Icon = card.icon;
          const hot = (card.value ?? 0) > 0;
          return (
            <Link key={card.to} to={card.to} className="glass gradient-border group relative overflow-hidden rounded-2xl p-5 transition hover:-translate-y-0.5">
              <div className="flex items-start justify-between">
                <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${hot ? 'bg-burgundy-900/70 text-burgundy-300' : 'bg-white/5 text-silver-500'}`}>
                  <Icon className="h-5 w-5" />
                </span>
                <Chevron className="h-4 w-4 text-silver-600 transition group-hover:text-snow" />
              </div>
              <p className="mt-5 font-display text-4xl font-light text-snow">{counts.loading ? '—' : card.value ?? 0}</p>
              <p className="mt-1 text-xs text-silver-400">{t(card.ar, card.en)}</p>
              {hot && <span className="absolute end-5 top-5 h-2 w-2 animate-pulse rounded-full bg-burgundy-400" />}
            </Link>
          );
        })}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Panel className="lg:col-span-2" title={t('آخر الإجراءات الإدارية', 'Recent admin actions')}
          actions={<Link to="/admin/audit" className="text-xs font-semibold text-indigo-300 hover:text-snow">{t('السجل الكامل', 'Full log')}</Link>}>
          {recent.loading ? <Spinner /> : recent.error ? (
            <ErrorState message={t('تعذر تحميل السجل.', 'Could not load the log.')} onRetry={recent.reload} />
          ) : !recent.data?.length ? (
            <EmptyState title={t('لا توجد إجراءات بعد', 'No actions yet')} />
          ) : (
            <ol className="relative space-y-4 border-s hairline ps-5">
              {recent.data.map((item) => {
                const label = actionLabels[item.action];
                return (
                  <li key={item.id} className="relative">
                    <span className="absolute -start-[25px] top-1.5 h-2 w-2 rounded-full bg-indigo-400 ring-4 ring-ink" />
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <span className="text-sm font-semibold text-snow">{label ? t(label[0], label[1]) : item.action}</span>
                      <span className="rounded-full bg-white/5 px-2 py-0.5 text-[10px] uppercase tracking-wider text-silver-400">{item.actor_label}</span>
                      <span className="text-[11px] text-silver-500">{formatDate(item.created_at, lang, true)}</span>
                    </div>
                    <div className="mt-1.5"><JsonCompact value={item.details} /></div>
                  </li>
                );
              })}
            </ol>
          )}
        </Panel>

        <Panel title={t('حالة الأنظمة', 'System status')}
          actions={<Link to="/admin/settings" className="text-xs font-semibold text-indigo-300 hover:text-snow">{t('الإعدادات', 'Settings')}</Link>}>
          <ul className="divide-y divide-white/[0.06]">
            {statusRows.map(([label, ok, unknown, loading]) => (
              <li key={label} className="flex items-center justify-between gap-3 py-3 text-sm text-silver-300">
                {label}
                {loading ? <span className="text-xs text-silver-500">…</span> : <ConfigBadge ok={ok} unknown={unknown} />}
              </li>
            ))}
            <li className="flex items-center justify-between gap-3 py-3 text-sm text-silver-300">
              {t('مساعد الذكاء الاصطناعي', 'AI assistant')}
              <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] font-semibold text-silver-400">{t('توضيحي', 'Demo')}</span>
            </li>
          </ul>
        </Panel>
      </div>
    </>
  );
}
