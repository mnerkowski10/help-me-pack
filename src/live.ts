// Keeps each trip's weather fresh in the background, and remembers what is loading or failed.
import { useEffect, useState } from 'preact/hooks';
import type { Stop, Trip } from './model/types';
import { get, now, setTrip } from './store';
import { stopDates } from './model/trip';
import { forecastOpens, realForecast, usualWeather } from './model/weather';

type Status = 'loading' | 'failed';
const status = new Map<string, Status>(), subs = new Set<() => void>();
const mark = (k: string, v?: Status) => { v ? status.set(k, v) : status.delete(k); subs.forEach(f => f()); };
const HOURS = 3600000;
const key = (s: Stop, from: string, to: string) => `${s.place.lat},${s.place.lon}:${from}:${to}`;
const put = (tid: string, sid: string, o: Partial<Stop>) => setTrip(tid, t => ({ ...t, stops: t.stops.map(s => s.id === sid ? { ...s, ...o } : s) }));

export async function refresh(tid: string, force = false): Promise<void> {
  const t = get().trips.find(x => x.id === tid);
  if (!t?.start || !t.end || t.status === 'done') return;
  await Promise.all(t.stops.map(async s => {
    const d = stopDates(t, s);
    if (!d || s.place.lat === undefined) return;
    const k = key(s, d.from, d.to), id = `${tid}:${s.id}`;
    const jobs: Promise<void>[] = [];
    if (s.usualFor !== k && (status.get(id) !== 'loading') && (force || status.get(id) !== 'failed')) {
      mark(id, 'loading');
      jobs.push(usualWeather(s.place, d.from, d.to, now()).then(usual => { if (still(tid, s, k)) put(tid, s.id, { usual, usualFor: k }); mark(id); }, () => mark(id, still(tid, s, k) ? 'failed' : undefined)));
    }
    if (now() >= forecastOpens(d.from) && now() <= d.to && (force || !s.forecast || s.forecast.for !== k || Date.now() - s.forecast.at > 6 * HOURS) && status.get('f' + id) !== 'loading') {
      mark('f' + id, 'loading');
      jobs.push(realForecast(s.place, d.from, d.to, now()).then(days => { if (days.length && still(tid, s, k)) put(tid, s.id, { forecast: { at: Date.now(), days, for: k } }); mark('f' + id); }, () => mark('f' + id)));
    }
    await Promise.all(jobs);
  }));
}
/** False when the dates or the place moved while we were waiting, so an old answer is never used. */
function still(tid: string, s: Stop, k: string) {
  const t = get().trips.find(x => x.id === tid), cur = t?.stops.find(x => x.id === s.id), d = t && cur && stopDates(t, cur);
  return !!(cur && d && key(cur, d.from, d.to) === k);
}
export const wxStatus = (tid: string, sid: string) => status.get(`${tid}:${sid}`);
export function useWeather(t: Trip | undefined) {
  const [, bump] = useState(0);
  useEffect(() => { const f = () => bump(n => n + 1); subs.add(f); return () => { subs.delete(f); }; }, []);
  const plan = t ? JSON.stringify([t.id, t.start, t.end, t.overnight, t.stops.map(s => [s.id, s.place.lat, s.place.lon, s.nights])]) : '';
  useEffect(() => { if (t) void refresh(t.id); }, [plan]);
}
