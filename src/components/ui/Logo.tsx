import { useLang } from '@/lib/i18n';

type LogoProps = { size?: 'sm' | 'md' | 'lg'; animated?: boolean; showWordmark?: boolean };

const sizes = { sm: 32, md: 40, lg: 72 };

/** TASAMI monogram: an ascending peak ("tasami" = ascent) inside a faceted diamond. */
export function LogoMark({ size = 40, animated = false }: { size?: number; animated?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true" className="shrink-0">
      <defs>
        <linearGradient id="tasami-frame" x1="0" y1="0" x2="64" y2="64">
          <stop offset="0" stopColor="#93B4FD" />
          <stop offset=".5" stopColor="#D7D4DD" />
          <stop offset="1" stopColor="#7480F5" />
        </linearGradient>
        <linearGradient id="tasami-core" x1="32" y1="10" x2="32" y2="54">
          <stop offset="0" stopColor="#1E3FA8" />
          <stop offset="1" stopColor="#151A40" />
        </linearGradient>
      </defs>
      <path d="M32 3 61 32 32 61 3 32Z" fill="url(#tasami-core)" stroke="url(#tasami-frame)" strokeWidth="1.5"
        strokeDasharray={animated ? 170 : undefined} strokeDashoffset={animated ? 170 : undefined}
        className={animated ? 'animate-draw-line' : undefined} />
      <path d="M17 41 27 29l6 6 14-17" stroke="url(#tasami-frame)" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"
        strokeDasharray={animated ? 60 : undefined} strokeDashoffset={animated ? 60 : undefined}
        className={animated ? 'animate-draw-line [animation-delay:.6s]' : undefined} />
      <path d="M41 18h6v6" stroke="#F5F3F7" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Logo({ size = 'md', animated = false, showWordmark = true }: LogoProps) {
  const { lang } = useLang();
  const px = sizes[size];
  return (
    <span className="inline-flex items-center gap-3">
      <LogoMark size={px} animated={animated} />
      {showWordmark && (
        <span className="flex flex-col leading-none">
          <span className={`font-semibold text-snow ${size === 'lg' ? 'text-3xl' : 'text-lg'}`}>{lang === 'ar' ? 'التسامي' : 'TASAMI'}</span>
          <span className={`font-display tracking-[0.42em] text-silver-400 ${size === 'lg' ? 'mt-2 text-sm' : 'mt-1 text-[10px]'}`}>
            {lang === 'ar' ? 'TASAMI' : 'التسامي'}
          </span>
        </span>
      )}
    </span>
  );
}
