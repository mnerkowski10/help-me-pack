import { useState } from 'preact/hooks';
import { setTrip } from '../store';
import { back } from '../router';
import { BackTo, Bell, Card, Check, H1, Icon, Lead, Main, Plain, Screen, WHITE } from '../ui/kit';
import { NAMES, googleLink, icsFile, momentKey, momentWords, reminderAt } from '../model/reminder';
import type { ReminderAt, Trip } from '../model/types';

export const appLink = (path: string) => location.origin + location.pathname + '#' + path;
export const isApple = () => /iPhone|iPad|Macintosh/.test(navigator.userAgent);
export function ReminderScreen({ t, up, label }: { t: Trip; up: string; label: string }) {
  const [msg, setMsg] = useState(''), m = reminderAt(t), key = momentKey(m), saved = t.reminderSaved, link = appLink(`/trip/${t.id}/leave`);
  const mark = () => setTrip(t.id, x => ({ ...x, reminderSaved: key }));
  const file = () => {
    if (!m) return;
    const url = URL.createObjectURL(new Blob([icsFile(t, m, link)], { type: 'text/calendar;charset=utf-8' })), a = document.createElement('a');
    a.href = url; a.download = 'help-me-pack-reminder.ics'; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 30000);
    mark(); setMsg('Open the file and tap Add to finish.');
  };
  const google = () => { if (!m) return; window.open(googleLink(t, m, link, Intl.DateTimeFormat().resolvedOptions().timeZone), '_blank', 'noopener'); mark(); setMsg('Tap Save in Google Calendar to finish.'); };
  const apple = isApple();
  return <Screen foot={<Main onClick={() => back(up)}>Done</Main>}><BackTo to={up} label={label} /><H1>When to remind you</H1><Lead>Your phone’s calendar rings, even when this app is closed.</Lead>
    <Card cls="mt16">{NAMES.map(([k, l]) => { const mm = reminderAt(t, k); return <button type="button" class="tap line opt" role="radio" aria-checked={t.reminder === k} onClick={() => { setTrip(t.id, x => ({ ...x, reminder: k as ReminderAt })); setMsg(''); }}><span class="text"><b>{l}</b>{mm && <small>{momentWords(mm)}</small>}</span><Check on={t.reminder === k} /></button>; })}</Card>
    {m ? <div class="panel mt12"><div class="remhead"><Bell on size={26} c={WHITE} /><p>{saved === key ? <b>You added this one.</b> : saved ? <><b>Your time changed.</b> Add it again, and delete the old one in your calendar.</> : <><b>One more step:</b> put it in your calendar.</>}</p></div>
      <div class="btns"><button type="button" class="tap act2 wide" onClick={apple ? file : google}><span>{saved === key ? 'Add it again' : apple ? 'Add to calendar' : 'Add to Google Calendar'}</span></button>{!apple && <Plain onClick={file}>Another calendar app</Plain>}{apple && <Plain onClick={google}>Use Google Calendar</Plain>}</div>{msg && <p class="good" aria-live="polite"><Icon n="check" size={18} c="#8FE8BD" w={3} />{msg}</p>}</div>
      : saved ? <div class="note mt12"><p>If you added one before, delete it in your calendar too.</p></div> : null}
    <p class="credit">The reminder says to check your bags. It never lists medicine, passports or names.</p></Screen>;
}
