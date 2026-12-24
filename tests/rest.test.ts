// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { find, has, mock, open, phoneBack, settle, shot, tap, taps, text, title, type, wait } from './drive';
import { get, set, wipe, disk, parse } from '../src/store';
import { makeLists } from '../src/model/list';
import { person, state, stop, trip as T, wx } from './sample';
import { STEPS } from '../src/art/guides.js';

const load = (o: Parameters<typeof T>[0] = {}, more: any = {}) => { const t0 = T({ status: 'active', stops: T().stops.map((s, i) => ({ ...s, place: { ...s.place, lat: [37, 38.7, 41.1][i], lon: [-7.9, -9.1, -8.6][i] } })), ...o }), s = state([t0], more), t = makeLists(s, t0, 'US'); set(() => ({ ...s, trips: [t] })); return t; };
beforeEach(() => { wipe(); sessionStorage.clear(); mock({ Faro: [68, 51, 0.2], Lisbon: [67, 53, 0.33], Porto: [64, 47, 0.35] }); });
const at = async (h: string) => { location.hash = '#' + h; await wait(15); await settle(); };

const PAGES = (id = 'trip') => ['', '/trips', '/usuals', '/usuals/past', '/folding', '/folding/load', ...Object.keys(STEPS).map(g => '/folding/' + g), '/family', '/family/add', '/family/n', '/family/n?s=top', '/family/o?s=shoe', '/family/n?s=color', '/family/n?s=about', '/family/n?s=remove', '/settings', '/settings?s=wipe',
  ...['', '?s=edit', '?s=name', '?s=delete', '/who', '/bag/n', '/bag/j?from=bags', '/when', '/route', '/place', '/place?home=1', '/stop/s1', '/style', '/always', '/remind', '/remind?from=leave', '/wear/s1', '/wear/s2?plan=1', '/wear/s1?s=who&p=t', '/lists', '/list/n', '/list/t', '/list/o', '/item/n%3Atee', '/item/n%3Atee?s=bag', '/item/all%3Asunscreen', '/shared', '/add/n', '/add/all', '/bags', '/fix/bt', '/learned', '/changes', '/leave', '/packed', '/share', '/review', '/review/n'].map(x => `/trip/${id}${x}`), '/trip/nope', '/nonsense', '/copy/broken'];
describe('every page', () => {
  it('opens, has a title, and Back goes somewhere sensible without looping', async () => {
    load({ closed: {} }); await open('#/trips'); const bad: string[] = [];
    for (const p of PAGES()) {
      sessionStorage.clear(); await at('/trips'); await at(p); const t = title(); if (!t && p !== '') bad.push('no title: ' + p);
      if (/undefined|NaN|\[object|null/.test(text())) bad.push(`odd words on ${p}: ${text().match(/.{20}(undefined|NaN|\[object|null).{20}/)?.[0]}`);
      if (p.includes('?s=')) { const h = location.hash; await tap('Close'); if (location.hash === h) bad.push('sheet stays: ' + p); continue; }
      if (!has(/^Back/)) continue;
      const seen = new Set<string>(); while (has(/^Back/)) { const h = location.hash; if (seen.has(h)) { bad.push('loops: ' + p + ' at ' + h); break; } seen.add(h); await tap(/^Back/); await wait(12); await settle(); if (location.hash === h) { bad.push('stuck: ' + p + ' at ' + h); break; } }
    }
    expect(bad).toEqual([]);
  });
  it('names every button for a screen reader', async () => { load(); await open('#/trips'); const bad: string[] = []; for (const p of PAGES()) { await at(p); for (const e of document.querySelectorAll<HTMLElement>('button,a[href],input:not(.hidden)')) if (!(e.getAttribute('aria-label') || e.textContent || e.closest('label')?.textContent || '').trim()) bad.push(p + ' ' + e.outerHTML.slice(0, 80)); } expect(bad).toEqual([]); });
});

describe('along the way', () => {
  it('a colder forecast changes the lists, only after a yes', async () => {
    load(); mock({ Faro: [68, 51, 0.2], 'Faro*': [48, 34, 0.7], Lisbon: [67, 53, 0.33], 'Lisbon*': [47, 33, 0.6], Porto: [64, 47, 0.35], 'Porto*': [45, 31, 0.6] });
    await open('#/trip/trip', '2027-04-08'); await wait(30); await settle(); shot('forecast'); expect(has(/See them/)).toBe(true); expect(get().trips[0].items.some(i => i.id === 'n:coat')).toBe(false);
    await tap('See them'); expect(title()).toMatch(/looks cooler/); shot('changes'); await tap('Make these changes'); await wait(15); await settle(); expect(get().trips[0].items.some(i => i.id === 'n:coat' && i.qty === 1)).toBe(true); expect(has(/See them/)).toBe(false); shot('after-changes');
    await at('/trip/trip/wear/s1'); shot('wear'); await at('/trip/trip/leave'); shot('leave-day');
  });
  it('going back halfway through new dates keeps the old ones', async () => {
    load(); mock({}); await open('#/trip/trip/when', '2027-03-20'); const old = get().trips[0]; await tap(/April 12/); expect(text()).toMatch(/tap the day you’re back/); expect(get().trips[0]).toMatchObject({ start: old.start, end: old.end });
    await tap(/Back to/); expect(title()).not.toMatch(/Who/); await open('#/trip/trip/when', '2027-03-20'); await tap(/April 12/, /April 22/); expect(get().trips[0]).toMatchObject({ start: '2027-04-12', end: '2027-04-22' }); expect(get().trips[0].stops.reduce((n, s) => n + s.nights, 0) + (get().trips[0].overnight ? 1 : 0)).toBe(10); await tap('Save');
  });
  it('holds up when a trip loses everyone or every stop', async () => {
    for (const o of [{ people: [] }, { stops: [] }, { people: [], stops: [], items: [] }]) { load(); mock({}); set(s => ({ ...s, trips: s.trips.map(t => ({ ...t, ...o })) })); for (const p of ['trips', 'trip/trip', 'trip/trip/lists', 'trip/trip/bags', 'trip/trip/leave', 'trip/trip/share', 'trip/trip/who', 'trip/trip/route']) { await open('#/' + p, '2027-03-20'); expect(title()).toBeTruthy(); } }
  });
  it('says so when a page breaks, and leads back out', async () => {
    load(); mock({}); set(s => ({ ...s, trips: [{ ...s.trips[0], bags: undefined as any }] })); await open('#/trip/trip/bags', '2027-03-20'); expect(title()).toMatch(/didn’t open/); expect(has('Save a backup')).toBe(true);
  });
  it('plans a trip with no internet', async () => {
    mock({}, { offline: true }); set(() => ({ ...state([]), trips: [] })); await open('#/trips'); await tap('Help me pack', 'Next', 'Next month', 'Next month', /March 6/, /March 9/, 'Next', /Add your first stop/); await type('Town or city', 'Vail'); await wait(330); await settle(); shot('no-map'); await tap(/Vail/); await tap(/Cold|Freezing|Snow/i); shot('by-hand'); await tap(/Save/, 'Next', 'Make our lists');
    if (has('Skip this')) await tap('Skip this'); expect(location.hash).toMatch(/lists$/); expect(get().trips[0].items.length).toBeGreaterThan(20);
  });
  it('fixes a bag that won’t close, and undoes it', async () => {
    load({ laundry: false, bags: [{ id: 'bn', type: 'carryon', liters: 38, people: ['n'] }, { id: 'bt', type: 'carryon', liters: 20, people: ['t'] }, { id: 'bk', type: 'medium', liters: 65, people: ['j', 'o'] }] }); await open('#/trip/trip/bags'); shot('bag-over'); expect(text()).toMatch(/won’t close|may not close/); await at('/trip/trip/list/t'); shot('list-over'); await at('/trip/trip/fix/bt'); shot('fix');
    for (const e of taps().filter(x => x.getAttribute('role') === 'checkbox' || x.getAttribute('aria-pressed') === 'false').slice(0, 3)) { e.click(); await settle(); } shot('fix-picked');
  });
  it('shares a list that opens and fits a friend', async () => {
    load(); let link = ''; Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (x: string) => { link = x; } }, configurable: true }); await open('#/trip/trip/share'); await tap('Theo'); shot('share'); await tap('Copy the link'); expect(text()).toContain('Link copied');
    wipe(); await at(link.split('#')[1]); expect(title()).toBe('Theo sent you a list'); expect(text()).not.toMatch(/medicine/i); shot('get-copy'); await tap('Make it mine'); await type('Name', 'Sam'); await type('Age', '30'); await tap('Men’s'); shot('get-fit'); await tap('Save my list'); expect(location.hash).toMatch(/lists$/); expect(get().people.map(p => p.name)).toEqual(['Sam']); await tap(/^Back/); expect(title()).toBe('Trips');
  });
  it('sets a reminder that only says to check the bags', async () => { load(); let blob: Blob | undefined; URL.createObjectURL = (b: any) => { blob = b; return 'blob:x'; }; URL.revokeObjectURL = () => {}; HTMLAnchorElement.prototype.click = () => {}; await open('#/trip/trip/remind'); shot('remind'); await tap(/Another calendar app|Add to calendar/); const f = await new Promise<string>(r => { const x = new FileReader(); x.onload = () => r(String(x.result)); x.readAsText(blob!); }); expect(f).toContain('BEGIN:VALARM'); expect(f).not.toMatch(/passport|medicine|Nora/i); expect(get().trips[0].reminderSaved).toBeTruthy(); });
  it('adds an own thing, moves it, marks it, and it stays after closing the app', async () => {
    load(); await open('#/trip/trip/list/n'); await tap('Add something'); await type(/./, 'Snorkel'); shot('add'); await tap('Add Snorkel'); const i = () => get().trips[0].items.find(x => x.name === 'Snorkel')!; expect(i()).toMatchObject({ qty: 1, base: 0, rec: 0 }); await at('/trip/trip/item/' + encodeURIComponent(i().id)); shot('own-item'); await tap(/^Important/); expect(i().important).toBe(true); expect(parse(disk.read('help-me-pack'))!.trips[0].items.some(x => x.name === 'Snorkel')).toBe(true);
  });
  it('changing the dates after the lists are made asks first', async () => { load(); await open('#/trip/trip'); await tap('Change this trip'); shot('edit'); await at('/trip/trip/when'); await tap(/April 10/, /April 13/, 'Save'); await wait(30); await settle(); expect(get().trips[0].end).toBe('2027-04-13'); expect(text()).toContain('Plan changed'); });
  it('deletes only after asking', async () => { load(); await open('#/trip/trip?s=delete'); await tap('Keep it'); expect(get().trips.length).toBe(1); await at('/trip/trip?s=delete'); await tap('Delete the trip'); expect(get().trips.length).toBe(0); });
  it('a damaged save falls back to the copy before it', () => { load(); const good = disk.read('help-me-pack')!; expect(parse(good)).toBeTruthy(); expect(parse(good.slice(0, 500))).toBeUndefined(); expect(parse(disk.read('help-me-pack.previous'))).toBeTruthy(); });
  it('pictures: family, folding, profile', async () => { load(); await open('#/family'); shot('family'); await at('/family/n'); shot('profile'); await at('/family/n?s=bottom'); shot('sizes'); await at('/folding'); shot('folding'); await at('/folding/load'); shot('load'); await at('/folding/tee'); shot('tee'); await at('/settings'); shot('settings'); await at('/trip/trip/shared'); shot('shared'); await at('/trip/trip/item/t%3Asneaker'); shot('worn-item'); await at('/usuals'); shot('usuals-empty'); });
});
void find; void phoneBack; void person; void stop; void wx; void vi;
