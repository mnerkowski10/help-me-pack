// @vitest-environment jsdom
import { beforeEach, expect, it } from 'vitest';
import { find, has, mock, open, phoneBack, reopen, settle, shot, tap, taps, text, title, type } from './drive';
import { get, set } from '../src/store';
const trip = (i = 0) => get().trips.filter(t => t.status !== 'draft')[i], who = (n: string) => get().people.find(p => p.name === n)!.id;
const row = (t: any, n: string, kind: string) => t.items.find((i: any) => i.pid === who(n) && i.kind === kind && !i.removed && i.qty > 0);

it('a family’s first trip, and a second one that learned from it', async () => {
  mock({ Lisbon: [67, 53, 0.3], Porto: [64, 47, 0.35], Faro: [70, 55, 0.1] });
  await open(''); expect(title()).toBe('What should we bring?'); shot('welcome');
  await tap('Help me pack'); expect(title()).toBe('Let’s start with you'); shot('first-person');
  await type('Name', 'Nora'); await type('Age', '38'); await tap('Women’s', 'Add Nora'); expect(title()).toBe('Who’s packing?');
  for (const [n, a, c] of [['Theo', '40', 'Men’s'], ['June', '9', 'Girls’'], ['Otis', '4', 'Boys’']]) { await tap('Add someone'); await type('Name', n); await type('Age', a); await tap(c, 'Add ' + n); }
  expect(get().people.length).toBe(4); shot('who');
  await tap(/^Change Nora’s bag/); expect(title()).toMatch(/Which bag/); shot('bag'); await tap('Use this bag');
  await tap('Next'); expect(title()).toBe('When are you going?');
  await tap('Next month', 'Next month', 'Next month'); await tap(/April 10/); shot('when-half'); await tap(/April 19/); shot('when'); expect(text()).toContain('10 days'); await tap('Next');
  expect(title()).toBe('Where are you going?');
  await tap(/Add your town/); await type('Your town', 'Bost'); await new Promise(r => setTimeout(r, 320)); await settle(); shot('home-town'); await tap(/Boston/);
  for (const [n, acts, less] of [['Faro', ['Beach', 'Boat'], 6], ['Lisbon', ['City', 'Museum'], 3], ['Porto', ['City', 'dinner'], 0]] as [string, string[], number][]) {
    await tap(/Add (your first|a) stop/); await type('Town or city', n); await new Promise(r => setTimeout(r, 320)); await settle(); if (n === 'Faro') shot('place'); await tap(new RegExp('^ \\| ' + n)); await settle();
    expect(title()).toBe(n); for (const a of acts) await tap(new RegExp(a)); void less; shot('stop-' + n); await tap('Save ' + n);
  }
  shot('route'); const st = () => get().trips[0].stops; expect(st().length).toBe(3); expect(st().every(s => s.usual)).toBe(true); expect(st().reduce((a, s) => a + s.nights, 0)).toBe(9); expect(st().map(s => s.nights)).toEqual([3, 3, 3]);
  await tap('Next'); expect(title()).toBe('How should we pack?'); if (has('Laundry on the trip')) await tap('Laundry on the trip'); shot('style');
  await tap('Make our lists'); expect(title()).toBe('What does Nora always bring?'); await tap(/Makeup/); shot('always'); await tap('Next, Theo'); await tap(/pillow/i); await phoneBack(); expect(title()).toBe('What does Nora always bring?'); await tap('Next, Theo', 'Next, June', 'Next, Otis'); shot('always-kid'); await tap('Make our lists');
  expect(location.hash).toMatch(/lists$/); shot('lists'); expect(row(trip(), 'Nora', 'makeup')).toBeTruthy(); expect(row(trip(), 'Theo', 'pillow')).toBeTruthy(); expect(has(/From your past trips/)).toBe(false);
  // Theo changes his list by hand: no pajamas, one more T-shirt.
  await tap(/^Open Theo’s list/); shot('list-theo');
  const tees = row(trip(), 'Theo', 'tee').qty, open1 = async (k: RegExp) => { if (!has(k)) for (const s of taps().filter(x => x.className.includes('sec'))) { if (!has(k)) { s.click(); await settle(); } } };
  await open1(/Pajamas/i); await tap(/\d? ?(sets? of )?pajamas/i); shot('item-pj'); await tap(/Take it off|Remove|One less|Leave it/i); shot('item-gone');
  await tap(/Done|Back to/); await open1(/T-shirt/); await tap(/\d+ T-shirts?/); shot('item-tee'); await tap(/One more/); expect(row(trip(), 'Theo', 'tee').qty).toBe(tees + 1); expect(row(trip(), 'Theo', 'pj')).toBeFalsy();
  await tap(/^Done| \| Done/); shot('list-theo-edited'); expect(has(/Left at home/)).toBe(true); await tap(/Left at home/); shot('left-home');
  await tap(/Lists/); await tap(/^ \| Bags/); shot('bags'); await tap(/^ \| Trip/); shot('trip');
  // Pack everything.
  const id = trip().id; location.hash = `#/trip/${id}/leave`; await settle(); await new Promise(r => setTimeout(r, 20)); shot('leave');
  set(s => ({ ...s, trips: s.trips.map(t => ({ ...t, items: t.items.map(i => ({ ...i, packed: true })) })) })); await settle(); location.hash = `#/trip/${id}/packed`; await new Promise(r => setTimeout(r, 20)); await settle(); shot('packed'); expect(text()).toMatch(/Let’s go/);
  await reopen(); expect(trip().items.length).toBeGreaterThan(60);
  // Home again: the short check.
  await open('#/trips', '2027-04-20'); shot('home-again'); await tap(/Welcome home from Portugal/); expect(title()).toBe('Welcome home'); shot('closed'); while (has(/Just closed|Just/)) { break; }
  await tap('Next'); expect(title()).toBe('What didn’t Nora wear?'); shot('review-nora'); await tap('Next, Theo');
  const jeans = row(trip(), 'Theo', 'jeans'); await tap(/^Jeans/); await tap(/^T-shirts/, /^T-shirts/); shot('review-theo'); await tap('Umbrella'); await tap('Something else'); await type('missing', 'Fishing rod'); await tap('Add Fishing rod'); shot('review-missed');
  await tap('Next, June', 'Next, Otis', 'Save'); expect(title()).toBe('Nora’s usuals'); shot('usuals'); void jeans;
  await tap('Change person'); await tap(/Theo/); shot('usuals-theo'); await tap(/T-shirts/); shot('usual-tee'); expect(text() + document.querySelector('.sheet')!.textContent).toMatch(/wore/); await tap('Done');
  // Second trip, same places a year later.
  await tap(/^ \| Trips/); shot('trips-after'); await tap('Help me pack'); await tap('Next'); await tap('Next month'); while (!has(/April 8/)) await tap('Next month'); while (!/2028/.test(text())) await tap('Next month'); while (!has(/April 8/)) await tap('Next month'); await tap(/April 8/, /April 17/, 'Next');
  await tap(/Add your first stop/); await type('Town or city', 'Lisbon'); await new Promise(r => setTimeout(r, 320)); await settle(); await tap(/Lisbon/); await tap(/Beach/, /City/, 'Save Lisbon', 'Next', 'Laundry on the trip', 'Make our lists');
  expect(location.hash).toMatch(/lists$/); shot('lists-2'); await tap(/From your past trips/); shot('learned'); const t2 = trip(1);
  expect(text()).toContain('Theo'); expect(row(t2, 'Theo', 'pj')).toBeFalsy(); expect(row(t2, 'Theo', 'umbrella')).toBeTruthy(); expect(t2.items.some(i => i.name === 'Fishing rod' && i.pid === who('Theo'))).toBe(true); expect(row(t2, 'Nora', 'makeup')).toBeTruthy(); expect(row(t2, 'June', 'pj')).toBeTruthy();
  await tap(/No pajamas/i); shot('correct'); await tap('Always', 'Done'); await tap(/^ \| Trips/);
  shot('trips-2'); await tap(/^Open Portugal|^Open Lisbon/); if (has(/change/)) await tap(/change/); shot('changes');
});
