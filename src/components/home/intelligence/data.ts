export type InstrumentKey = 'GOLD' | 'NAS100' | 'EURUSD' | 'BTCUSD';

export const instrumentList: { key: InstrumentKey; label: string; ar: string; en: string; base: number; digits: number; vol: number; drift: number; seed: number }[] = [
  { key: 'GOLD', label: 'GOLD', ar: 'الذهب', en: 'Gold', base: 2300, digits: 2, vol: 0.006, drift: 0.0009, seed: 11 },
  { key: 'NAS100', label: 'NAS100', ar: 'ناسداك 100', en: 'Nasdaq 100', base: 18000, digits: 0, vol: 0.008, drift: -0.0004, seed: 29 },
  { key: 'EURUSD', label: 'EUR/USD', ar: 'اليورو/الدولار', en: 'Euro / Dollar', base: 1.08, digits: 4, vol: 0.003, drift: 0.00005, seed: 53 },
  { key: 'BTCUSD', label: 'BTC/USD', ar: 'بيتكوين', en: 'Bitcoin', base: 62000, digits: 0, vol: 0.018, drift: 0.0012, seed: 87 },
];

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

export const SERIES_LENGTH = 80;

export function generateSeries(key: InstrumentKey) {
  const inst = instrumentList.find((i) => i.key === key) ?? instrumentList[0];
  const rand = mulberry32(inst.seed);
  const out: number[] = [];
  let value = inst.base;
  for (let i = 0; i < SERIES_LENGTH; i += 1) {
    const cycle = Math.sin(i / 7 + inst.seed) * inst.vol * 0.35;
    const shock = (rand() + rand() + rand() - 1.5) * inst.vol;
    value *= 1 + inst.drift + cycle + shock;
    out.push(value);
  }
  return out;
}

export function sma(series: number[], period: number) {
  return series.map((_, i) => {
    if (i < period - 1) return null;
    let sum = 0;
    for (let j = i - period + 1; j <= i; j += 1) sum += series[j];
    return sum / period;
  });
}

export function returns(series: number[]) {
  return series.slice(1).map((v, i) => v / series[i] - 1);
}

export function rollingVol(series: number[], window = 10) {
  const r = returns(series);
  return r.map((_, i) => {
    if (i < window - 1) return null;
    const slice = r.slice(i - window + 1, i + 1);
    const mean = slice.reduce((a, b) => a + b, 0) / slice.length;
    const variance = slice.reduce((a, b) => a + (b - mean) ** 2, 0) / slice.length;
    return Math.sqrt(variance) * 100;
  });
}

export function drawdown(series: number[]) {
  let peak = series[0];
  return series.map((v) => {
    peak = Math.max(peak, v);
    return ((v - peak) / peak) * 100;
  });
}

export function slope(series: number[]) {
  const n = series.length;
  const xm = (n - 1) / 2;
  const ym = series.reduce((a, b) => a + b, 0) / n;
  let num = 0;
  let den = 0;
  series.forEach((y, x) => {
    num += (x - xm) * (y - ym);
    den += (x - xm) ** 2;
  });
  const m = num / den;
  return { m, b: ym - m * xm, pctPerBar: (m / ym) * 100 };
}

export function pivots(series: number[], span = 4) {
  const highs: number[] = [];
  const lows: number[] = [];
  for (let i = span; i < series.length - span; i += 1) {
    const win = series.slice(i - span, i + span + 1);
    if (series[i] === Math.max(...win)) highs.push(i);
    if (series[i] === Math.min(...win)) lows.push(i);
  }
  return { highs, lows };
}

export function analyze(key: InstrumentKey) {
  const series = generateSeries(key);
  const ma = sma(series, 20);
  const vol = rollingVol(series);
  const dd = drawdown(series);
  const recent = series.slice(-40);
  const trend = slope(recent);
  const last = series[series.length - 1];
  const lastMa = ma[ma.length - 1] ?? last;
  const volValues = vol.filter((v): v is number => v !== null);
  const volAvg = volValues.reduce((a, b) => a + b, 0) / volValues.length;
  const volLast = volValues[volValues.length - 1];
  const maxDd = Math.min(...dd);
  const { highs, lows } = pivots(series);
  const min = Math.min(...series);
  const max = Math.max(...series);
  const change = (last / series[0] - 1) * 100;
  const trendLabel: 'up' | 'down' | 'flat' = trend.pctPerBar > 0.04 ? 'up' : trend.pctPerBar < -0.04 ? 'down' : 'flat';
  return { series, ma, vol, dd, trend, trendLabel, last, lastMa, aboveMa: last >= lastMa, volAvg, volLast, maxDd, highs, lows, min, max, change };
}

export type Analysis = ReturnType<typeof analyze>;
