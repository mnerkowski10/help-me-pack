import type { SceneKind } from '../art';
import type { Stop } from './types';
import { stopWx, toF } from './weather';
/** Which kind of place to draw: mountains only for mountain towns or plans, and a winter street for cold cities. */
export function sceneKind(s: Stop): SceneKind {
  const a = s.activities, w = stopWx(s), cold = !!w && toF(w.hi) < 40, high = (s.place.elev || 0) >= 1500, big = (s.place.pop || 0) >= 150000 || a.includes('city') || a.includes('museum') || a.includes('work');
  if (a.includes('snow') || (cold && (high || a.includes('hike') || a.includes('camp')))) return 'snow';
  if (a.includes('beach') || a.includes('boat')) return 'coast';
  if (a.includes('hike') || a.includes('camp')) return 'mountains';
  if (cold) return 'winter';
  if (high && !big) return 'mountains';
  if (big) return 'city';
  return 'town';
}
