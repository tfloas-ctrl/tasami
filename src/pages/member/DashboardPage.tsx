import { useEffect, useMemo, useState, type ComponentType } from 'react';
import { ArrowLeftRight, Crown, GraduationCap, Home, LayoutDashboard, LineChart, LogOut, Menu, MessageCircle, Bell, ShieldCheck, Wallet, X, Languages } from 'lucide-react';
import { useLang } from '@/lib/i18n';
import { Link, useRouter } from '@/lib/router';
import { useAuth } from '@/lib/auth';
import { formatMoney } from '@/lib/format';
import { LogoMark, Logo } from '@/components/ui/Logo';
import { Spinner, ErrorState } from '@/components/ui/Status';
import { MemberDataContext, useMemberDataLoader, type MemberData } from '@/pages/member/useMemberData';
import { NotificationBell } from '@/pages/member/NotificationBell';
import { DepositFlow } from '@/pages/member/DepositFlow';
import { WithdrawFlow } from '@/pages/member/WithdrawFlow';
import OverviewTab from '@/pages/member/tabs/OverviewTab';
import WalletTab from '@/pages/member/tabs/WalletTab';
import PerformanceTab from '@/pages/member/tabs/PerformanceTab';
import SubscriptionTab from '@/pages/member/tabs/SubscriptionTab';
import TransactionsTab from '@/pages/member/tabs/TransactionsTab';
import NotificationsTab from '@/pages/member/tabs/NotificationsTab';
import SupportTab from '@/pages/member/tabs/SupportTab';
import EducationTab from '@/pages/member/tabs/EducationTab';

type TabDef = { key: string; ar: string; en: string; icon: ComponentType<{ className?: string }>; view: ComponentType };

const tabs: TabDef[] = [
  { key: 'overview', ar: 'نظرة عامة', en: 'Overview', icon: LayoutDashboard, view: OverviewTab },
  { key: 'wallet', ar: 'المحفظة', en: 'Wallet', icon: Wallet, view: WalletTab },
  { key: 'performance', ar: 'الأداء', en: 'Performance', icon: LineChart, view: PerformanceTab },
  { key: 'transactions', ar: 'العمليات', en: 'Transactions', icon: ArrowLeftRight, view: TransactionsTab },
  { key: 'subscription', ar: 'الاشتراك', en: 'Subscription', icon: Crown, view: SubscriptionTab },
  { key: 'notifications', ar: 'الإشعارات', en: 'Notifications', icon: Bell, view: NotificationsTab },
  { key: 'support', ar: 'رسائل الإدارة', en: 'Support', icon: MessageCircle, view: SupportTab },
  { key: 'education', ar: 'التعليم', en: 'Education', icon: GraduationCap, view: EducationTab },
];

const mobileKeys = ['overview', 'wallet', 'performance', 'transactions'];

function greeting(t: (ar: string, en: string) => string) {
  const hour = Number(new Intl.DateTimeFormat('en-GB', { hour: 'numeric', hourCycle: 'h23', timeZone: 'Asia/Riyadh' }).format(new Date()));
  return hour < 12 ? t('صباح الخير', 'Good morning') : t('مساء الخير', 'Good evening');
}

export default function DashboardPage({ tab }: { tab: string }) {
  const { t, lang, toggle } = useLang();
  const { navigate } = useRouter();
  const { isAdmin, signOut } = useAuth();
  const loader = useMemberDataLoader();
  const [depositOpen, setDepositOpen] = useState(false);
  const [withdrawOpen, setWithdrawOpen] = useState(false);
  const [drawer, setDrawer] = useState(false);

  const active = tabs.find((item) => item.key === tab) ?? tabs[0];

  useEffect(() => setDrawer(false), [tab]);

  const unreadAdmin = loader.messages.filter((m) => m.direction === 'out' && !m.read_by_member_at).length;

  const value = useMemo<MemberData | null>(() => (loader.profile ? {
    ...loader,
    me: loader.profile,
    openDeposit: () => setDepositOpen(true),
    openWithdraw: () => setWithdrawOpen(true),
  } : null), [loader]);

  const leave = async () => {
    await signOut();
    navigate('/login');
  };

  if (!value) return <div className="min-h-screen bg-ink pt-40"><Spinner /></div>;
  const me = value.me;
  const name = me.display_name || me.full_name || t('عضو التسامي', 'TASAMI member');
  const View = active.view;

  const navItem = (item: TabDef) => {
    const Icon = item.icon;
    const on = item.key === active.key;
    return (
      <Link key={item.key} to={`/dashboard/${item.key}`} aria-current={on ? 'page' : undefined}
        className={`group relative flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm transition ${on ? 'bg-gradient-to-l from-burgundy-800/60 to-indigo-800/50 text-snow' : 'text-silver-400 hover:bg-white/[0.04] hover:text-snow'}`}>
        {on && <span className="absolute inset-y-2 start-0 w-0.5 rounded-full bg-burgundy-300" />}
        <Icon className={`h-[18px] w-[18px] ${on ? 'text-burgundy-200' : 'text-silver-500 group-hover:text-indigo-300'}`} />
        <span className="flex-1">{t(item.ar, item.en)}</span>
        {item.key === 'notifications' && value.derived.unread > 0 && (
          <span className="rounded-full bg-burgundy-600 px-1.5 text-[10px] font-semibold tabular-nums text-snow">{value.derived.unread}</span>
        )}
        {item.key === 'support' && unreadAdmin > 0 && (
          <span className="rounded-full bg-burgundy-600 px-1.5 text-[10px] font-semibold tabular-nums text-snow">{unreadAdmin}</span>
        )}
      </Link>
    );
  };

  const railFooter = (
    <div className="space-y-3">
      <div className="rounded-2xl border hairline bg-gradient-to-br from-indigo-950 to-burgundy-950 p-4">
        <p className="text-[11px] text-silver-500">{t('الرصيد الإجمالي', 'Total balance')}</p>
        <p className="mt-1 text-lg font-semibold tabular-nums text-snow">{formatMoney(value.derived.balance, lang)}</p>
      </div>
      {isAdmin && (
        <Link to="/admin" className="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm text-champagne-300 transition hover:bg-white/[0.04]">
          <ShieldCheck className="h-[18px] w-[18px]" />{t('لوحة الإدارة', 'Admin console')}
        </Link>
      )}
      <button onClick={() => void leave()} className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm text-silver-400 transition hover:bg-white/[0.04] hover:text-danger-300">
        <LogOut className="h-[18px] w-[18px]" />{t('تسجيل الخروج', 'Sign out')}
      </button>
    </div>
  );

  return (
    <MemberDataContext.Provider value={value}>
      <div className="relative min-h-screen bg-ink">
        <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
          <div className="absolute -top-40 start-1/3 h-[480px] w-[480px] rounded-full bg-burgundy-700/20 blur-[140px]" />
          <div className="absolute bottom-0 end-0 h-[420px] w-[420px] rounded-full bg-indigo-600/15 blur-[140px]" />
          <div className="absolute inset-0 grid-bg opacity-40" />
        </div>

        <aside className="glass-strong fixed inset-y-0 start-0 z-40 hidden w-64 flex-col border-e hairline p-5 lg:flex">
          <Link to="/" className="mb-8 px-2"><Logo size="sm" /></Link>
          <p className="mb-3 px-3.5 text-[10px] font-semibold tracking-[0.25em] text-silver-600">{t('المحطة الخاصة', 'PRIVATE TERMINAL')}</p>
          <nav className="flex-1 space-y-1">{tabs.map((item) => navItem(item))}</nav>
          {railFooter}
        </aside>

        {drawer && (
          <div className="fixed inset-0 z-[70] bg-ink/70 backdrop-blur-sm animate-fade-in lg:hidden" onMouseDown={(e) => e.target === e.currentTarget && setDrawer(false)}>
            <aside className="glass-strong absolute inset-y-0 start-0 flex w-[min(20rem,85vw)] flex-col p-5 animate-fade-in" role="dialog" aria-modal="true" aria-label={t('القائمة', 'Menu')}>
              <div className="mb-8 flex items-center justify-between">
                <Logo size="sm" />
                <button onClick={() => setDrawer(false)} className="rounded-full p-2 text-silver-400 hover:bg-white/5 hover:text-snow" aria-label={t('إغلاق', 'Close')}><X className="h-5 w-5" /></button>
              </div>
              <nav className="flex-1 space-y-1 overflow-y-auto">{tabs.map((item) => navItem(item))}</nav>
              {railFooter}
            </aside>
          </div>
        )}

        <div className="relative lg:ps-64">
          <header className="sticky top-0 z-30 border-b hairline bg-ink/75 backdrop-blur-xl">
            <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4 sm:px-6">
              <button onClick={() => setDrawer(true)} className="rounded-full p-2 text-silver-300 hover:bg-white/5 lg:hidden" aria-label={t('فتح القائمة', 'Open menu')}><Menu className="h-5 w-5" /></button>
              <span className="lg:hidden"><LogoMark size={28} /></span>
              <div className="min-w-0 flex-1">
                <p className="hidden text-[11px] text-silver-500 sm:block">{greeting(t)}</p>
                <p className="truncate text-sm font-semibold text-snow">{name}</p>
              </div>
              <button onClick={toggle} className="flex h-10 items-center gap-1.5 rounded-full border hairline px-3 text-xs font-semibold text-silver-200 transition hover:text-snow" aria-label={t('تغيير اللغة', 'Switch language')}>
                <Languages className="h-4 w-4" />{lang === 'ar' ? 'EN' : 'ع'}
              </button>
              <Link to="/" className="hidden h-10 w-10 items-center justify-center rounded-full border hairline text-silver-300 transition hover:text-snow sm:flex" aria-label={t('الرئيسية', 'Home')}><Home className="h-4 w-4" /></Link>
              {isAdmin && (
                <Link to="/admin" className="hidden h-10 items-center gap-1.5 rounded-full border border-champagne-400/30 px-3 text-xs font-semibold text-champagne-300 md:flex"><ShieldCheck className="h-4 w-4" />{t('الإدارة', 'Admin')}</Link>
              )}
              <NotificationBell />
              <button onClick={() => void leave()} className="hidden h-10 w-10 items-center justify-center rounded-full border hairline text-silver-300 transition hover:text-danger-300 sm:flex" aria-label={t('تسجيل الخروج', 'Sign out')}><LogOut className="h-4 w-4" /></button>
            </div>
          </header>

          <main className="mx-auto max-w-6xl px-4 pb-28 pt-6 sm:px-6 lg:pb-12 lg:pt-8">
            <div className="mb-6 flex items-center gap-3">
              <span className="h-px w-8 bg-gradient-to-l from-burgundy-400 to-transparent" />
              <h1 className="text-xl font-semibold text-snow sm:text-2xl">{t(active.ar, active.en)}</h1>
            </div>
            {value.error && <div className="mb-6"><ErrorState message={t('تعذر تحميل بعض البيانات.', 'Some data could not be loaded.')} onRetry={() => void value.reload()} /></div>}
            {value.loading ? <Spinner label={t('جارٍ تحميل بياناتك…', 'Loading your data…')} /> : <div key={active.key} className="animate-fade-in"><View /></div>}
          </main>
        </div>

        <nav className="glass-strong fixed inset-x-0 bottom-0 z-40 border-t hairline pb-[env(safe-area-inset-bottom)] lg:hidden" aria-label={t('التنقل', 'Navigation')}>
          <div className="grid grid-cols-5">
            {tabs.filter((item) => mobileKeys.includes(item.key)).map((item) => {
              const Icon = item.icon;
              const on = item.key === active.key;
              return (
                <Link key={item.key} to={`/dashboard/${item.key}`} aria-current={on ? 'page' : undefined}
                  className={`flex flex-col items-center gap-1 py-2.5 text-[10px] transition ${on ? 'text-snow' : 'text-silver-500'}`}>
                  <span className={`flex h-8 w-12 items-center justify-center rounded-full transition ${on ? 'bg-gradient-to-l from-burgundy-700 to-indigo-700' : ''}`}><Icon className="h-[18px] w-[18px]" /></span>
                  {t(item.ar, item.en)}
                </Link>
              );
            })}
            <button onClick={() => setDrawer(true)} className={`flex flex-col items-center gap-1 py-2.5 text-[10px] ${mobileKeys.includes(active.key) ? 'text-silver-500' : 'text-snow'}`}>
              <span className={`flex h-8 w-12 items-center justify-center rounded-full ${mobileKeys.includes(active.key) ? '' : 'bg-gradient-to-l from-burgundy-700 to-indigo-700'}`}><Menu className="h-[18px] w-[18px]" /></span>
              {t('المزيد', 'More')}
            </button>
          </div>
        </nav>

        <DepositFlow open={depositOpen} onClose={() => setDepositOpen(false)} />
        <WithdrawFlow open={withdrawOpen} onClose={() => setWithdrawOpen(false)} />
      </div>
    </MemberDataContext.Provider>
  );
}
