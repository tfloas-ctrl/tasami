import { useEffect, useRef } from 'react';

type Particle = { x: number; y: number; vx: number; vy: number; r: number; hue: 0 | 1 };
type Stream = { x: number; y: number; speed: number; length: number };

const LINK_DISTANCE = 140;

export function ParticleField({ className = '' }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return undefined;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let width = 0;
    let height = 0;
    let particles: Particle[] = [];
    let streams: Stream[] = [];
    let frame = 0;
    let visible = true;
    let last = performance.now();

    const seed = () => {
      const mobile = width < 768;
      const count = mobile ? 28 : 60;
      particles = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.18,
        vy: (Math.random() - 0.5) * 0.18,
        r: Math.random() * 1.3 + 0.4,
        hue: Math.random() > 0.55 ? 1 : 0,
      }));
      const streamCount = mobile ? 4 : 9;
      streams = Array.from({ length: streamCount }, () => ({
        x: Math.round(Math.random() * width),
        y: Math.random() * height,
        speed: 0.6 + Math.random() * 1.2,
        length: 40 + Math.random() * 90,
      }));
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      seed();
    };

    const draw = (step: number) => {
      ctx.clearRect(0, 0, width, height);

      for (const s of streams) {
        s.y += s.speed * step;
        if (s.y - s.length > height) {
          s.y = -Math.random() * 200;
          s.x = Math.round(Math.random() * width);
        }
        const gradient = ctx.createLinearGradient(s.x, s.y - s.length, s.x, s.y);
        gradient.addColorStop(0, 'rgba(116,128,245,0)');
        gradient.addColorStop(1, 'rgba(157,168,251,0.35)');
        ctx.strokeStyle = gradient;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(s.x + 0.5, s.y - s.length);
        ctx.lineTo(s.x + 0.5, s.y);
        ctx.stroke();
      }

      for (const p of particles) {
        p.x += p.vx * step;
        p.y += p.vy * step;
        if (p.x < -10) p.x = width + 10;
        if (p.x > width + 10) p.x = -10;
        if (p.y < -10) p.y = height + 10;
        if (p.y > height + 10) p.y = -10;
      }

      for (let i = 0; i < particles.length; i += 1) {
        const a = particles[i];
        for (let j = i + 1; j < particles.length; j += 1) {
          const b = particles[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const dist = dx * dx + dy * dy;
          if (dist < LINK_DISTANCE * LINK_DISTANCE) {
            const alpha = (1 - Math.sqrt(dist) / LINK_DISTANCE) * 0.18;
            ctx.strokeStyle = a.hue === 1 && b.hue === 1 ? `rgba(116,128,245,${alpha})` : `rgba(147,180,253,${alpha})`;
            ctx.lineWidth = 0.6;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
      }

      for (const p of particles) {
        ctx.fillStyle = p.hue === 1 ? 'rgba(194,192,231,0.75)' : 'rgba(231,180,197,0.6)';
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const loop = (now: number) => {
      const step = Math.min(3, (now - last) / 16.67);
      last = now;
      draw(step);
      frame = requestAnimationFrame(loop);
    };

    const start = () => {
      if (reduced || frame || !visible || document.hidden) return;
      last = performance.now();
      frame = requestAnimationFrame(loop);
    };
    const stop = () => {
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
    };

    resize();
    draw(0);

    const resizeObserver = new ResizeObserver(() => {
      resize();
      if (!frame) draw(0);
    });
    resizeObserver.observe(canvas);

    const intersection = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) start();
      else stop();
    });
    intersection.observe(canvas);

    const onVisibility = () => (document.hidden ? stop() : start());
    document.addEventListener('visibilitychange', onVisibility);
    start();

    return () => {
      stop();
      resizeObserver.disconnect();
      intersection.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  return <canvas ref={canvasRef} aria-hidden="true" className={`pointer-events-none h-full w-full ${className}`} />;
}
