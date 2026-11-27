export type Candle = { o: number; h: number; l: number; c: number };
export type Point = [number, number];

export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function generateCloses(count: number, seed: number, { start = 100, drift = 0, vol = 1.2, cycle = 0, cycleAmp = 0 } = {}) {
  const rand = mulberry32(seed);
  const out: number[] = [];
  let price = start;
  for (let i = 0; i < count; i += 1) {
    const wave = cycle ? Math.sin((i / cycle) * Math.PI * 2) * cycleAmp - Math.sin(((i - 1) / cycle) * Math.PI * 2) * cycleAmp : 0;
    price = Math.max(1, price + drift + (rand() - 0.5) * 2 * vol + wave);
    out.push(price);
  }
  return out;
}

export function generateCandles(count: number, seed: number, options: Parameters<typeof generateCloses>[2] = {}) {
  const rand = mulberry32(seed * 7 + 3);
  const closes = generateCloses(count, seed, options);
  const vol = options.vol ?? 1.2;
  return closes.map<Candle>((c, i) => {
    const o = i === 0 ? c - (rand() - 0.5) * vol : closes[i - 1] + (rand() - 0.5) * vol * 0.3;
    const h = Math.max(o, c) + rand() * vol * 0.9;
    const l = Math.min(o, c) - rand() * vol * 0.9;
    return { o, h, l, c };
  });
}

export function extent(values: number[], pad = 0): [number, number] {
  let min = Infinity;
  let max = -Infinity;
  for (const v of values) {
    if (!Number.isFinite(v)) continue;
    if (v < min) min = v;
    if (v > max) max = v;
  }
  const span = max - min || 1;
  return [min - span * pad, max + span * pad];
}

export function scale(d0: number, d1: number, r0: number, r1: number) {
  const k = (r1 - r0) / (d1 - d0 || 1);
  return (v: number) => r0 + (v - d0) * k;
}

export function linePath(points: Point[]) {
  let d = '';
  let pen = false;
  for (const [x, y] of points) {
    if (!Number.isFinite(y)) {
      pen = false;
      continue;
    }
    d += `${pen ? 'L' : 'M'}${x.toFixed(2)} ${y.toFixed(2)} `;
    pen = true;
  }
  return d.trim();
}

export function areaPath(points: Point[], baseY: number) {
  const valid = points.filter(([, y]) => Number.isFinite(y));
  if (!valid.length) return '';
  return `${linePath(valid)} L${valid[valid.length - 1][0].toFixed(2)} ${baseY} L${valid[0][0].toFixed(2)} ${baseY} Z`;
}

export function sma(values: number[], period: number) {
  const out: number[] = [];
  let sum = 0;
  for (let i = 0; i < values.length; i += 1) {
    sum += values[i];
    if (i >= period) sum -= values[i - period];
    out.push(i >= period - 1 ? sum / period : NaN);
  }
  return out;
}

export function ema(values: number[], period: number) {
  const k = 2 / (period + 1);
  const out: number[] = [];
  let prev = values[0];
  for (let i = 0; i < values.length; i += 1) {
    prev = i === 0 ? values[0] : values[i] * k + prev * (1 - k);
    out.push(prev);
  }
  return out;
}

export function rsi(values: number[], period = 14) {
  const out: number[] = new Array(values.length).fill(NaN);
  if (values.length <= period) return out;
  let gain = 0;
  let loss = 0;
  for (let i = 1; i <= period; i += 1) {
    const diff = values[i] - values[i - 1];
    if (diff >= 0) gain += diff;
    else loss -= diff;
  }
  gain /= period;
  loss /= period;
  out[period] = loss === 0 ? 100 : 100 - 100 / (1 + gain / loss);
  for (let i = period + 1; i < values.length; i += 1) {
    const diff = values[i] - values[i - 1];
    gain = (gain * (period - 1) + Math.max(diff, 0)) / period;
    loss = (loss * (period - 1) + Math.max(-diff, 0)) / period;
    out[i] = loss === 0 ? 100 : 100 - 100 / (1 + gain / loss);
  }
  return out;
}

export function macd(values: number[], fast = 12, slow = 26, signal = 9) {
  const f = ema(values, fast);
  const s = ema(values, slow);
  const line = values.map((_, i) => f[i] - s[i]);
  const sig = ema(line, signal);
  const hist = line.map((v, i) => v - sig[i]);
  return { line, signal: sig, hist };
}

export function clamp(v: number, min: number, max: number) {
  return Math.min(max, Math.max(min, v));
}
