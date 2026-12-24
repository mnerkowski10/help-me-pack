import type { DayWx, Place, Stop, Units, Usual } from './types';
import { addDays, between } from './dates';

// Open-Meteo: free for non-commercial use, data under CC BY 4.0, places from GeoNames. A paid app needs their Professional plan.
const GEO = 'https://geocoding-api.open-meteo.com/v1/search';
const PAST = 'https://archive-api.open-meteo.com/v1/archive';
const NEXT = 'https://api.open-meteo.com/v1/forecast';
export const YEARS = 10;

async function get(url: string, ms = 12000): Promise<any> {
  const stop = new AbortController(), t = setTimeout(() => stop.abort(), ms);
  try {
    let r = await fetch(url, { signal: stop.signal });
    if (r.status === 429 || r.status >= 500) { await new Promise(w => setTimeout(w, 1200)); r = await fetch(url, { signal: stop.signal }); } // busy: one more try
    const j = await r.json();
    if (!r.ok || j.error) throw new Error(j.reason || 'HTTP ' + r.status);
    return j;
  } finally { clearTimeout(t); }
}
const q = (o: Record<string, string | number>) => Object.entries(o).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&');

/** Small places that far more people visit than live in. */
const FAMOUS = new Set(['Vail|Colorado', 'Aspen|Colorado', 'Breckenridge|Colorado', 'Telluride|Colorado', 'Estes Park|Colorado', 'Steamboat Springs|Colorado', 'Park City|Utah', 'Moab|Utah', 'Jackson|Wyoming', 'Big Sky|Montana', 'Whitefish|Montana', 'Sedona|Arizona', 'Key West|Florida', 'Destin|Florida', 'Bar Harbor|Maine', 'Provincetown|Massachusetts', 'Stowe|Vermont', 'Killington|Vermont', 'Lake Placid|New York', 'Mammoth Lakes|California', 'Carmel|California', 'Napa|California', 'Taos|New Mexico', 'Banff|Alberta', 'Whistler|British Columbia', 'Tulum|Quintana Roo', 'Zermatt|Valais', 'Interlaken|Bern', 'Positano|Campania', 'Zakopane|Lesser Poland']);
export function kmApart(a: { lat?: number; lon?: number }, b: { lat?: number; lon?: number }): number {
  if (a.lat === undefined || a.lon === undefined || b.lat === undefined || b.lon === undefined) return Infinity;
  const r = Math.PI / 180, h = Math.sin((b.lat - a.lat) * r / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin((b.lon - a.lon) * r / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}
/** Big, famous and nearby places first, so "Vail" from Denver is the ski town and "Paris" from anywhere is Paris. */
export function rankPlaces(list: (Place & { capital?: boolean })[], typed: string, home?: Place): Place[] {
  const plain = (x: string) => x.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(), t = plain(typed.trim());
  const score = (p: Place & { capital?: boolean }) => Math.log10((p.pop || 0) + 100) + (p.capital ? 1 : 0) + (FAMOUS.has(`${p.name}|${p.admin}`) ? 1.5 : 0) + (home?.cc && home.cc === p.cc ? 0.4 : 0) + (home ? 2 * Math.exp(-kmApart(home, p) / 500) : 0) + (plain(p.name) === t ? 1 : 0);
  return list.map(p => ({ p, s: score(p) })).sort((a, b) => b.s - a.s).map(({ p: { capital, ...p } }) => p);
}
export async function findPlaces(name: string, home?: Place): Promise<Place[]> {
  const j = await get(`${GEO}?${q({ name, count: 20, language: 'en', format: 'json' })}`);
  const out: (Place & { capital?: boolean })[] = [];
  for (const r of j.results || []) {
    const p = { name: r.name, country: r.country, cc: r.country_code, admin: r.admin1, lat: r.latitude, lon: r.longitude, tz: r.timezone, elev: r.elevation, pop: r.population, capital: r.feature_code === 'PPLC' };
    if (!out.some(o => o.name === p.name && o.admin === p.admin && o.cc === p.cc)) out.push(p);
  }
  return rankPlaces(out, name, home).slice(0, 8);
}
const mean = (a: number[]) => a.reduce((s, x) => s + x, 0) / a.length;

/** What the weather usually does on these dates: the same days in each of the last ten years. */
export async function usualWeather(place: Place, from: string, to: string, now: string): Promise<Usual> {
  if (place.lat === undefined || place.lon === undefined) throw new Error('No position');
  const a = addDays(from, -2), b = addDays(to, 2), span = between(a, b);
  // The archive runs a few days behind, so start from the newest year that is fully in it.
  let shift = 0;
  while (addDays(shiftYear(a, shift), span) > addDays(now, -8)) shift--;
  const jobs = Array.from({ length: YEARS }, (_, i) => {
    const s = shiftYear(a, shift - i);
    return get(`${PAST}?${q({ latitude: place.lat!, longitude: place.lon!, start_date: s, end_date: addDays(s, span), daily: 'temperature_2m_max,temperature_2m_min,precipitation_sum,snowfall_sum,wind_speed_10m_max', timezone: 'auto' })}`);
  });
  const got = (await Promise.allSettled(jobs)).flatMap(r => r.status === 'fulfilled' ? [r.value.daily] : []);
  if (got.length < 3) throw new Error('Not enough years');
  return summarize(got);
}
export function summarize(years: any[]): Usual {
  const col = (k: string) => years.flatMap(y => (y[k] || []).filter((x: unknown) => typeof x === 'number')) as number[];
  const hi = col('temperature_2m_max'), lo = col('temperature_2m_min'), rain = col('precipitation_sum'), snow = col('snowfall_sum'), wind = col('wind_speed_10m_max');
  if (!hi.length || !lo.length) throw new Error('No temperatures');
  return { hi: mean(hi), lo: mean(lo), rain: rain.length ? rain.filter(x => x >= 1).length / rain.length : 0, snow: snow.length ? snow.filter(x => x >= 1).length / snow.length : 0, wind: wind.length ? mean(wind) : 0, years: years.length, from: 'history' };
}
const shiftYear = (d: string, n: number) => {
  const y = +d.slice(0, 4) + n;
  return `${y}-${d.slice(5) === '02-29' && !(y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0)) ? '02-28' : d.slice(5)}`;
};

/** Forecasts are worth acting on about a week out, so that is when the real one takes over. */
export const FORECAST_LEAD = 7;
export const forecastOpens = (stopStart: string) => addDays(stopStart, -FORECAST_LEAD);
export async function realForecast(place: Place, from: string, to: string, now: string): Promise<DayWx[]> {
  const last = addDays(now, 15), a = from < now ? now : from, b = to > last ? last : to;
  if (a > b) return [];
  const j = await get(`${NEXT}?${q({ latitude: place.lat!, longitude: place.lon!, start_date: a, end_date: b, daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,wind_speed_10m_max', timezone: 'auto' })}`);
  const d = j.daily;
  return (d.time as string[]).map((date, i) => ({ date, hi: d.temperature_2m_max[i], lo: d.temperature_2m_min[i], rain: (d.precipitation_probability_max[i] ?? 0) / 100, code: d.weather_code[i] ?? 0, wind: d.wind_speed_10m_max[i] ?? 0 }))
    .filter(x => typeof x.hi === 'number' && typeof x.lo === 'number');
}

/** Picture for one day. */
export function dayArt(d: Pick<DayWx, 'code' | 'wind' | 'hi'> & { rain?: number }): string {
  if (d.code >= 51 && d.code <= 57 && d.rain !== undefined && d.rain < 0.3) return 'cloud'; // a little drizzle that probably won't come
  if ((d.code >= 71 && d.code <= 77) || d.code === 85 || d.code === 86) return 'snowing';
  if (d.code >= 51) return d.hi <= 2 ? 'sleet' : 'rain'; // near freezing it's a mix
  if (d.wind >= 35) return 'wind';
  return d.code <= 1 ? 'sun' : d.code === 2 ? 'partsun' : 'cloud';
}
export const ART_WORDS: Record<string, string> = { snowing: 'Snow', sleet: 'Snow or rain', rain: 'Rain', wind: 'Windy', sun: 'Sunny', partsun: 'Partly sunny', cloud: 'Cloudy' };
export function usualArt(u: Usual): string {
  if (u.snow >= 0.25) return 'snowing';
  const cold = u.hi <= 3;
  if (u.rain >= 0.4) return cold ? 'sleet' : 'rain';
  if (cold) return u.rain >= 0.15 ? 'cloud' : 'sun';
  return u.rain >= 0.22 ? 'partsun' : 'sun';
}
export type Wx = { hi: number; lo: number; rain: number; snow: number; wind: number; real: boolean; art?: string };
/** One picture for a few forecast days: the wet one if half of them are wet, otherwise the most common. */
export function daysArt(days: DayWx[]): string {
  const all = days.map(dayArt), wet = all.filter(a => ['rain', 'sleet', 'snowing'].includes(a)), from = wet.length * 2 >= all.length ? wet : all.filter(a => !wet.includes(a));
  return [...from].sort((a, b) => from.filter(x => x === b).length - from.filter(x => x === a).length)[0];
}
export const wxArt = (w: Wx) => w.art || usualArt({ ...w, years: 0, from: 'history' });
/** The weather the lists use: the real forecast once it covers at least half the stop, otherwise the usual. */
export function stopWx(s: Stop, dates?: string[]): Wx | undefined {
  const f = s.forecast?.days.filter(d => !dates || dates.includes(d.date)) || [];
  const need = dates ? Math.ceil(dates.length / 2) : 1;
  if (f.length && f.length >= need) return {
    hi: mean(f.map(d => d.hi)), lo: mean(f.map(d => d.lo)), rain: mean(f.map(d => d.rain)),
    snow: f.filter(d => dayArt(d) === 'snowing').length / f.length, wind: Math.max(...f.map(d => d.wind)), real: true, art: daysArt(f)
  };
  return s.usual ? { ...s.usual, real: false } : undefined;
}
export const toF = (c: number) => c * 9 / 5 + 32;
export const deg = (c: number, u: Units) => Math.round(u === 'F' ? toF(c) : c) + '°';
export function rainWords(share: number): string {
  const n = Math.round(share * 10);
  if (n <= 0) return 'Rare';
  if (share >= 0.85) return 'Most days';
  if (share >= 0.6) return '2 days in 3';
  if (share >= 0.42) return '1 day in 2';
  const k = Math.min(10, Math.round(1 / share));
  return `1 day in ${k}`;
}
/** Used when the weather can't be loaded or the place isn't on the map. */
export const BY_HAND: { id: string; name: string; art: string; hi: number; lo: number }[] = [
  { id: 'hot', name: 'Hot', art: 'sun', hi: 31, lo: 21 }, { id: 'warm', name: 'Warm', art: 'partsun', hi: 23, lo: 14 },
  { id: 'cool', name: 'Cool', art: 'cloud', hi: 14, lo: 6 }, { id: 'cold', name: 'Cold', art: 'snowing', hi: 2, lo: -5 }
];
export const byHand = (id: string, rainy: boolean): Usual => { const x = BY_HAND.find(b => b.id === id)!; return { hi: x.hi, lo: x.lo, rain: rainy ? 0.5 : 0.1, snow: id === 'cold' ? 0.3 : 0, wind: 0, years: 0, from: 'you' }; };
