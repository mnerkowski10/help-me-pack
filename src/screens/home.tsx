import { useState } from 'preact/hooks';
import { get, now, set } from '../store';
import { go } from '../router';
import { useWeather } from '../live';
import { Bar, Case, Go, H1, H2, Icon, Lead, Main, Screen, Svg, Tabs, Tap, TALL, WHITE, DIM, bagName, lookOf } from '../ui/kit';
import { LOGO } from '../art/logo.js';
import { openCase, type Piece } from '../art';
import { count, checkable, countdown, stopNames, tripName } from '../model/trip';
import { range } from '../model/dates';
import { bad } from '../model/fit';
import type { Trip } from '../model/types';
import { isUp, newTrip, planOk, view } from './helpers';
import { Restore, standalone } from './family';

const start = () => { const id = newTrip(), s = get(); go(s.people.some(p => !p.gone) ? `/trip/${id}/who` : `/family/add?trip=${id}`); };
const DEMO: Piece[] = [...['white', 'teal', 'red', 'navy', 'grey', 'denim', 'sand', 'olive'].map(c => ({ k: 'roll' as const, c })), { k: 'fold', c: 'pink' }, { k: 'fold', c: 'denim' }, { k: 'fold', c: 'red' }, { k: 'fold', c: 'teal' }, { k: 'pouch', c: 'teal' }, { k: 'pouch', c: 'yellow' }, { k: 'shoe', c: 'brown' }];
export const Logo = () => <div class="logo" role="img" aria-label="Help Me Pack" dangerouslySetInnerHTML={{ __html: LOGO }} />;
export function Welcome() {
  const [msg, setMsg] = useState('');
  return <Screen cls="welcome" foot={<><Main onClick={start}>Help me pack</Main><Restore cls="plain" onDone={ok => ok ? go('/trips', true) : setMsg('That file isn’t a Help Me Pack backup.')}>I have a backup</Restore></>}><Logo /><div class="opencase"><Svg d={openCase('yellow', DEMO, { dark: true })} label="An open yellow suitcase with everything rolled and folded inside" /></div><H1>What should we bring?</H1><Lead cls="l18">Say where you’re going. We check the weather, make everyone’s list, and learn what you really pack.</Lead>{msg && <p class="err light">{msg}</p>}</Screen>;
}
function TripCard({ t }: { t: Trip }) {
  const { ps, fits, left, all } = view(t), n = fits.length, tall = n > 4 ? 84 : n > 3 ? 104 : 128;
  useWeather(t);
  return <Tap to={`/trip/${t.id}`} cls="tripcard" label={`Open ${tripName(t)}`}><span class="r"><span class="text"><b class="big">{tripName(t)}</b><small>{t.stops.length > 1 || t.name ? stopNames(t) : range(t.start!, t.end!)}</small></span><em>{countdown(t, now()).replace(/^(\d+) days to go$/, 'In $1 days')}</em></span>
    <span class="shelf2">{fits.map(f => <span><Case look={lookOf(f.bag, ps, f)} h={Math.round(tall * TALL[f.bag.type])} /><b>{bagName(f.bag, ps)}</b><small class={bad(f) ? 'bad' : ''}>{f.state === 'over' ? 'Won’t close' : f.state === 'risky' ? 'Very full' : f.state === 'snug' ? 'Snug' : 'Fits'}</small></span>)}</span>
    <span class="r prog"><Bar value={all ? (all - left) / all : 0} /><b>{all - left} of {all} packed</b><Icon n="next" size={20} w={2.8} /></span></Tap>;
}
export function Trips() {
  const s = get(), live = s.trips.filter(t => t.status === 'active').sort((a, b) => (a.start || '').localeCompare(b.start || '')), home = live.filter(isUp), cur = live.filter(t => !isUp(t)), draft = s.trips.find(t => t.status === 'draft' && (t.start || t.stops.length)), done = s.trips.some(t => t.status === 'done');
  const next = (t: Trip) => { const k = planOk(t); return `/trip/${t.id}/${!k.who ? 'who' : !k.when ? 'when' : !k.where ? 'route' : 'style'}`; };
  const soonest = cur[0], ios = /iPhone|iPad/.test(navigator.userAgent) && !standalone();
  return <Screen tabs={<Tabs on="Trips" />}><H1 cls="first">Trips</H1>
    {home.map(t => <Tap to={`/trip/${t.id}/review`} cls="strip tall"><Icon n="home" size={26} c={WHITE} /><span class="text"><b>Welcome home from {tripName(t)}</b><small>Tell us what you didn’t wear</small></span><Go c={DIM} /></Tap>)}
    {soonest && <TripCard t={soonest} />}
    {cur.slice(1).map(t => { const c = count(checkable(t)); return <Tap to={`/trip/${t.id}`} cls="strip tall"><Icon n="trips" size={26} c={WHITE} /><span class="text"><b>{tripName(t)}</b><small>{range(t.start!, t.end!)}, {c.done} of {c.all} packed</small></span><Go c={DIM} /></Tap>; })}
    {ios && cur.length > 0 && !s.installTip && <div class="note mt12"><p><b>Keep your lists safe.</b> Safari can clear them after a week without a visit. The home screen app keeps them.</p><div class="btns"><Tap cls="pill" to="/settings"><span>Show me how</span></Tap><Tap cls="pill" onClick={() => set(x => ({ ...x, installTip: true }))}><span>Not now</span></Tap></div></div>}
    <H2>{soonest ? 'Going somewhere else?' : draft ? 'You were planning a trip' : 'Where to next?'}</H2>
    {draft ? <><Lead cls="sm">{draft.stops.length ? tripName(draft) : 'No place picked yet'}{draft.start && draft.end ? `, ${range(draft.start, draft.end)}` : ''}</Lead><Main cls="mt12" to={next(draft)}>Keep planning</Main><Tap cls="plain" onClick={() => set(x => ({ ...x, trips: x.trips.filter(t => t.id !== draft.id) }))}><span>Throw it away</span></Tap></>
      : <><Lead cls="sm">Plan a trip and get your lists.</Lead><Main cls="mt12" onClick={start}>Help me pack</Main></>}
    {done && <Tap to="/usuals/past" cls="strip mt16"><span>Past trips</span><Go c={DIM} /></Tap>}</Screen>;
}

