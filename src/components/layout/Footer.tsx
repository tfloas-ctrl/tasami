import { Send, ShieldAlert } from 'lucide-react';
import { useLang } from '@/lib/i18n';
import { Link } from '@/lib/router';
import { useSettings } from '@/lib/settings';
import { Logo } from '@/components/ui/Logo';

type FooterLink = { to: string; ar: string; en: string; external?: boolean };

export function Footer() {
  const { t } = useLang();
  const { settings } = useSettings();
  const year = new Date().getFullYear();
  const telegram = settings.support_telegram_url?.trim();

  const columns: { title: [string, string]; links: FooterLink[] }[] = [
    {
      title: ['المنصة', 'Platform'],
      links: [
        { to: '#about', ar: 'عن التسامي', en: 'About TASAMI' },
        { to: '#ai', ar: 'TASAMI AI', en: 'TASAMI AI' },
        { to: '#features', ar: 'المزايا', en: 'Features' },
        { to: '#plans', ar: 'الباقات', en: 'Plans' },
        { to: '#performance', ar: 'أداء المنصة', en: 'Performance' },
      ],
    },
    {
      title: ['التعليم', 'Education'],
      links: [
        { to: '/academy', ar: 'أكاديمية التداول', en: 'Trading academy' },
        { to: '/academy/m1', ar: 'ما هو التداول؟', en: 'What is trading?' },
        { to: '/academy/m8', ar: 'إدارة المخاطر', en: 'Risk management' },
        { to: '/academy/m12', ar: 'قاموس التداول', en: 'Trading glossary' },
      ],
    },
    {
      title: ['الدعم', 'Support'],
      links: [
        ...(telegram ? [{ to: telegram, ar: 'الدعم عبر تيليجرام', en: 'Telegram support', external: true }] : []),
        { to: '#support', ar: 'مركز المساعدة', en: 'Help center' },
        { to: '/login', ar: 'دخول الأعضاء', en: 'Member sign in' },
        { to: '/register', ar: 'إنشاء حساب', en: 'Create account' },
      ],
    },
    {
      title: ['القانونية', 'Legal'],
      links: [
        { to: '/legal/terms', ar: 'الشروط والأحكام', en: 'Terms & conditions' },
        { to: '/legal/privacy', ar: 'سياسة الخصوصية', en: 'Privacy policy' },
        { to: '/legal/risk', ar: 'إفصاح المخاطر', en: 'Risk disclosure' },
        { to: '/legal/subscription', ar: 'سياسة الاشتراك', en: 'Subscription policy' },
        { to: '/legal/payments', ar: 'سياسة المدفوعات', en: 'Payments policy' },
      ],
    },
  ];

  const linkClass = 'group inline-flex items-center gap-2 text-sm text-silver-400 transition-colors duration-300 hover:text-snow';
  const dot = <span aria-hidden="true" className="h-px w-0 bg-burgundy-300 transition-all duration-300 group-hover:w-3" />;

  return (
    <footer className="relative isolate overflow-hidden border-t hairline bg-ink">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute left-1/2 top-1/2 aspect-square w-[160%] -translate-x-1/2 -translate-y-1/2 sm:w-[110%]">
          <div className="h-full w-full animate-spin-slow [animation-duration:90s]">
            <div className="absolute left-[18%] top-[30%] h-[34%] w-[34%] rounded-full bg-burgundy-700/40 blur-[120px]" />
            <div className="absolute bottom-[26%] right-[16%] h-[30%] w-[30%] rounded-full bg-indigo-700/30 blur-[120px]" />
          </div>
        </div>
        <div className="grid-bg absolute inset-0 opacity-50 [mask-image:linear-gradient(to_bottom,black,transparent_80%)]" />
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-burgundy-400/50 to-transparent" />
      </div>

      <div className="mx-auto max-w-7xl px-5 pb-10 pt-20 sm:px-8 lg:pt-28">
        <div className="grid gap-14 lg:grid-cols-12 lg:gap-10">
          <div className="lg:col-span-4">
            <Link to="/" aria-label={t('التسامي — الصفحة الرئيسية', 'TASAMI — home')} className="inline-block rounded-lg">
              <Logo size="md" />
            </Link>
            <p className="mt-8 max-w-sm text-lg font-light leading-relaxed text-silver-200">
              {t(
                'منظومة تجمع المعرفة المالية والتحليل المتقدم والتكنولوجيا الذكية، لتجربة أكثر وعياً في عالم الأسواق.',
                'An ecosystem uniting financial knowledge, advanced analysis and intelligent technology for a more informed experience of the markets.',
              )}
            </p>
            {telegram && (
              <a
                href={telegram}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-8 inline-flex items-center gap-3 rounded-full border hairline bg-white/[0.03] px-5 py-2.5 text-sm text-silver-200 transition hover:border-indigo-400/50 hover:text-snow"
              >
                <Send className="h-4 w-4 text-indigo-300" aria-hidden="true" />
                {t('تواصل معنا عبر تيليجرام', 'Reach us on Telegram')}
              </a>
            )}
          </div>

          <nav aria-label={t('روابط التذييل', 'Footer links')} className="grid grid-cols-2 gap-10 sm:grid-cols-4 lg:col-span-8">
            {columns.map((column) => (
              <div key={column.title[1]}>
                <h2 className="mb-5 text-xs font-semibold uppercase tracking-[0.22em] text-silver-500">{t(column.title[0], column.title[1])}</h2>
                <ul className="space-y-3.5">
                  {column.links.map((link) => (
                    <li key={link.to}>
                      {link.external ? (
                        <a href={link.to} target="_blank" rel="noopener noreferrer" className={linkClass}>
                          {dot}
                          {t(link.ar, link.en)}
                        </a>
                      ) : (
                        <Link to={link.to} className={linkClass}>
                          {dot}
                          {t(link.ar, link.en)}
                        </Link>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>

        <div className="glass mt-16 flex gap-4 rounded-2xl p-5 sm:p-6">
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-warning-400" aria-hidden="true" />
          <p className="text-xs leading-relaxed text-silver-400">
            <span className="font-semibold text-silver-200">{t('تنبيه المخاطر: ', 'Risk warning: ')}</span>
            {t(
              'التداول في الأسواق المالية ينطوي على مخاطر عالية وقد يؤدي إلى خسارة جزء من رأس المال أو كله. الأداء السابق لا يضمن النتائج المستقبلية، والمحتوى المقدم تعليمي وتوضيحي ولا يُعد توصية استثمارية أو استشارة مالية. لا تتداول بأموال لا تستطيع تحمل خسارتها.',
              'Trading in financial markets carries a high level of risk and may result in the loss of part or all of your capital. Past performance does not guarantee future results, and the content provided is educational and illustrative — it is not investment advice or a financial recommendation. Never trade with money you cannot afford to lose.',
            )}{' '}
            <Link to="/legal/risk" className="text-indigo-300 underline-offset-4 hover:underline">
              {t('اقرأ إفصاح المخاطر', 'Read the risk disclosure')}
            </Link>
          </p>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t hairline pt-8 text-xs text-silver-500 sm:flex-row">
          <p>© {year} TASAMI | التسامي</p>
          <p className="font-display text-sm tracking-[0.35em] text-silver-600">{t('رؤية تتجاوز حدود الأسواق', 'A VISION BEYOND THE MARKETS')}</p>
        </div>
      </div>
    </footer>
  );
}
