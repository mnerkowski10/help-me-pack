import { Component, type ComponentChildren } from 'preact';
import { useEffect } from 'preact/hooks';
import { useStore, get } from './store';
import { useRoute, type Route } from './router';
import { Empty, Main, NotFound, Plain, Screen } from './ui/kit';
import { Trips, Welcome } from './screens/home';
import { BagPick, PlacePick, Remind, AlwaysPage, RoutePage, StopPage, StylePage, When, Who } from './screens/plan';
import { AddItem, Bags, Changes, LearnedPage, FixPage, ItemPage, Leave, Lists, Packed, PersonList, SharedPage, TripPage, Wear } from './screens/trip';
import { Folding, GuidePage } from './screens/folding';
import { AddPerson, Family, Profile, saveCopy, Settings } from './screens/family';
import { PastTrips, Review, Usuals } from './screens/learn';
import { GetCopy, GetFit, Share } from './screens/share';

function Page({ r }: { r: Route }) {
  const [a, b, c, d] = r.parts, s = get();
  if (!a) return s.trips.length || s.people.length ? <Trips /> : <Welcome />;
  if (a === 'trips') return <Trips />;
  if (a === 'usuals') return b === 'past' ? <PastTrips /> : <Usuals r={r} />;
  if (a === 'folding') return b ? <GuidePage g={b} r={r} /> : <Folding />;
  if (a === 'family') return b === 'add' ? <AddPerson r={r} /> : b ? <Profile key={b} pid={b} r={r} /> : <Family />;
  if (a === 'settings') return <Settings r={r} />;
  if (a === 'copy' && b) return c === 'fit' ? <GetFit data={b} /> : <GetCopy data={b} />;
  if (a !== 'trip') return <NotFound />;
  const t = s.trips.find(x => x.id === b);
  if (!t) return <NotFound />;
  if (c === 'who') return <Who t={t} />;
  if (c === 'bag' && d) return <BagPick t={t} pid={d} r={r} />;
  if (c === 'when') return <When t={t} />;
  if (c === 'route') return <RoutePage t={t} />;
  if (c === 'place') return <PlacePick t={t} r={r} />;
  if (c === 'stop' && d) return <StopPage t={t} sid={d} />;
  if (c === 'style') return <StylePage t={t} r={r} />;
  if (c === 'always') return <AlwaysPage t={t} r={r} />;
  if (c === 'remind') return <Remind t={t} r={r} />;
  if (c === 'wear' && d) return <Wear t={t} sid={d} r={r} />;
  if (t.status === 'draft' || !t.start || !t.end) return <Who t={t} />;
  switch (c) {
    case undefined: return <TripPage t={t} r={r} />;
    case 'lists': return <Lists t={t} />;
    case 'list': return <PersonList key={d + (r.q.open || '')} t={t} pid={d} r={r} />;
    case 'item': return <ItemPage key={d} t={t} iid={d} r={r} />;
    case 'shared': return <SharedPage t={t} />;
    case 'add': return <AddItem t={t} pid={d} />;
    case 'bags': return <Bags t={t} />;
    case 'fix': return <FixPage key={d} t={t} bagId={d} />;
    case 'learned': return <LearnedPage t={t} />;
    case 'changes': return <Changes t={t} />;
    case 'leave': return <Leave t={t} />;
    case 'packed': return <Packed t={t} />;
    case 'share': return <Share t={t} r={r} />;
    case 'review': return <Review key={d} t={t} pid={d} />;
    default: return <NotFound />;
  }
}
/** If a page breaks, say so and offer a way out instead of a blank screen. */
class Guard extends Component<{ children: ComponentChildren }, { broke: boolean }> {
  state = { broke: false };
  static getDerivedStateFromError() { return { broke: true }; }
  render() {
    return this.state.broke ? <Screen foot={<><Main to="/trips" replace>See my trips</Main><Plain onClick={() => void saveCopy()}>Save a backup</Plain></>}><div class="top" /><Empty page title="This page didn’t open">Your trips and lists are still on this device.</Empty></Screen> : this.props.children;
  }
}
export function App() {
  useStore();
  const r = useRoute();
  useEffect(() => {
    const h = document.querySelector<HTMLElement>('h1');
    document.title = h?.textContent ? `${h.textContent} - Help Me Pack` : 'Help Me Pack';
    // Screen readers land on the new page's heading; a search box that took the focus keeps it.
    if (!(document.activeElement instanceof HTMLInputElement) && !r.q.s) h?.focus({ preventScroll: true });
  }, [r.path]);
  return <div class="app" key={r.path}><Guard><Page r={r} /></Guard></div>;
}
