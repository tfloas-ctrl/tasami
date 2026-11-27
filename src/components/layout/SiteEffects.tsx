import { useEffect, useRef, useState } from 'react';
import { ArrowUp } from 'lucide-react';
import { useLang } from '@/lib/i18n';
import { LogoMark } from '@/components/ui/Logo';

const INTRO_KEY = 'tasami-intro-seen';
const RING = 2 * Math.PI * 22;

function prefersReducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function LoadingScreen() {
  const { t } = useLang();
  const [phase, setPhase] = useState<'hidden' | 'show' | 'leaving'>(() => {
    try {
      return sessionStorage.getItem(INTRO_KEY) ? 'hidden' : 'show';
    } catch {
      return 'show';
    }
  });
  const reduced = useRef(prefersReducedMotion());

  useEffect(() => {
    if (phase !== 'show') return undefined;
    try {
      sessionStorage.setItem(INTRO_KEY, '1');
    } catch {
      void 0;
    }
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const duration = reduced.current ? 300 : 1600;
    const leave = window.setTimeout(() => setPhase('leaving'), duration);
    return () => {
      window.clearTimeout(leave);
      document.body.style.overflow = previous;
    };
  }, [phase]);

  useEffect(() => {
    if (phase !== 'leaving') return undefined;
    const done = window.setTimeout(() => setPhase('hidden'), reduced.current ? 150 : 700);
    return () => window.clearTimeout(done);
  }, [phase]);

  if (phase === 'hidden') return null;

  return (
    <div
      role="status"
      aria-label={t('جارٍ تحميل التسامي', 'Loading TASAMI')}
      className={`fixed inset-0 z-[100] flex items-center justify-center bg-ink transition-opacity duration-700 ${phase === 'leaving' ? 'pointer-events-none opacity-0' : 'opacity-100'}`}
    >
      <div aria-hidden="true" className="absolute left-1/2 top-1/2 h-[32rem] w-[32rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-burgundy-700/40 blur-[140px]" />
      <div aria-hidden="true" className="absolute left-[60%] top-[58%] h-72 w-72 -translate-x-1/2 -translate-y-1/2 rounded-full bg-indigo-600/30 blur-[120px]" />
      <div className={`relative flex flex-col items-center transition-transform duration-700 ${phase === 'leaving' ? 'scale-[1.04]' : ''}`}>
        <div className="relative">
          <span aria-hidden="true" className="absolute inset-0 animate-pulse-ring rounded-full border border-burgundy-300/30" />
          <LogoMark size={88} animated />
        </div>
        <div className="mt-8 overflow-hidden">
          <p className="animate-fade-up text-center text-3xl font-semibold text-snow [animation-delay:.35s]">التسامي</p>
        </div>
        <div className="mt-2 overflow-hidden">
          <p className="animate-fade-up font-display text-sm tracking-[0.6em] text-silver-400 [animation-delay:.55s]">TASAMI</p>
        </div>
        <div className="mt-10 h-px w-48 overflow-hidden bg-white/10">
          <div
            className="h-full origin-left bg-gradient-to-r from-burgundy-400 via-silver-200 to-indigo-400 rtl:origin-right"
            style={{
              transform: 'scaleX(0)',
              animation: `tasami-progress ${reduced.current ? 300 : 1500}ms cubic-bezier(.4,.1,.2,1) forwards`,
            }}
          />
        </div>
      </div>
      <style>{'@keyframes tasami-progress{to{transform:scaleX(1)}}'}</style>
    </div>
  );
}

function ScrollChrome() {
  const { t } = useLang();
  const barRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<SVGCircleElement>(null);
  const [showTop, setShowTop] = useState(false);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const progress = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      if (barRef.current) barRef.current.style.transform = `scaleX(${progress})`;
      if (ringRef.current) ringRef.current.style.strokeDashoffset = String(RING * (1 - progress));
      setShowTop(window.scrollY > 600);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <>
      <div aria-hidden="true" className="pointer-events-none fixed inset-x-0 top-0 z-[60] h-0.5">
        <div
          ref={barRef}
          className="h-full origin-left bg-gradient-to-r from-burgundy-500 via-burgundy-300 to-indigo-400 shadow-[0_0_12px_rgba(96,144,250,.6)] rtl:origin-right rtl:bg-gradient-to-l"
          style={{ transform: 'scaleX(0)' }}
        />
      </div>

      <button
        type="button"
        onClick={() => window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' })}
        aria-label={t('العودة إلى الأعلى', 'Back to top')}
        tabIndex={showTop ? 0 : -1}
        aria-hidden={!showTop}
        className={`group fixed bottom-6 start-6 z-[45] flex h-14 w-14 items-center justify-center rounded-full glass-strong shadow-luxe transition-all duration-500 hover:border-indigo-400/40 ${
          showTop ? 'visible translate-y-0 opacity-100' : 'invisible translate-y-4 opacity-0'
        }`}
      >
        <svg viewBox="0 0 52 52" className="absolute inset-0 h-full w-full -rotate-90" aria-hidden="true">
          <defs>
            <linearGradient id="tasami-top-ring" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#6090FA" />
              <stop offset="1" stopColor="#7480F5" />
            </linearGradient>
          </defs>
          <circle cx="26" cy="26" r="22" fill="none" stroke="rgba(215,212,221,.08)" strokeWidth="1.5" />
          <circle
            ref={ringRef}
            cx="26"
            cy="26"
            r="22"
            fill="none"
            stroke="url(#tasami-top-ring)"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeDasharray={RING}
            strokeDashoffset={RING}
          />
        </svg>
        <ArrowUp className="relative h-5 w-5 text-silver-200 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:text-snow" aria-hidden="true" />
      </button>
    </>
  );
}

function CursorLight() {
  const ref = useRef<HTMLDivElement>(null);
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    const fine = window.matchMedia('(pointer: fine)');
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    const evaluate = () => setEnabled(fine.matches && !reduce.matches);
    evaluate();
    fine.addEventListener('change', evaluate);
    reduce.addEventListener('change', evaluate);
    return () => {
      fine.removeEventListener('change', evaluate);
      reduce.removeEventListener('change', evaluate);
    };
  }, []);

  useEffect(() => {
    if (!enabled) return undefined;
    const node = ref.current;
    if (!node) return undefined;
    let targetX = window.innerWidth / 2;
    let targetY = window.innerHeight / 3;
    let x = targetX;
    let y = targetY;
    let frame = 0;
    const tick = () => {
      x += (targetX - x) * 0.12;
      y += (targetY - y) * 0.12;
      node.style.transform = `translate3d(${x - 300}px, ${y - 300}px, 0)`;
      frame = Math.abs(targetX - x) > 0.4 || Math.abs(targetY - y) > 0.4 ? requestAnimationFrame(tick) : 0;
    };
    const onMove = (event: PointerEvent) => {
      targetX = event.clientX;
      targetY = event.clientY;
      node.style.opacity = '1';
      if (!frame) frame = requestAnimationFrame(tick);
    };
    const onLeave = () => {
      node.style.opacity = '0';
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    document.documentElement.addEventListener('pointerleave', onLeave);
    return () => {
      window.removeEventListener('pointermove', onMove);
      document.documentElement.removeEventListener('pointerleave', onLeave);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [enabled]);

  if (!enabled) return null;
  return (
    <div
      ref={ref}
      aria-hidden="true"
      className="pointer-events-none fixed left-0 top-0 z-[35] h-[600px] w-[600px] rounded-full opacity-0 mix-blend-screen transition-opacity duration-700 will-change-transform"
      style={{
        background: 'radial-gradient(circle at center, rgba(116,128,245,.10) 0%, rgba(59,110,240,.07) 35%, transparent 68%)',
      }}
    />
  );
}

export function SiteEffects() {
  return (
    <>
      <LoadingScreen />
      <ScrollChrome />
      <CursorLight />
    </>
  );
}
