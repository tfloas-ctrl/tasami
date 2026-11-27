import { useId } from 'react';
import { LogoMark } from '@/components/ui/Logo';

const ticks = Array.from({ length: 72 }, (_, i) => i * 5);
const latticeNodes = [
  [200, 40], [360, 200], [200, 360], [40, 200],
  [120, 120], [280, 120], [280, 280], [120, 280],
];

export function HeroGeometry() {
  const ringId = `hero-ring-${useId().replace(/:/g, '')}`;
  return (
    <div aria-hidden="true" className="relative aspect-square w-full">
      <div data-depth="10" className="absolute inset-0 will-change-transform">
        <div className="absolute inset-0 animate-spin-slow [animation-duration:120s]">
          <svg viewBox="0 0 400 400" className="h-full w-full" fill="none">
            <defs>
              <linearGradient id={ringId} x1="0" y1="0" x2="400" y2="400" gradientUnits="userSpaceOnUse">
                <stop offset="0" stopColor="#93B4FD" stopOpacity=".55" />
                <stop offset=".5" stopColor="#D7D4DD" stopOpacity=".12" />
                <stop offset="1" stopColor="#7480F5" stopOpacity=".55" />
              </linearGradient>
            </defs>
            <circle cx="200" cy="200" r="196" stroke={`url(#${ringId})`} strokeWidth=".6" />
            {ticks.map((deg) => (
              <line
                key={deg}
                x1="200"
                y1="6"
                x2="200"
                y2={deg % 30 === 0 ? 18 : 11}
                stroke={deg % 30 === 0 ? '#D7D4DD' : '#5D5869'}
                strokeOpacity={deg % 30 === 0 ? 0.6 : 0.5}
                strokeWidth=".7"
                transform={`rotate(${deg} 200 200)`}
              />
            ))}
            <circle cx="200" cy="4" r="2.4" fill="#93B4FD" />
          </svg>
        </div>
      </div>

      <div data-depth="22" className="absolute inset-[11%] will-change-transform">
        <div className="absolute inset-0 animate-spin-slow [animation-direction:reverse] [animation-duration:80s]">
          <svg viewBox="0 0 400 400" className="h-full w-full" fill="none">
            <circle cx="200" cy="200" r="190" stroke="#9DA8FB" strokeOpacity=".22" strokeWidth=".8" strokeDasharray="2 10" />
            <path d="M200 10 390 200 200 390 10 200Z" stroke={`url(#${ringId})`} strokeWidth=".8" />
            <path d="M200 70 330 200 200 330 70 200Z" stroke="#D7D4DD" strokeOpacity=".14" strokeWidth=".8" />
            <path d="M40 40h320v320H40Z" stroke="#7480F5" strokeOpacity=".12" strokeWidth=".6" />
            {latticeNodes.map(([x, y]) => (
              <g key={`${x}-${y}`}>
                <line x1="200" y1="200" x2={x} y2={y} stroke="#D7D4DD" strokeOpacity=".07" strokeWidth=".6" />
                <circle cx={x} cy={y} r="2" fill="#C3CAFE" fillOpacity=".7" />
              </g>
            ))}
            <circle cx="390" cy="200" r="3" fill="#7480F5" />
          </svg>
        </div>
      </div>

      <div data-depth="34" className="absolute inset-[27%] will-change-transform">
        <div className="absolute inset-0 animate-spin-slow [animation-duration:50s]">
          <svg viewBox="0 0 400 400" className="h-full w-full" fill="none">
            <circle cx="200" cy="200" r="194" stroke="#93B4FD" strokeOpacity=".3" strokeWidth="1" strokeDasharray="60 22 4 22" />
            <circle cx="200" cy="200" r="150" stroke="#D7D4DD" strokeOpacity=".08" strokeWidth="1" />
          </svg>
        </div>
      </div>

      <div data-depth="46" className="absolute inset-0 flex items-center justify-center will-change-transform">
        <div className="relative">
          <div className="absolute inset-[-60%] rounded-full bg-burgundy-600/30 blur-3xl" />
          <div className="absolute inset-[-30%] rounded-full bg-indigo-500/20 blur-2xl" />
          <span className="absolute inset-[-14%] animate-pulse-ring rounded-full border border-burgundy-300/25 [animation-duration:3.6s]" />
          <div className="relative animate-float">
            <LogoMark size={112} animated />
          </div>
        </div>
      </div>
    </div>
  );
}
