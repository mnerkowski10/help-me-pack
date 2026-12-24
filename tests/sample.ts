import type { Person, State, Stop, Trip, Usual } from '../src/model/types';
import { guessSizes } from '../src/model/catalog';
// The made-up family from the design.
export const F = (f: number) => (f - 32) * 5 / 9;
export const wx = (hi: number, lo: number, rain = 0.2, snow = 0): Usual => ({ hi: F(hi), lo: F(lo), rain, snow, wind: 15, years: 10, from: 'history' });
export const person = (o: Partial<Person> & { id: string; name: string; age: number; cut: 'w' | 'm' }): Person => ({ ageOn: '2027-04-01', color: 'yellow', guessed: false, style: 'normal', bag: { type: 'carryon', liters: 38 }, ...guessSizes(o.age, o.cut), ...o });
export const nora = person({ id: 'n', name: 'Nora', age: 38, cut: 'w', style: 'light' }), theo = person({ id: 't', name: 'Theo', age: 40, cut: 'm', color: 'blue', shoe: '11' }),
  june = person({ id: 'j', name: 'June', age: 9, cut: 'w', color: 'coral' }), otis = person({ id: 'o', name: 'Otis', age: 4, cut: 'm', color: 'green' });
export const stop = (id: string, name: string, nights: number, activities: Stop['activities'], usual?: Usual, cc = 'PT', country = 'Portugal'): Stop => ({ id, place: { name, cc, country, lat: 1, lon: 1 }, nights, activities, usual });
export const trip = (o: Partial<Trip> = {}): Trip => ({
  id: 'trip', status: 'draft', people: ['n', 't', 'j', 'o'],
  bags: [{ id: 'bn', type: 'carryon', liters: 38, people: ['n'] }, { id: 'bt', type: 'carryon', liters: 38, people: ['t'] }, { id: 'bk', type: 'medium', liters: 65, people: ['j', 'o'] }],
  start: '2027-04-10', end: '2027-04-19', leaveTime: '18:40', backTime: '16:15', mode: 'plane', overnight: true,
  stops: [stop('s1', 'Faro', 3, ['beach', 'boat'], wx(68, 51)), stop('s2', 'Lisbon', 3, ['city', 'museum'], wx(67, 53, 0.33)), stop('s3', 'Porto', 2, ['city', 'dinner'], wx(64, 47, 0.35))],
  styles: {}, laundry: true, shopping: 0, reminder: '3h', items: [], fixes: [], reviewed: [], made: 1, ...o
});
export const state = (t: Trip[] = [trip()], o: Partial<State> = {}): State => ({ v: 1, people: [nora, theo, june, otis], trips: t, home: { name: 'Boston', cc: 'US', country: 'United States' }, units: 'F', ...o });
