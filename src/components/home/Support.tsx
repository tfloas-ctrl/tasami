import { useMemo, useState } from 'react';
import { ArrowDownToLine, ArrowUpFromLine, ChevronDown, CreditCard, Search, Send, UserRound } from 'lucide-react';
import { useLang } from '@/lib/i18n';
import { useSettings } from '@/lib/settings';
import { Reveal } from '@/components/ui/Reveal';
import { buttonClass } from '@/components/ui/Button';

export function Support() {
  const { t, lang } = useLang();
  const { settings } = useSettings();
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState<number | null>(null);

  const hoursCustom = lang === 'ar' ? settings.support_hours?.ar : settings.support_hours?.en;
  const availability = settings.support_24_7
    ? t('متاح على مدار الساعة 24/7', 'Available 24/7')
    : hoursCustom?.trim() || t('خلال ساعات العمل', 'During business hours');

  const topics = [
    { icon: UserRound, title: t('الحساب', 'Account'), body: t('التسجيل، المراجعة، وحالة الحساب.', 'Registration, review and account status.') },
    { icon: ArrowDownToLine, title: t('الإيداع', 'Deposits'), body: t('طرق الإيداع ومتابعة الطلبات.', 'Deposit methods and request tracking.') },
    { icon: ArrowUpFromLine, title: t('السحب', 'Withdrawals'), body: t('طلبات السحب ومراحل المعالجة.', 'Withdrawal requests and processing stages.') },
    { icon: CreditCard, title: t('الاشتراك', 'Subscription'), body: t('الباقات، التفعيل، والتجديد.', 'Plans, activation and renewal.') },
  ];

  const faqs = useMemo(
    () =>
      (settings.faqs ?? []).map((item, index) => ({
        index,
        q: lang === 'ar' ? item.q_ar : item.q_en,
        a: lang === 'ar' ? item.a_ar : item.a_en,
      })),
    [settings.faqs, lang],
  );
  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return faqs;
    return faqs.filter((item) => item.q.toLowerCase().includes(term) || item.a.toLowerCase().includes(term));
  }, [faqs, query]);

  const telegram = settings.support_telegram_url?.trim();

  return (
    <section id="support" className="relative scroll-mt-24 overflow-hidden py-24 sm:py-32">
      <div aria-hidden className="pointer-events-none absolute start-1/2 top-0 h-[420px] w-[720px] -translate-x-1/2 rounded-full bg-burgundy-800/20 blur-[150px]" />

      <div className="relative mx-auto max-w-7xl px-5 sm:px-8">
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <Reveal>
              <span className="eyebrow">{t('الدعم', 'Support')}</span>
            </Reveal>
            <Reveal delay={80}>
              <h2 className="mt-5 text-3xl font-light text-snow sm:text-5xl">
                {t('نحن هنا ', 'We are here ')}
                <span className="text-gradient">{t('عندما تحتاجنا', 'when you need us')}</span>
              </h2>
            </Reveal>

            <Reveal delay={140}>
              <div className="glass-strong gradient-border relative mt-10 overflow-hidden rounded-[28px] p-7">
                <div aria-hidden className="pointer-events-none absolute -top-16 end-[-10%] h-48 w-48 rounded-full bg-indigo-500/25 blur-[70px]" />
                <div className="relative flex items-center gap-4">
                  <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-burgundy-600 text-snow shadow-glow">
                    <Send className="h-6 w-6" />
                  </span>
                  <div>
                    <h3 className="text-lg font-semibold text-snow">{t('الدعم عبر تيليجرام', 'Telegram support')}</h3>
                    <p className="mt-1 flex items-center gap-2 text-sm text-silver-300">
                      <span className="relative flex h-2.5 w-2.5">
                        <span className="absolute inset-0 rounded-full bg-success-400 animate-pulse-ring" />
                        <span className="relative h-2.5 w-2.5 rounded-full bg-success-400" />
                      </span>
                      {availability}
                    </p>
                  </div>
                </div>
                <p className="relative mt-6 text-sm leading-7 text-silver-400">
                  {t(
                    'تواصل مع فريق الدعم مباشرة لأي استفسار يخص حسابك أو طلباتك. لن نطلب منك أبداً كلمة المرور.',
                    'Reach the support team directly for any question about your account or requests. We will never ask for your password.',
                  )}
                </p>
                <div className="relative mt-7">
                  {telegram ? (
                    <a href={telegram} target="_blank" rel="noopener noreferrer" className={`${buttonClass('primary', 'md')} w-full`}>
                      <Send className="h-4 w-4" />
                      {t('تواصل عبر تيليجرام', 'Contact on Telegram')}
                    </a>
                  ) : (
                    <span aria-disabled="true" className={`${buttonClass('secondary', 'md')} w-full cursor-not-allowed opacity-60`}>
                      {t('سيتم تفعيل الرابط قريباً', 'Link will be enabled soon')}
                    </span>
                  )}
                </div>
              </div>
            </Reveal>

            <div className="mt-6 grid grid-cols-2 gap-3">
              {topics.map((topic, index) => {
                const Icon = topic.icon;
                return (
                  <Reveal key={topic.title} delay={180 + index * 60}>
                    <div className="group h-full rounded-2xl border hairline bg-white/[0.02] p-4 transition duration-300 hover:border-indigo-400/30 hover:bg-indigo-900/20">
                      <Icon className="h-5 w-5 text-indigo-300 transition group-hover:text-burgundy-200" />
                      <p className="mt-3 text-sm font-semibold text-snow">{topic.title}</p>
                      <p className="mt-1 text-xs leading-5 text-silver-500">{topic.body}</p>
                    </div>
                  </Reveal>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-7">
            <Reveal delay={100}>
              <h3 className="text-xl font-semibold text-snow">{t('الأسئلة الشائعة', 'Frequently asked questions')}</h3>
            </Reveal>

            {faqs.length === 0 ? (
              <Reveal delay={160}>
                <p className="mt-6 rounded-2xl border border-dashed border-white/10 px-6 py-10 text-center text-sm text-silver-400">
                  {t('ستُضاف الأسئلة الشائعة قريباً. يمكنك التواصل مع الدعم في أي وقت.', 'FAQs will be added soon. You can contact support at any time.')}
                </p>
              </Reveal>
            ) : (
              <>
                <Reveal delay={160}>
                  <label className="relative mt-6 block">
                    <span className="sr-only">{t('ابحث في الأسئلة', 'Search questions')}</span>
                    <Search className="pointer-events-none absolute start-4 top-1/2 h-4 w-4 -translate-y-1/2 text-silver-500" />
                    <input
                      type="search"
                      value={query}
                      onChange={(event) => {
                        setQuery(event.target.value);
                        setOpen(null);
                      }}
                      placeholder={t('ابحث في الأسئلة…', 'Search questions…')}
                      className="field ps-11"
                    />
                  </label>
                </Reveal>
                <div className="mt-6 divide-y divide-white/[0.07] border-y hairline">
                  {filtered.length === 0 && (
                    <p className="py-8 text-center text-sm text-silver-500">{t('لا توجد نتائج مطابقة.', 'No matching results.')}</p>
                  )}
                  {filtered.map((item) => {
                    const expanded = open === item.index;
                    const panelId = `faq-panel-${item.index}`;
                    return (
                      <div key={item.index}>
                        <button
                          type="button"
                          aria-expanded={expanded}
                          aria-controls={panelId}
                          onClick={() => setOpen(expanded ? null : item.index)}
                          className="flex w-full items-center justify-between gap-6 py-5 text-start transition hover:text-snow"
                        >
                          <span className={`text-base ${expanded ? 'text-snow' : 'text-silver-200'}`}>{item.q}</span>
                          <ChevronDown className={`h-5 w-5 shrink-0 text-silver-500 transition-transform duration-300 ${expanded ? 'rotate-180 text-burgundy-300' : ''}`} />
                        </button>
                        <div
                          id={panelId}
                          role="region"
                          className={`grid transition-[grid-template-rows] duration-500 ease-out ${expanded ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}
                        >
                          <div className="overflow-hidden">
                            <p className="whitespace-pre-line pb-6 text-sm leading-7 text-silver-400">{item.a}</p>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
