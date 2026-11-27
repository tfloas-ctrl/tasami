import { useEffect, useId, useRef, useState } from 'react';
import { ArrowUpLeft, ArrowUpRight, CreditCard, HelpCircle, MessageCircle, Send, UserRound, Wallet, Repeat, X } from 'lucide-react';
import { useLang } from '@/lib/i18n';
import { Link } from '@/lib/router';
import { useSettings } from '@/lib/settings';

const topics = [
  { key: 'account', ar: 'الحساب', en: 'Account', icon: UserRound },
  { key: 'deposit', ar: 'الإيداع', en: 'Deposits', icon: Wallet },
  { key: 'withdrawal', ar: 'السحب', en: 'Withdrawals', icon: CreditCard },
  { key: 'subscription', ar: 'الاشتراك', en: 'Subscription', icon: Repeat },
];

export function FloatingSupport() {
  const { t, dir } = useLang();
  const { settings } = useSettings();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelId = useId();
  const telegram = settings.support_telegram_url?.trim() ?? '';
  const hours = t(settings.support_hours?.ar ?? '', settings.support_hours?.en ?? '').trim();
  const Arrow = dir === 'rtl' ? ArrowUpLeft : ArrowUpRight;

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    const onPointer = (event: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onPointer);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onPointer);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="fixed bottom-6 end-6 z-[45] flex flex-col items-end">
      <div
        id={panelId}
        role="dialog"
        aria-label={t('الدعم عبر تيليجرام', 'Telegram support')}
        aria-hidden={!open}
        className={`glass-strong absolute bottom-[4.5rem] end-0 w-[min(22rem,calc(100vw-3rem))] origin-bottom-right overflow-hidden rounded-3xl shadow-luxe transition-all duration-300 rtl:origin-bottom-left ${
          open ? 'visible translate-y-0 scale-100 opacity-100' : 'invisible translate-y-3 scale-95 opacity-0'
        }`}
      >
        <div aria-hidden="true" className="pointer-events-none absolute -top-24 end-[-4rem] h-48 w-48 rounded-full bg-burgundy-600/35 blur-[70px]" />
        <div className="relative p-6">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl border hairline bg-gradient-to-br from-indigo-600/40 to-burgundy-700/40">
                <Send className="h-5 w-5 text-snow" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-base font-semibold text-snow">{t('الدعم عبر تيليجرام', 'Telegram support')}</h2>
                {settings.support_24_7 ? (
                  <p className="mt-1 flex items-center gap-2 text-xs text-success-300">
                    <span className="relative flex h-2 w-2">
                      <span className="absolute inset-0 animate-pulse-ring rounded-full bg-success-400" />
                      <span className="relative h-2 w-2 rounded-full bg-success-400" />
                    </span>
                    {t('متاح على مدار الساعة', 'Available 24/7')}
                  </p>
                ) : (
                  <p className="mt-1 flex items-center gap-2 text-xs text-silver-400">
                    <span className="h-1.5 w-1.5 rounded-full bg-silver-500" aria-hidden="true" />
                    {hours || t('خلال ساعات العمل', 'During business hours')}
                  </p>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label={t('إغلاق', 'Close')}
              tabIndex={open ? 0 : -1}
              className="flex h-8 w-8 items-center justify-center rounded-full text-silver-400 transition hover:bg-white/5 hover:text-snow"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <p className="mt-6 text-xs font-semibold uppercase tracking-[0.2em] text-silver-500">{t('كيف نساعدك؟', 'How can we help?')}</p>
          <ul className="mt-3 grid grid-cols-2 gap-2">
            {topics.map(({ key, ar, en, icon: Icon }) => {
              const content = (
                <>
                  <Icon className="h-4 w-4 text-indigo-300 transition group-hover:text-snow" aria-hidden="true" />
                  <span>{t(ar, en)}</span>
                </>
              );
              const cls =
                'group flex w-full items-center gap-2.5 rounded-xl border hairline bg-white/[0.03] px-3.5 py-3 text-sm text-silver-200 transition';
              return (
                <li key={key}>
                  {telegram ? (
                    <a
                      href={telegram}
                      target="_blank"
                      rel="noopener noreferrer"
                      tabIndex={open ? 0 : -1}
                      className={`${cls} hover:border-indigo-400/40 hover:bg-indigo-900/40 hover:text-snow`}
                    >
                      {content}
                    </a>
                  ) : (
                    <span className={`${cls} cursor-default opacity-60`} aria-disabled="true">
                      {content}
                    </span>
                  )}
                </li>
              );
            })}
          </ul>

          {telegram ? (
            <a
              href={telegram}
              target="_blank"
              rel="noopener noreferrer"
              tabIndex={open ? 0 : -1}
              className="mt-5 flex items-center justify-between rounded-2xl bg-gradient-to-l from-burgundy-600 via-burgundy-700 to-indigo-600 px-5 py-3.5 text-sm font-semibold text-snow transition hover:brightness-110"
            >
              {t('ابدأ المحادثة', 'Start a conversation')}
              <Arrow className="h-4 w-4" aria-hidden="true" />
            </a>
          ) : (
            <div className="mt-5 rounded-2xl border border-dashed hairline p-4 text-xs leading-relaxed text-silver-400">
              <p>{t('سيتم تفعيل رابط الدعم قريباً.', 'The support link will be activated soon.')}</p>
              <Link
                to="#support"
                onClick={() => setOpen(false)}
                tabIndex={open ? 0 : -1}
                className="mt-2 inline-flex items-center gap-1.5 text-indigo-300 hover:text-snow"
              >
                <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
                {t('تصفح الأسئلة الشائعة', 'Browse the FAQ')}
              </Link>
            </div>
          )}
        </div>
      </div>

      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={open ? t('إغلاق نافذة الدعم', 'Close support panel') : t('فتح الدعم عبر تيليجرام', 'Open Telegram support')}
        className="group relative flex h-14 w-14 items-center justify-center rounded-full border border-white/10 bg-gradient-to-br from-burgundy-600 to-indigo-700 text-snow shadow-glow-burgundy transition-all duration-300 hover:shadow-glow hover:brightness-110"
      >
        {!open && <span aria-hidden="true" className="absolute inset-0 animate-pulse-ring rounded-full border border-burgundy-300/50 [animation-duration:3s]" />}
        <MessageCircle className={`absolute h-6 w-6 transition-all duration-300 ${open ? 'rotate-45 scale-50 opacity-0' : 'opacity-100'}`} aria-hidden="true" />
        <X className={`absolute h-6 w-6 transition-all duration-300 ${open ? 'opacity-100' : '-rotate-45 scale-50 opacity-0'}`} aria-hidden="true" />
      </button>
    </div>
  );
}
