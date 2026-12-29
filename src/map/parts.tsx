// The maps as parts of their own code file, asked for while the schedule is still loading when the page opens on a
// list with a map beside it (App.tsx), so the map is on screen with the list and not a download later (CK-146).

import { earlyPart } from '../lazyPart';
import { leagueSideBySide, teamMapFits } from '../components/widget';

/** The League List's map (outline + styles). */
export const LeagueMap = earlyPart(() => import('./LeagueMap'));
/** The Team List's map: the selected team's trips. */
export const TeamMap = earlyPart(() => import('./TeamMap'));
/** A week's or a cut stretch's route, under its cards (CK-151). */
export const StretchTrip = earlyPart(() => import('./StretchTrip'));

/** Starts loading the map of the page the app opens on, if it has one at this width (the widget's own defaults: every team, the List). */
export function preloadMap(page: { mode?: string; layout?: string }, width: number) {
  if ((page.layout ?? 'list') !== 'list') return;
  if ((page.mode ?? 'league') === 'league' && leagueSideBySide(width)) LeagueMap.preload();
  if (page.mode === 'team' && teamMapFits(width)) TeamMap.preload();
}
