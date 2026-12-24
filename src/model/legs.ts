import type { Stop, Trip } from './types';
import { stopDates } from './trip';
import { stopWx, toF, type Wx } from './weather';

export type Leg = { stop: Stop; share: number; nights: number; hi: number; lo: number; rain: number; snow: number; wind: number; known: boolean; real: boolean };
const F = (w: Wx) => ({ ...w, hi: toF(w.hi), lo: toF(w.lo) });

/** One entry per stop, in Fahrenheit, with how much of the trip it covers. */
export function legs(t: Trip): Leg[] {
  const total = t.stops.reduce((s, x) => s + Math.max(1, x.nights), 0) || 1;
  return t.stops.map(stop => {
    const w = stopWx(stop, stopDates(t, stop)?.days), f = w ? F(w) : { hi: 68, lo: 52, rain: 0.25, snow: 0, wind: 0 };
    return { stop, share: Math.max(1, stop.nights) / total, nights: Math.max(1, stop.nights), hi: f.hi, lo: f.lo, rain: f.rain, snow: f.snow, wind: f.wind, known: !!w, real: !!w?.real };
  });
}
