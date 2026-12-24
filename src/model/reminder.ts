// Reminders. A web app that is closed can't wake itself up, on iPhone or Android, so the phone's own calendar does it.
import type { ReminderAt, Trip } from './types';
import { addDays, clock, withDay } from './dates';
import { checkable, tripName } from './trip';

export type Moment = { date: string; time: string };
export function reminderAt(t: Pick<Trip, 'start' | 'leaveTime' | 'reminder'>, at: ReminderAt = t.reminder): Moment | undefined {
  if (!t.start || at === 'none') return undefined;
  if (at === 'evening') return { date: addDays(t.start, -1), time: '20:00' };
  if (at === 'morning') { return t.leaveTime > '08:30' ? { date: t.start, time: '08:00' } : minus(t.start, t.leaveTime, 60); }
  return minus(t.start, t.leaveTime, 180);
}
function minus(date: string, time: string, min: number): Moment {
  let n = +time.slice(0, 2) * 60 + +time.slice(3, 5) - min, d = date;
  while (n < 0) { n += 1440; d = addDays(d, -1); }
  return { date: d, time: `${String(Math.floor(n / 60)).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}` };
}
export const momentWords = (m?: Moment) => m ? `${withDay(m.date)} at ${clock(m.time)}` : 'No reminder';
export const momentKey = (m?: Moment) => m ? m.date + 'T' + m.time : '';
export const NAMES: [ReminderAt, string][] = [['evening', 'The evening before'], ['morning', 'The morning you leave'], ['3h', '3 hours before'], ['none', 'No reminder']];
export const reminderName = (r: ReminderAt) => NAMES.find(x => x[0] === r)![1];

const esc = (s: string) => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
const fold = (l: string) => { const out: string[] = []; let s = l; while (new TextEncoder().encode(s).length > 73) { let n = 70; while (new TextEncoder().encode(s.slice(0, n)).length > 73) n--; out.push(s.slice(0, n)); s = ' ' + s.slice(n); } return [...out, s].join('\r\n'); };
const stamp = (m: Moment) => m.date.replace(/-/g, '') + 'T' + m.time.replace(':', '') + '00';
const words = (t: Trip) => ({ title: `Check your bags for ${tripName(t)}`, text: `You leave at ${clock(t.leaveTime)}. Open Help Me Pack and check the important things.` });

/** Floating local time, so it rings at the right hour wherever the phone is. Medicine and other names never go in. */
export function icsFile(t: Trip, m: Moment, link: string, now = new Date()): string {
  const w = words(t);
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Help Me Pack//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'BEGIN:VEVENT',
    `UID:${t.id}-leave@help-me-pack`, `DTSTAMP:${now.toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`, `DTSTART:${stamp(m)}`, 'DURATION:PT15M',
    `SUMMARY:${esc(w.title)}`, `DESCRIPTION:${esc(w.text + '\n' + link)}`, `URL:${link}`,
    'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(w.title)}`, 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].map(fold).join('\r\n') + '\r\n';
}
export function googleLink(t: Trip, m: Moment, link: string, tz: string): string {
  const w = words(t), end = minus(m.date, m.time, -15);
  return 'https://calendar.google.com/calendar/render?action=TEMPLATE&' + [['text', w.title], ['details', w.text + '\n' + link], ['dates', stamp(m) + '/' + stamp(end)], ['ctz', tz]].map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&');
}
export const importantLeft = (t: Trip) => checkable(t).filter(i => i.important && !i.packed);
export const lastLeft = (t: Trip) => checkable(t).filter(i => i.last && !i.important && !i.packed);
