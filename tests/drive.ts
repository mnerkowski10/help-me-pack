// Uses the real app the way a person does: finds things by what they say and taps them. Weather comes from a made-up sky.
import { h, render } from 'preact';
import { mkdirSync, writeFileSync } from 'node:fs';
export type Sky = Record<string, [number, number, number]>; // town: high °F, low °F, share of rainy days
const TOWNS: [string, string, string, number, number][] = [['Lisbon', 'Portugal', 'PT', 38.7, -9.1], ['Porto', 'Portugal', 'PT', 41.1, -8.6], ['Faro', 'Portugal', 'PT', 37, -7.9], ['Boston', 'United States', 'US', 42.4, -71.1], ['Vail', 'United States', 'US', 39.6, -106.4], ['Warsaw', 'Poland', 'PL', 52.2, 21]];
export function mock(sky: Sky, o: { offline?: boolean } = {}) {
  const calls: string[] = [];
  globalThis.fetch = (async (u: string) => {
    calls.push(String(u)); if (o.offline) throw new TypeError('offline');
    const q = new URL(u).searchParams, C = (f: number) => (f - 32) * 5 / 9;
    if (u.includes('geocoding')) return { ok: true, json: async () => ({ results: TOWNS.filter(t => t[0].toLowerCase().startsWith(q.get('name')!.toLowerCase())).map((t, id) => ({ id, name: t[0], country: t[1], country_code: t[2], latitude: t[3], longitude: t[4], feature_code: 'PPLC', population: 1e6 })) }) };
    const town = TOWNS.find(t => Math.abs(t[3] - +q.get('latitude')!) < 0.2)![0], [hi, lo, rain] = sky[town + (u.includes('archive') ? '' : '*')] || sky[town] || [68, 54, 0.2], a = q.get('start_date')!, n = Math.round((Date.parse(q.get('end_date')!) - Date.parse(a)) / 864e5) + 1, day = (i: number) => new Date(Date.parse(a) + i * 864e5).toISOString().slice(0, 10), all = <T,>(f: (i: number) => T) => Array.from({ length: n }, (_, i) => f(i));
    const wet = (i: number) => (i % 10) / 10 < rain;
    return { ok: true, json: async () => ({ daily: { time: all(day), temperature_2m_max: all(() => C(hi)), temperature_2m_min: all(() => C(lo)), precipitation_sum: all(i => wet(i) ? 5 : 0), snowfall_sum: all(i => wet(i) && hi < 38 ? 4 : 0), wind_speed_10m_max: all(() => 12), weather_code: all(i => wet(i) ? 61 : 1), precipitation_probability_max: all(i => wet(i) ? 80 : 5) } }) };
  }) as any;
  return calls;
}
export const wait = (ms = 0) => new Promise(r => setTimeout(r, ms));
export async function open(hash = '', today = '2027-01-15') {
  document.body.innerHTML = '<div id="app"></div>'; (globalThis as any).__today = today; window.scrollTo = () => {}; location.hash = hash;
  const { App } = await import('../src/app'); render(h(App, {}), document.getElementById('app')!); await settle();
}
export async function reopen() { render(null, document.getElementById('app')!); render(h((await import('../src/app')).App, {}), document.getElementById('app')!); await settle(); }
export async function settle() { for (let i = 0; i < 4; i++) await wait(5); }
const words = (e: Element) => (e.getAttribute('aria-label') || '') + ' | ' + (e.textContent || '').replace(/\s+/g, ' ').trim();
export const text = () => (document.querySelector('.app')!.textContent || '').replace(/\s+/g, ' ');
export const title = () => document.querySelector('.sheet h2')?.textContent || document.querySelector('h1')?.textContent || '';
const area = () => document.querySelector('.sheet') || document.querySelector('.app')!;
export const taps = () => [...area().querySelectorAll<HTMLElement>('button,a[href],label')];
export function find(want: string | RegExp): HTMLElement {
  const hit = taps().filter(e => { const w = words(e); return typeof want === 'string' ? w.split(' | ').some(x => x.trim() === want) : want.test(w); });
  if (!hit.length) throw new Error(`Nothing to tap that says ${want} on "${title()}". There is: ${taps().map(words).join(' // ')}`);
  return hit[0];
}
export const has = (want: string | RegExp) => { try { find(want); return true; } catch { return false; } };
export async function tap(...all: (string | RegExp)[]) {
  for (const w of all) { const e = find(w); if ((e as HTMLButtonElement).disabled) throw new Error(`${w} can't be tapped on "${title()}"`); e.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })); await settle(); }
}
export async function type(label: string | RegExp, v: string) {
  const i = [...area().querySelectorAll('input')].find(x => { const l = x.getAttribute('aria-label') || x.closest('label')?.textContent || ''; return typeof label === 'string' ? l.includes(label) : label.test(l); }); if (!i) throw new Error(`No box called ${label} on "${title()}"`);
  i.value = v; i.dispatchEvent(new Event('input', { bubbles: true })); i.dispatchEvent(new Event('change', { bubbles: true })); await settle();
}
export async function phoneBack() { history.back(); await wait(20); await settle(); }
let count = 0;
/** Saves the page as it stands, to look at. Only when SHOTS names a folder. */
export function shot(name: string) {
  const dir = process.env.SHOTS; if (!dir) return;
  mkdirSync(dir, { recursive: true }); document.querySelectorAll('input').forEach(i => i.setAttribute('value', i.value));
  writeFileSync(`${dir}/${String(++count).padStart(2, '0')}-${name}.html`, document.body.innerHTML);
}
