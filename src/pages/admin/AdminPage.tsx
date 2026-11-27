import { useEffect, useState, type ComponentType } from 'react';
import {
  ArrowDownToLine, ArrowUpFromLine, BadgeCheck, ExternalLink, FileText, Globe, Layers, LayoutDashboard, LineChart, LogOut, Megaphone, Menu,
  ScrollText, Settings, Users, X,
} from 'lucide-react';
import { useLang } from '@/lib/i18n';
import { Link, useRouter } from '@/lib/router';
import { useAuth } from '@/lib/auth';
import { Logo } from '@/components/ui/Logo';
import { fetchCounts, type AdminCounts } from './shared/data';
import OverviewTab from './tabs/OverviewTab';
import UsersTab from './tabs/UsersTab';
import DepositsTab from './tabs/DepositsTab';
import WithdrawalsTab from './tabs/WithdrawalsTab';
import SubscriptionsTab from './tabs/SubscriptionsTab';
import PlansTab from './tabs/PlansTab';
import PerformanceTab from './tabs/PerformanceTab';
import ContentTab from './tabs/ContentTab';
import AnnouncementsTab from './tabs/AnnouncementsTab';
import SettingsTab from './tabs/SettingsTab';
import AuditTab from './tabs/AuditTab';

type TabDef = { id: string; ar: string; en: string; icon: ComponentType<{ className?: string }>; Component: ComponentType; count?: keyof AdminCounts };

const sections: Array<{ ar: string; en: string; tabs: TabDef[] }> = [
  {
    ar: 'العمليات', en: 'Operations',
    tabs: [
      { id: 'overview', ar: 'نظرة عامة', en: 'Overview', icon: LayoutDashboard, Component: OverviewTab },
      { id: 'users', ar: 'الأعضاء', en: 'Members', icon: Users, Component: UsersTab, count: 'accounts' },
      { id: 'deposits', ar: 'الإيداعات', en: 'Deposits', icon: ArrowDownToLine, Component: DepositsTab, count: 'deposits' },
      { id: 'withdrawals', ar: 'السحوبات', en: 'Withdrawals', icon: ArrowUpFromLine, Component: WithdrawalsTab, count: 'withdrawals' },
      { id: 'subscriptions', ar: 'الاشتراكات', en: 'Subscriptions', icon: BadgeCheck, Component: SubscriptionsTab, count: 'subscriptions' },
    ],
  },
  {
    ar: 'العروض', en: 'Catalog',
    tabs: [
      { id: 'plans', ar: 'الباقات', en: 'Plans', icon: Layers, Component: PlansTab },
      { id: 'performance', ar: 'سجلات الأداء', en: 'Performance', icon: LineChart, Component: PerformanceTab },
    ],
  },
  {
    ar: 'التواصل', en: 'Communication',
    tabs: [
      { id: 'content', ar: 'المحتوى', en: 'Content', icon: FileText, Component: ContentTab },
      { id: 'announcements', ar: 'الإعلانات', en: 'Announcements', icon: Megaphone, Component: AnnouncementsTab },
    ],
  },
  {
    ar: 'النظام', en: 'System',
    tabs: [
      { id: 'settings', ar: 'الإعدادات', en: 'Settings', icon: Settings, Component: SettingsTab },
      { id: 'audit', ar: 'سجل التدقيق', en: 'Audit log', icon: ScrollText, Component: AuditTab },
    ],
  },
];

const allTabs = sections.flatMap((section) => section.tabs);

function Rail({ active, counts, onNavigate }: { active: string; counts: AdminCounts | null; onNavigate: () => void }) {
  const { t } = useLang();
  return (
    <nav className="flex-1 space-y-7 overflow-y-auto px-3 py-6">
      {sections.map((section) => (
        <div key={section.en}>
          <p className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-[0.25em] text-silver-600">{t(section.ar, section.en)}</p>
          <ul className="space-y-0.5">
            {section.tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = tab.id === active;
              const count = tab.count && counts ? counts[tab.count] : 0;
              return (
                <li key={tab.id}>
                  <Link to={`/admin/${tab.id}`} onClick={onNavigate} aria-current={isActive ? 'page' : undefined}
                    className={`group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition ${
                      isActive ? 'bg-gradient-to-l from-burgundy-900/70 to-indigo-900/50 text-snow' : 'text-silver-400 hover:bg-white/[0.04] hover:text-snow'
                    }`}>
                    {isActive && <span className="absolute inset-y-2 start-0 w-0.5 rounded-full bg-burgundy-400" />}
                    <Icon className={`h-4 w-4 shrink-0 ${isActive ? 'text-burgundy-300' : 'text-silver-500 group-hover:text-silver-300'}`} />
                    <span className="flex-1">{t(tab.ar, tab.en)}</span>
                    {count > 0 && <span className="rounded-full bg-burgundy-700 px-2 py-0.5 text-[10px] font-semibold text-snow">{count}</span>}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

export default function AdminPage({ tab }: { tab: string }) {
  const { t, toggle, lang } = useLang();
  const { profile, signOut } = useAuth();
  const { navigate } = useRouter();
  const [drawer, setDrawer] = useState(false);
  const [counts, setCounts] = useState<AdminCounts | null>(null);
  const current = allTabs.find((item) => item.id === tab) ?? allTabs[0];
  const Active = current.Component;

  useEffect(() => {
    let alive = true;
    fetchCounts().then((next) => alive && setCounts(next)).catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [tab]);

  useEffect(() => {
    document.body.style.overflow = drawer ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [drawer]);

  const handleSignOut = async () => {
    await signOut();
    navigate('/');
  };

  const identity = profile?.full_name || profile?.display_name || profile?.email || '';

  const footer = (
    <div className="space-y-1 border-t hairline p-3">
      <Link to="/dashboard" className="flex items-center gap-3 rounded-xl px-3 py-2 text-xs text-silver-400 transition hover:bg-white/[0.04] hover:text-snow">
        <LayoutDashboard className="h-4 w-4" /> {t('لوحة العضو', 'Member dashboard')}
      </Link>
      <Link to="/" className="flex items-center gap-3 rounded-xl px-3 py-2 text-xs text-silver-400 transition hover:bg-white/[0.04] hover:text-snow">
        <ExternalLink className="h-4 w-4" /> {t('الموقع العام', 'Public site')}
      </Link>
    </div>
  );

  return (
    <div className="min-h-screen bg-ink text-snow">
      <div className="pointer-events-none fixed inset-0 grid-bg opacity-40" />
      <div className="pointer-events-none fixed -top-40 start-1/3 h-96 w-96 rounded-full bg-burgundy-800/20 blur-3xl" />

      <aside className="glass-strong fixed inset-y-0 start-0 z-40 hidden w-64 flex-col border-e hairline lg:flex">
        <div className="flex h-16 items-center border-b hairline px-5">
          <Link to="/admin/overview"><Logo size="sm" /></Link>
        </div>
        <Rail active={current.id} counts={counts} onNavigate={() => undefined} />
        {footer}
      </aside>

      {drawer && (
        <div className="fixed inset-0 z-[70] lg:hidden">
          <div className="absolute inset-0 bg-ink/80 backdrop-blur-sm animate-fade-in" onClick={() => setDrawer(false)} />
          <aside className="glass-strong absolute inset-y-0 start-0 flex w-72 max-w-[85vw] flex-col animate-fade-in">
            <div className="flex h-16 items-center justify-between border-b hairline px-5">
              <Logo size="sm" />
              <button onClick={() => setDrawer(false)} className="rounded-full p-2 text-silver-400 hover:bg-white/5 hover:text-snow" aria-label={t('إغلاق', 'Close')}>
                <X className="h-5 w-5" />
              </button>
            </div>
            <Rail active={current.id} counts={counts} onNavigate={() => setDrawer(false)} />
            {footer}
          </aside>
        </div>
      )}

      <div className="relative lg:ps-64">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b hairline bg-ink/75 px-4 backdrop-blur-xl sm:px-6">
          <button onClick={() => setDrawer(true)} className="rounded-xl p-2 text-silver-300 hover:bg-white/5 lg:hidden" aria-label={t('القائمة', 'Menu')}>
            <Menu className="h-5 w-5" />
          </button>
          <div className="flex min-w-0 flex-1 items-center gap-2 text-sm">
            <span className="hidden font-display text-[11px] tracking-[0.3em] text-silver-500 sm:inline">{t('غرفة العمليات', 'OPERATIONS')}</span>
            <span className="hidden text-silver-700 sm:inline">/</span>
            <span className="truncate font-semibold text-snow">{t(current.ar, current.en)}</span>
          </div>
          <button onClick={toggle} className="inline-flex items-center gap-1.5 rounded-full border border-white/10 px-3 py-1.5 text-xs font-semibold text-silver-300 transition hover:border-white/20 hover:text-snow">
            <Globe className="h-3.5 w-3.5" /> {lang === 'ar' ? 'EN' : 'عربي'}
          </button>
          <div className="hidden items-center gap-3 border-s hairline ps-3 sm:flex">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-burgundy-600 to-indigo-600 text-xs font-semibold">
              {identity.trim().charAt(0).toUpperCase() || 'A'}
            </div>
            <div className="leading-tight">
              <p className="max-w-[10rem] truncate text-xs font-semibold text-snow">{identity}</p>
              <p className="text-[10px] text-burgundy-300">{t('مشرف', 'Administrator')}</p>
            </div>
          </div>
          <button onClick={handleSignOut} className="rounded-full p-2 text-silver-400 transition hover:bg-danger-900/40 hover:text-danger-300" aria-label={t('تسجيل الخروج', 'Sign out')} title={t('تسجيل الخروج', 'Sign out')}>
            <LogOut className="h-4 w-4" />
          </button>
        </header>

        <main key={current.id} className="mx-auto max-w-7xl animate-fade-in px-4 py-8 sm:px-6 lg:px-10 lg:py-10">
          <Active />
        </main>
      </div>
    </div>
  );
}
