import type { ReactNode } from 'react';
import { Languages, LockKeyhole, ShieldCheck, Sparkles } from 'lucide-react';
import { useLang } from '@/lib/i18n';
import { Link } from '@/lib/router';
import { Logo, LogoMark } from '@/components/ui/Logo';

type AuthLayoutProps = { title: string; subtitle?: string; eyebrow?: string; children: ReactNode; footer?: ReactNode; wide?: boolean };

export function LangToggle() {
  const { lang, toggle, t } = useLang();
  return (
    <button onClick={toggle} className="flex h-10 items-center gap-1.5 rounded-full border hairline bg-white/[0.03] px-3.5 text-xs font-semibold text-silver-200 transition hover:text-snow" aria-label={t('تغيير اللغة', 'Switch language')}>
      <Languages className="h-4 w-4" />{lang === 'ar' ? 'English' : 'العربية'}
    </button>
  );
}

export function AuthLayout({ title, subtitle, eyebrow, children, footer, wide = false }: AuthLayoutProps) {
  const { t } = useLang();
  const points = [
    { icon: ShieldCheck, ar: 'مراجعة يدوية لكل حساب من فريق التسامي', en: 'Every account manually reviewed by the TASAMI team' },
    { icon: LockKeyhole, ar: 'حماية البيانات وتشفير الجلسات', en: 'Protected data and encrypted sessions' },
    { icon: Sparkles, ar: 'تجربة عربية أولاً، بمعايير خاصة', en: 'Arabic-first, held to private standards' },
  ];

  return (
    <div className="relative min-h-screen overflow-hidden bg-ink">
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        <div className="absolute -top-48 start-[-10%] h-[640px] w-[640px] rounded-full bg-burgundy-700/25 blur-[160px]" />
        <div className="absolute bottom-[-20%] end-[-10%] h-[560px] w-[560px] rounded-full bg-indigo-600/20 blur-[160px]" />
        <div className="absolute inset-0 grid-bg opacity-50 [mask-image:radial-gradient(ellipse_at_center,black,transparent_75%)]" />
      </div>

      <header className="relative z-10 mx-auto flex h-20 max-w-7xl items-center justify-between px-5 sm:px-8">
        <Link to="/" aria-label={t('الرئيسية', 'Home')}><Logo size="sm" /></Link>
        <LangToggle />
      </header>

      <div className="relative z-10 mx-auto grid max-w-7xl items-center gap-10 px-5 pb-16 pt-4 sm:px-8 lg:min-h-[calc(100vh-5rem)] lg:grid-cols-[1fr_1.05fr] lg:gap-16 lg:pb-20">
        <aside className="relative hidden lg:block">
          <div className="relative mx-auto flex h-[360px] w-[360px] items-center justify-center">
            <div className="absolute inset-0 rounded-full border border-white/[0.06]" />
            <div className="absolute inset-8 animate-spin-slow rounded-full border border-dashed border-burgundy-400/20" />
            <div className="absolute inset-16 rounded-full border border-indigo-400/15" />
            <div className="absolute inset-0 animate-spin-slow [animation-duration:24s]">
              <span className="absolute start-1/2 top-0 h-2 w-2 -translate-x-1/2 rounded-full bg-burgundy-300 shadow-glow-burgundy" />
            </div>
            <div className="absolute inset-16 animate-spin-slow [animation-direction:reverse] [animation-duration:32s]">
              <span className="absolute bottom-0 start-1/2 h-1.5 w-1.5 -translate-x-1/2 rounded-full bg-indigo-300 shadow-glow" />
            </div>
            <div className="absolute h-44 w-44 rounded-full bg-gradient-to-br from-burgundy-600/40 to-indigo-600/30 blur-3xl" />
            <div className="relative animate-float"><LogoMark size={132} animated /></div>
          </div>
          <div className="mt-10 text-center">
            <h2 className="text-3xl font-semibold leading-snug text-gradient">{t('رؤية تتجاوز حدود الأسواق', 'A vision beyond the markets')}</h2>
            <p className="mx-auto mt-4 max-w-sm text-sm leading-7 text-silver-400">
              {t('منصة خاصة تجمع المعرفة المالية والتحليل المتقدم والتقنية الذكية، لأعضاء معتمدين فقط.', 'A private platform uniting financial knowledge, advanced analysis and intelligent technology — for approved members only.')}
            </p>
          </div>
          <ul className="mx-auto mt-8 max-w-sm space-y-3">
            {points.map(({ icon: Icon, ar, en }) => (
              <li key={en} className="flex items-center gap-3 rounded-2xl border hairline bg-white/[0.02] px-4 py-3 text-sm text-silver-300">
                <Icon className="h-4 w-4 shrink-0 text-burgundy-300" />{t(ar, en)}
              </li>
            ))}
          </ul>
        </aside>

        <main className={`mx-auto w-full ${wide ? 'max-w-xl' : 'max-w-md'} animate-fade-up`}>
          <div className="mb-6 flex justify-center lg:hidden"><LogoMark size={64} animated /></div>
          <div className="glass-strong gradient-border noise relative overflow-hidden rounded-[2rem] p-6 shadow-luxe sm:p-9">
            <div className="relative">
              {eyebrow && <p className="eyebrow mb-3">{eyebrow}</p>}
              <h1 className="text-2xl font-semibold text-snow sm:text-3xl">{title}</h1>
              {subtitle && <p className="mt-2 text-sm leading-7 text-silver-400">{subtitle}</p>}
              <div className="mt-7">{children}</div>
            </div>
          </div>
          {footer && <div className="mt-6 text-center text-sm text-silver-400">{footer}</div>}
        </main>
      </div>
    </div>
  );
}
