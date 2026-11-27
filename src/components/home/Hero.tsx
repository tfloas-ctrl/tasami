import { useEffect, useRef } from 'react';
import { ArrowLeft, ArrowRight, LockKeyhole } from 'lucide-react';
import { useLang } from '@/lib/i18n';
import { useRouter } from '@/lib/router';
import { useAuth } from '@/lib/auth';
import { useSettings } from '@/lib/settings';
import { Button } from '@/components/ui/Button';
import { ParticleField } from '@/components/home/hero/ParticleField';
import { HeroGeometry } from '@/components/home/hero/HeroGeometry';

const streaks = [
  { top: '18%', delay: '0s', width: '38%', duration: '7s' },
  { top: '42%', delay: '2.4s', width: '26%', duration: '9s' },
  { top: '67%', delay: '4.1s', width: '34%', duration: '8s' },
  { top: '84%', delay: '1.2s', width: '22%', duration: '10s' },
];

function AnimatedLine({ text, startIndex, className }: { text: string; startIndex: number; className: string }) {
  const words = text.split(/\s+/).filter(Boolean);
  return (
    <span className="block">
      {words.map((word, i) => (
        <span key={`${word}-${i}`} className="inline-block pb-[0.12em]">
          <span
            className={`inline-block animate-fade-up ${className}`}
            style={{ animationDelay: `${0.25 + (startIndex + i) * 0.11}s` }}
          >
            {word}
          </span>
          {i < words.length - 1 && <span className="inline-block">&nbsp;</span>}
        </span>
      ))}
    </span>
  );
}

export function Hero() {
  const { t, lang, dir } = useLang();
  const { navigate } = useRouter();
  const { session } = useAuth();
  const { settings } = useSettings();
  const sectionRef = useRef<HTMLElement>(null);

  const headline = (lang === 'ar' ? settings.hero.headline_ar : settings.hero.headline_en) || '';
  const [lineOne = '', ...rest] = headline.split('\n');
  const lineTwo = rest.join(' ');
  const firstLineWords = lineOne.split(/\s+/).filter(Boolean).length;
  const sub = lang === 'ar' ? settings.hero.sub_ar : settings.hero.sub_en;
  const Arrow = dir === 'rtl' ? ArrowLeft : ArrowRight;

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return undefined;
    const fine = window.matchMedia('(pointer: fine)').matches;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!fine || reduced) return undefined;
    const layers = Array.from(section.querySelectorAll<HTMLElement>('[data-depth]'));
    let tx = 0;
    let ty = 0;
    let x = 0;
    let y = 0;
    let frame = 0;
    const tick = () => {
      x += (tx - x) * 0.08;
      y += (ty - y) * 0.08;
      for (const layer of layers) {
        const depth = Number(layer.dataset.depth ?? 0);
        layer.style.transform = `translate3d(${(x * depth).toFixed(2)}px, ${(y * depth).toFixed(2)}px, 0)`;
      }
      frame = Math.abs(tx - x) > 0.001 || Math.abs(ty - y) > 0.001 ? requestAnimationFrame(tick) : 0;
    };
    const onMove = (event: PointerEvent) => {
      const rect = section.getBoundingClientRect();
      tx = (event.clientX - rect.left) / rect.width - 0.5;
      ty = (event.clientY - rect.top) / rect.height - 0.5;
      if (!frame) frame = requestAnimationFrame(tick);
    };
    const onLeave = () => {
      tx = 0;
      ty = 0;
      if (!frame) frame = requestAnimationFrame(tick);
    };
    section.addEventListener('pointermove', onMove, { passive: true });
    section.addEventListener('pointerleave', onLeave);
    return () => {
      section.removeEventListener('pointermove', onMove);
      section.removeEventListener('pointerleave', onLeave);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <section
      id="hero"
      ref={sectionRef}
      aria-label={t('التسامي — المقدمة', 'TASAMI — introduction')}
      className="noise relative isolate flex min-h-[100svh] items-center overflow-hidden bg-ink pb-28 pt-28 sm:pt-32"
    >
      <div aria-hidden="true" className="absolute inset-0 -z-10">
        <div data-depth="-4" className="absolute inset-[-24px] will-change-transform">
          <img
            src="/images/backgrounds/IMG_3243.jpeg"
            alt=""
            fetchPriority="high"
            decoding="async"
            className="h-full w-full object-cover object-[50%_40%] opacity-80 saturate-[.85]"
            style={{ animation: 'tasami-kenburns 28s ease-in-out infinite alternate' }}
          />
        </div>
        <div className="absolute inset-0 bg-indigo-950/45 mix-blend-multiply" />
        <div className="absolute inset-0 bg-gradient-to-l from-ink/95 via-ink/70 to-ink/25 ltr:bg-gradient-to-r" />
        <div className="absolute inset-0 bg-gradient-to-b from-ink/80 via-transparent to-transparent" />
        <div className="absolute inset-0 bg-ink/35 lg:hidden" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_60%_at_70%_20%,rgba(30,63,168,.55),transparent_70%)] rtl:bg-[radial-gradient(ellipse_80%_60%_at_30%_20%,rgba(30,63,168,.55),transparent_70%)]" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_60%_50%_at_15%_85%,rgba(47,54,158,.45),transparent_70%)] rtl:bg-[radial-gradient(ellipse_60%_50%_at_85%_85%,rgba(47,54,158,.45),transparent_70%)]" />
        <div data-depth="6" className="absolute inset-0 will-change-transform">
          <div className="grid-bg absolute inset-[-40px] [mask-image:radial-gradient(ellipse_70%_60%_at_50%_45%,black,transparent_75%)]" />
        </div>
        <div data-depth="-14" className="absolute inset-0 will-change-transform">
          <ParticleField />
        </div>
        {streaks.map((streak) => (
          <div key={streak.top} className="absolute inset-x-0 overflow-hidden" style={{ top: streak.top, height: 1 }}>
            <div
              className="h-px animate-streak bg-gradient-to-r from-transparent via-burgundy-300/50 to-transparent"
              style={{ width: streak.width, animationDelay: streak.delay, animationDuration: streak.duration }}
            />
          </div>
        ))}
        <div className="absolute inset-x-0 bottom-0 h-48 bg-gradient-to-t from-ink to-transparent" />
      </div>

      <div className="relative mx-auto grid w-full max-w-7xl items-center gap-12 px-5 sm:px-8 lg:grid-cols-12 lg:gap-8">
        <div className="pointer-events-none absolute left-1/2 top-1/2 w-[min(92vw,560px)] -translate-x-1/2 -translate-y-1/2 opacity-25 lg:hidden">
          <HeroGeometry />
        </div>

        <div className="relative lg:col-span-7">
          <p className="glass inline-flex animate-fade-in items-center gap-3 rounded-full px-4 py-2 text-xs text-silver-200 sm:text-sm">
            <span className="relative flex h-1.5 w-1.5" aria-hidden="true">
              <span className="absolute inset-0 rounded-full bg-burgundy-300" />
            </span>
            {settings.founding_verified ? (
              <span>
                {t(`منذ ${settings.founding_year}`, `Since ${settings.founding_year}`)}
                <span className="mx-2 text-silver-600">|</span>
                <span className="font-display tracking-wider text-silver-400">{t(`Since ${settings.founding_year}`, `منذ ${settings.founding_year}`)}</span>
              </span>
            ) : (
              <span>
                {t('منظومة مالية ذكية', 'Intelligent financial ecosystem')}
                <span className="mx-2 text-silver-600">|</span>
                <span className="font-display tracking-wider text-silver-400">{t('Intelligent financial ecosystem', 'منظومة مالية ذكية')}</span>
              </span>
            )}
          </p>

          <h1 className="mt-8 font-semibold tracking-tight">
            <AnimatedLine
              text={lineOne}
              startIndex={0}
              className={`text-metal text-6xl sm:text-7xl lg:text-8xl ${lang === 'en' ? 'font-display font-semibold tracking-wide' : ''}`}
            />
            {lineTwo && (
              <AnimatedLine
                text={lineTwo}
                startIndex={firstLineWords}
                className={`text-gradient mt-3 text-3xl font-light leading-[1.3] sm:text-5xl lg:text-[3.4rem] ${lang === 'en' ? 'font-display font-normal' : ''}`}
              />
            )}
          </h1>

          <p className="mt-8 max-w-xl animate-fade-up text-base font-light leading-loose text-silver-300 [animation-delay:.9s] sm:text-lg">
            {sub}
          </p>

          <div className="mt-10 flex animate-fade-up flex-col gap-3 [animation-delay:1.1s] sm:flex-row sm:items-center sm:gap-4">
            <Button size="lg" onClick={() => navigate('#about')} className="group">
              {t('اكتشف التسامي', 'Discover TASAMI')}
              <Arrow className="h-5 w-5 transition-transform duration-300 rtl:group-hover:-translate-x-1 ltr:group-hover:translate-x-1" aria-hidden="true" />
            </Button>
            <Button
              size="lg"
              variant="secondary"
              onClick={() => navigate(session ? '/dashboard' : '/login')}
              icon={<LockKeyhole className="h-4 w-4 text-indigo-300" aria-hidden="true" />}
            >
              {t('دخول المستثمرين', 'Investor access')}
            </Button>
          </div>
        </div>

        <div className="relative hidden lg:col-span-5 lg:block">
          <div className="mx-auto w-full max-w-[520px] animate-fade-in [animation-delay:.4s]">
            <HeroGeometry />
          </div>
        </div>
      </div>

      <button
        type="button"
        onClick={() => navigate('#about')}
        aria-label={t('انتقل إلى القسم التالي', 'Scroll to the next section')}
        className="group absolute bottom-8 left-1/2 flex -translate-x-1/2 flex-col items-center gap-3 text-[11px] tracking-[0.3em] text-silver-400 transition hover:text-snow"
      >
        <span>{t('اكتشف', 'DISCOVER')}</span>
        <span className="relative block h-14 w-px overflow-hidden bg-white/10">
          <span
            className="absolute inset-x-0 top-0 block h-4 bg-gradient-to-b from-transparent via-snow to-transparent"
            style={{ animation: 'tasami-drop 2.4s cubic-bezier(.6,0,.4,1) infinite' }}
          />
        </span>
      </button>
      <style>{'@keyframes tasami-drop{0%{transform:translateY(-100%)}100%{transform:translateY(350%)}}@keyframes tasami-kenburns{0%{transform:scale(1.04)}100%{transform:scale(1.12) translate3d(-1%,-1%,0)}}'}</style>
    </section>
  );
}
