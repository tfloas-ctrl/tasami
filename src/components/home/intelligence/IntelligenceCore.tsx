import { useEffect, useMemo, useRef, useState } from 'react';
import { mulberry32 } from './data';

const C = 250;

function buildNetwork() {
  const rand = mulberry32(7);
  const nodes: { x: number; y: number; r: number; layer: number }[] = [];
  const layers = [
    { radius: 92, count: 6 },
    { radius: 150, count: 10 },
    { radius: 208, count: 14 },
  ];
  layers.forEach(({ radius, count }, layer) => {
    for (let i = 0; i < count; i += 1) {
      const angle = (i / count) * Math.PI * 2 + layer * 0.35 + (rand() - 0.5) * 0.25;
      const rr = radius + (rand() - 0.5) * 18;
      nodes.push({ x: C + Math.cos(angle) * rr, y: C + Math.sin(angle) * rr, r: 1.6 + rand() * 1.8, layer });
    }
  });
  const edges: [number, number][] = [];
  nodes.forEach((a, i) => {
    nodes.forEach((b, j) => {
      if (j <= i || Math.abs(a.layer - b.layer) > 1) return;
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (d < (a.layer === b.layer ? 100 : 92)) edges.push([i, j]);
    });
  });
  nodes.forEach((n, i) => {
    if (n.layer === 0) edges.push([-1, i]);
  });
  return { nodes, edges };
}

export function IntelligenceCore() {
  const { nodes, edges } = useMemo(buildNetwork, []);
  const svgRef = useRef<SVGSVGElement>(null);
  const [motion, setMotion] = useState(false);

  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    setMotion(!reduce.matches);
    const svg = svgRef.current;
    if (!svg) return undefined;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) svg.unpauseAnimations();
      else svg.pauseAnimations();
    });
    observer.observe(svg);
    return () => observer.disconnect();
  }, []);

  const point = (i: number) => (i === -1 ? { x: C, y: C } : nodes[i]);
  const pulseEdges = edges.filter((_, i) => i % 3 === 0).slice(0, 18);

  return (
    <div aria-hidden="true" className="relative mx-auto aspect-square w-full max-w-[520px]">
      <div className="absolute inset-[12%] rounded-full bg-burgundy-700/40 blur-[90px]" />
      <div className="absolute inset-[30%] rounded-full bg-indigo-500/30 blur-[60px]" />

      <div className="absolute inset-[4%] animate-spin-slow rounded-full border border-dashed border-indigo-300/15 [animation-duration:70s]" />
      <div className="absolute inset-[14%] animate-spin-slow [animation-direction:reverse] [animation-duration:45s]">
        <div className="absolute inset-0 rounded-full border border-burgundy-300/20" />
        <span className="absolute -top-1 left-1/2 h-2 w-2 -translate-x-1/2 rounded-full bg-burgundy-300 shadow-[0_0_12px_rgba(147,180,253,.9)]" />
      </div>
      <div className="absolute inset-[24%] animate-spin-slow [animation-duration:30s]">
        <div className="absolute inset-0 rounded-full border border-indigo-300/25" style={{ transform: 'rotateX(68deg)' }} />
        <span className="absolute bottom-[12%] right-[6%] h-1.5 w-1.5 rounded-full bg-indigo-200 shadow-[0_0_10px_rgba(194,192,231,.9)]" />
      </div>

      <svg ref={svgRef} viewBox="0 0 500 500" className="relative h-full w-full" fill="none">
        <defs>
          <radialGradient id="core-fill" cx="50%" cy="45%" r="55%">
            <stop offset="0" stopColor="#DFE3FF" />
            <stop offset=".35" stopColor="#7480F5" />
            <stop offset=".8" stopColor="#2F369E" />
            <stop offset="1" stopColor="#151A40" />
          </radialGradient>
          <radialGradient id="core-halo" cx="50%" cy="50%" r="50%">
            <stop offset="0" stopColor="#7480F5" stopOpacity=".55" />
            <stop offset="1" stopColor="#7480F5" stopOpacity="0" />
          </radialGradient>
        </defs>

        {edges.map(([a, b]) => {
          const p = point(a);
          const q = point(b);
          return <line key={`${a}-${b}`} x1={p.x} y1={p.y} x2={q.x} y2={q.y} stroke={a === -1 ? '#9DA8FB' : '#D7D4DD'} strokeOpacity={a === -1 ? 0.22 : 0.08} strokeWidth=".8" />;
        })}

        {motion &&
          pulseEdges.map(([a, b], i) => {
            const p = point(a);
            const q = point(b);
            const reverse = i % 2 === 0;
            const path = reverse ? `M${q.x},${q.y}L${p.x},${p.y}` : `M${p.x},${p.y}L${q.x},${q.y}`;
            return (
              <circle key={`pulse-${a}-${b}`} r="2" fill={i % 3 === 0 ? '#93B4FD' : '#C3CAFE'} opacity="0">
                <animateMotion dur={`${2.2 + (i % 5) * 0.45}s`} begin={`${(i * 0.37) % 3}s`} repeatCount="indefinite" path={path} />
                <animate attributeName="opacity" values="0;1;1;0" dur={`${2.2 + (i % 5) * 0.45}s`} begin={`${(i * 0.37) % 3}s`} repeatCount="indefinite" />
              </circle>
            );
          })}

        {nodes.map((n, i) => (
          <g key={i}>
            <circle cx={n.x} cy={n.y} r={n.r + 3} fill={n.layer === 1 ? '#3B6EF0' : '#4F5BE6'} fillOpacity=".15" />
            <circle cx={n.x} cy={n.y} r={n.r} fill={n.layer === 1 ? '#BFD3FE' : '#C3CAFE'}>
              {motion && i % 4 === 0 && (
                <animate attributeName="opacity" values="1;.35;1" dur={`${3 + (i % 3)}s`} repeatCount="indefinite" />
              )}
            </circle>
          </g>
        ))}

        <circle cx={C} cy={C} r="78" fill="url(#core-halo)" />
        <circle cx={C} cy={C} r="44" fill="url(#core-fill)">
          {motion && <animate attributeName="r" values="42;47;42" dur="4s" repeatCount="indefinite" />}
        </circle>
        <circle cx={C} cy={C} r="56" stroke="#C3CAFE" strokeOpacity=".35" strokeWidth=".8">
          {motion && (
            <>
              <animate attributeName="r" values="48;96" dur="3.2s" repeatCount="indefinite" />
              <animate attributeName="stroke-opacity" values=".5;0" dur="3.2s" repeatCount="indefinite" />
            </>
          )}
        </circle>
        <path d="M232 262 244 248l6 6 14-17" stroke="#F5F3F7" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" opacity=".9" />
      </svg>
    </div>
  );
}
