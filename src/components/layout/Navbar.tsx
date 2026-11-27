import { useEffect, useRef, useState } from 'react';
import { ArrowUpLeft, ArrowUpRight, Clock3, LayoutDashboard, Menu, ShieldCheck, X } from 'lucide-react';
import { useLang } from '@/lib/i18n';
import { Link, useRouter } from '@/lib/router';
import { useAuth } from '@/lib/auth';
import { Logo } from '@/components/ui/Logo';
import { buttonClass } from '@/components/ui/Button';

const links = [
  { to: '#hero', ar: 'الرئيسية', en: 'Home' },
  { to: '#about', ar: 'عن التسامي', en: 'About' },
  { to: '/academy', ar: 'التداول', en: 'Trading' },
  { to: '#ai', ar: 'TASAMI AI', en: 'TASAMI AI' },
  { to: '#plans', ar: 'الباقات', en: 'Plans' },
  { to: '#performance', ar: 'أداء المنصة', en: 'Performance' },
  { to: '#support', ar: 'الدعم', en: 'Support' },
];

function useRiyadhTime(lang: 'ar' | 'en') {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 15000);
    return () => window.clearInterval(id);
  }, []);
  return new Intl.DateTimeFormat(lang === 'ar' ? 'ar-SA' : 'en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: lang === 'ar',
    timeZone: 'Asia/Riyadh',
  }).format(now);
}

export function Navbar() {
  const { t, lang, dir, toggle } = useLang();
  const { path } = useRouter();
  const { session, profile, isAdmin, isActive } = useAuth();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [activeId, setActiveId] = useState('hero');
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const time = useRiyadhTime(lang);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setOpen(false);
  }, [path]);

  useEffect(() => {
    if (path !== '/') return undefined;
    const ids = links.filter((l) => l.to.startsWith('#')).map((l) => l.to.slice(1));
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) if (entry.isIntersecting) setActiveId(entry.target.id);
      },
      { rootMargin: '-45% 0px -50% 0px' },
    );
    const timer = window.setTimeout(() => {
      ids.forEach((id) => {
        const node = document.getElementById(id);
        if (node) observer.observe(node);
      });
    }, 200);
    return () => {
      window.clearTimeout(timer);
      observer.disconnect();
    };
  }, [path]);

  useEffect(() => {
    if (!open) return undefined;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    const focusTimer = window.setTimeout(() => sheetRef.current?.querySelector<HTMLElement>('a,button')?.focus(), 80);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener('keydown', onKey);
      window.clearTimeout(focusTimer);
      menuButtonRef.current?.focus({ preventScroll: true });
    };
  }, [open]);

  const memberTo = isActive ? '/dashboard' : '/account-status';
  const memberLabel = isActive ? t('لوحة العضو', 'Dashboard') : t('حالة الحساب', 'Account status');
  const isLinkActive = (to: string) => (to.startsWith('#') ? path === '/' && activeId === to.slice(1) : path.startsWith(to));
  const Arrow = dir === 'rtl' ? ArrowUpLeft : ArrowUpRight;
  const solid = scrolled || open;

  return (
    <>
      <header
        className={`fixed inset-x-0 top-0 z-50 transition-all duration-500 ${
          solid ? 'glass-strong border-x-0 border-t-0 shadow-luxe' : 'border-b border-transparent bg-gradient-to-b from-ink/70 to-transparent'
        }`}
      >
        <nav
          aria-label={t('التنقل الرئيسي', 'Main navigation')}
          className={`mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 transition-all duration-500 sm:px-8 ${solid ? 'h-16' : 'h-20'}`}
        >
          <Link to="/" aria-label={t('التسامي — الصفحة الرئيسية', 'TASAMI — home')} className="shrink-0 rounded-lg">
            <Logo size="sm" />
          </Link>

          <ul className="hidden items-center gap-1 xl:flex">
            {links.map((link) => {
              const active = isLinkActive(link.to);
              return (
                <li key={link.to}>
                  <Link
                    to={link.to}
                    aria-current={active ? 'page' : undefined}
                    className={`group relative inline-flex h-10 items-center rounded-full px-3.5 text-sm transition-colors duration-300 ${
                      active ? 'text-snow' : 'text-silver-300 hover:text-snow'
                    }`}
                  >
                    <span className={link.to === '#ai' ? 'font-display text-[15px] tracking-wide' : ''}>{t(link.ar, link.en)}</span>
                    <span
                      aria-hidden="true"
                      className={`absolute inset-x-3.5 -bottom-0.5 h-px origin-center bg-gradient-to-r from-burgundy-400 via-silver-200 to-indigo-400 transition-transform duration-500 ${
                        active ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100'
                      }`}
                    />
                  </Link>
                </li>
              );
            })}
          </ul>

          <div className="flex items-center gap-2">
            <span className="hidden h-9 items-center gap-2 rounded-full border hairline bg-white/[0.03] px-3 text-xs text-silver-300 lg:flex xl:hidden 2xl:flex">
              <Clock3 className="h-3.5 w-3.5 text-indigo-300" aria-hidden="true" />
              <span className="text-silver-400">{t('الرياض', 'Riyadh')}</span>
              <time className="font-display text-sm tabular-nums text-snow" aria-label={t(`توقيت السعودية ${time}`, `Saudi time ${time}`)}>
                {time}
              </time>
            </span>

            <button
              type="button"
              onClick={toggle}
              aria-label={t('التبديل إلى الإنجليزية', 'Switch to Arabic')}
              className="flex h-9 w-9 items-center justify-center rounded-full border hairline bg-white/[0.03] text-xs font-semibold text-silver-200 transition hover:border-indigo-400/50 hover:text-snow"
            >
              {lang === 'ar' ? <span className="font-display text-sm tracking-wider">EN</span> : <span>ع</span>}
            </button>

            <div className="hidden items-center gap-2 md:flex">
              {session ? (
                <>
                  {isAdmin && (
                    <Link to="/admin" className={buttonClass('ghost', 'sm')} aria-label={t('لوحة الإدارة', 'Admin console')}>
                      <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                      {t('الإدارة', 'Admin')}
                    </Link>
                  )}
                  <Link to={memberTo} className={buttonClass('secondary', 'sm')}>
                    <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
                    {profile ? memberLabel : t('حسابي', 'My account')}
                  </Link>
                </>
              ) : (
                <>
                  <Link to="/login" className={buttonClass('ghost', 'sm')}>
                    {t('تسجيل الدخول', 'Sign in')}
                  </Link>
                  <Link to="/register" className={buttonClass('primary', 'sm')}>
                    {t('إنشاء حساب', 'Create account')}
                  </Link>
                </>
              )}
            </div>

            <button
              ref={menuButtonRef}
              type="button"
              onClick={() => setOpen((value) => !value)}
              aria-expanded={open}
              aria-controls="mobile-menu"
              aria-label={open ? t('إغلاق القائمة', 'Close menu') : t('فتح القائمة', 'Open menu')}
              className="relative flex h-10 w-10 items-center justify-center rounded-full border hairline bg-white/[0.03] text-snow transition hover:border-indigo-400/50 xl:hidden"
            >
              <Menu className={`absolute h-5 w-5 transition-all duration-300 ${open ? 'rotate-90 scale-50 opacity-0' : 'opacity-100'}`} aria-hidden="true" />
              <X className={`absolute h-5 w-5 transition-all duration-300 ${open ? 'opacity-100' : '-rotate-90 scale-50 opacity-0'}`} aria-hidden="true" />
            </button>
          </div>
        </nav>
      </header>

      <div
        id="mobile-menu"
        ref={sheetRef}
        role="dialog"
        aria-modal="true"
        aria-label={t('قائمة التنقل', 'Navigation menu')}
        aria-hidden={!open}
        className={`fixed inset-0 z-40 overflow-y-auto transition-all duration-500 xl:hidden ${open ? 'visible opacity-100' : 'invisible opacity-0'}`}
      >
        <div className="glass-strong absolute inset-0 border-0" />
        <div aria-hidden="true" className="pointer-events-none absolute -top-40 start-[-20%] h-[28rem] w-[28rem] rounded-full bg-burgundy-600/30 blur-[120px]" />
        <div aria-hidden="true" className="pointer-events-none absolute bottom-[-10rem] end-[-20%] h-[26rem] w-[26rem] rounded-full bg-indigo-600/25 blur-[120px]" />
        <div className="relative flex min-h-full flex-col px-6 pb-10 pt-24 sm:px-10">
          <p className="eyebrow mb-6">
            <span className="h-px w-8 bg-burgundy-300/60" aria-hidden="true" />
            {t('استكشف', 'Explore')}
          </p>
          <ul className="flex flex-col">
            {links.map((link, index) => (
              <li
                key={link.to}
                className={`border-b hairline transition-all duration-500 ${open ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0'}`}
                style={{ transitionDelay: open ? `${120 + index * 55}ms` : '0ms' }}
              >
                <Link
                  to={link.to}
                  onClick={() => setOpen(false)}
                  className="group flex items-center justify-between py-4 text-2xl font-light text-silver-200 transition-colors hover:text-snow sm:text-3xl"
                >
                  <span className="flex items-baseline gap-4">
                    <span className="font-display text-sm text-burgundy-300/80 tabular-nums">{String(index + 1).padStart(2, '0')}</span>
                    {t(link.ar, link.en)}
                  </span>
                  <Arrow className="h-5 w-5 text-silver-500 transition group-hover:text-indigo-300" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>

          <div
            className={`mt-10 flex flex-col gap-3 transition-all duration-500 sm:flex-row ${open ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0'}`}
            style={{ transitionDelay: open ? `${120 + links.length * 55}ms` : '0ms' }}
          >
            {session ? (
              <>
                <Link to={memberTo} onClick={() => setOpen(false)} className={`${buttonClass('primary', 'lg')} flex-1`}>
                  <LayoutDashboard className="h-5 w-5" aria-hidden="true" />
                  {profile ? memberLabel : t('حسابي', 'My account')}
                </Link>
                {isAdmin && (
                  <Link to="/admin" onClick={() => setOpen(false)} className={`${buttonClass('secondary', 'lg')} flex-1`}>
                    <ShieldCheck className="h-5 w-5" aria-hidden="true" />
                    {t('لوحة الإدارة', 'Admin console')}
                  </Link>
                )}
              </>
            ) : (
              <>
                <Link to="/register" onClick={() => setOpen(false)} className={`${buttonClass('primary', 'lg')} flex-1`}>
                  {t('إنشاء حساب', 'Create account')}
                </Link>
                <Link to="/login" onClick={() => setOpen(false)} className={`${buttonClass('secondary', 'lg')} flex-1`}>
                  {t('تسجيل الدخول', 'Sign in')}
                </Link>
              </>
            )}
          </div>

          <div className="mt-auto flex items-center justify-between pt-10 text-xs text-silver-400">
            <span className="flex items-center gap-2">
              <Clock3 className="h-3.5 w-3.5 text-indigo-300" aria-hidden="true" />
              {t('توقيت الرياض', 'Riyadh time')}
              <span className="font-display text-sm tabular-nums text-snow">{time}</span>
            </span>
            <span className="font-display tracking-[0.3em] text-silver-500">TASAMI</span>
          </div>
        </div>
      </div>
    </>
  );
}
