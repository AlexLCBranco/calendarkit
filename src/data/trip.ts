// CK-195: a stretch's travel in words, beside its map: one line per trip or stay, in order. The same games, arenas and
// distances as the map's legs, the title's total (stretchSummary) and the strips' "→ Toronto 1,050 mi" (restTravel).
// Always the team's whole schedule, whatever a filter shows. Pure.

import type { ScheduleGame } from '../shared/nba-schedule/parse';
import { distanceText, type DistanceUnit } from './distance';
import { arenaOf } from './geo';
import { addDays, teamGames, type CalendarData } from './model';
import { milesSincePrev, milesText, stretchSummary, zoomDayHead, zoomGames, type ZoomSpan } from './zoom';

/** A move shorter than this (miles) is a drive or a train (Los Angeles → Inglewood, New York → Philadelphia), not a flight. */
export const FLIGHT_MIN = 100;

export interface TripLine {
  /** The day or days it is about: "Sun, Dec 27", "Mon, Dec 28 to Sun, Jan 3"; none: the total. */
  when?: string;
  text: string;
  /** The map's leg it tells (legKey). */
  leg?: string;
}

type Arena = NonNullable<ReturnType<typeof arenaOf>>;
export const placeKey = (a: Arena) => `${a.arena}|${a.city}`;
/** One trip on the map; the same trip made twice is one leg. */
export const legKey = (from: Arena, to: Arena) => `${placeKey(from)}→${placeKey(to)}`;

const isHome = (g: ScheduleGame, teamId: number) => !g.isNeutral && g.homeTeam.teamId === teamId;
const days = (from: string, to: string, two = 'to') => (from === to ? zoomDayHead(from) : `${zoomDayHead(from)} ${two} ${zoomDayHead(to)}`);
const list = (dates: readonly string[]) => (dates.length < 2 ? dates.map(zoomDayHead).join('') : `${dates.slice(0, -1).map(zoomDayHead).join('; ')} and ${zoomDayHead(dates.at(-1)!)}`);
const goes = (miles: number) => (miles < FLIGHT_MIN ? 'goes' : 'flies');

/** The days off between two games that the stretch shows (their strip's days); none of them in it: all of them. */
function breakDays(a: string, b: string, span: ZoomSpan): { from: string; to: string; inside: boolean } | undefined {
  const [from, to] = [addDays(a, 1), addDays(b, -1)];
  if (from > to) return undefined;
  const cut = { from: from > span.from ? from : span.from, to: to < span.to ? to : span.to };
  return cut.from <= cut.to ? { ...cut, inside: true } : { from, to, inside: false };
}

/** Consecutive games in one arena; an arena the feed doesn't name is never joined to another. */
function stays(games: readonly ScheduleGame[], teamId: number): ScheduleGame[][] {
  const out: ScheduleGame[][] = [];
  for (const g of games) {
    const last = out.at(-1)?.at(-1);
    const a = arenaOf(g);
    if (last && a && arenaOf(last) === a && isHome(last, teamId) === isHome(g, teamId)) out.at(-1)!.push(g);
    else out.push([g]);
  }
  return out;
}

export function tripLines(data: CalendarData, teamId: number, span: ZoomSpan, unit: DistanceUnit = 'mi'): TripLine[] {
  const all = teamGames(data, teamId);
  const games = zoomGames(data, teamId, span);
  const out: TripLine[] = [];
  const moves: number[] = [];
  let prev = all.findLast((g) => g.dateEt < (games[0]?.dateEt ?? span.from));

  // where the team comes from, when that is another place than its first game's
  const start = prev && arenaOf(prev);
  if (prev && start && (!games[0] || arenaOf(games[0]) !== start)) {
    out.push({ when: zoomDayHead(prev.dateEt), text: `${prev.status === 'final' ? 'played' : 'plays'} ${isHome(prev, teamId) ? 'at home' : `in ${start.city}`}.` });
  }

  for (const stay of stays(games, teamId)) {
    const [g, last] = [stay[0]!, stay.at(-1)!];
    const dates = stay.map((x) => x.dateEt);
    const [from, to] = [prev && arenaOf(prev), arenaOf(g)];
    const home = isHome(g, teamId);
    const miles = milesSincePrev(data, teamId, g)?.miles;
    const moved = prev && from && to && from !== to && miles !== undefined;
    if (moved) {
      moves.push(miles);
      const off = breakDays(prev!.dateEt, g.dateEt, span);
      const trip = `${goes(miles)} ${from.city} → ${to.city}, ${distanceText(miles, unit)}`;
      // no day between the two games: the trip is on the second one's own card
      const plays = home ? '.' : off ? `. Plays there ${list(dates)}.` : `, and plays there${dates.length > 1 ? `; again ${list(dates.slice(1))}` : ''}.`;
      out.push({ when: off ? days(off.from, off.to) : zoomDayHead(g.dateEt), text: trip + plays, leg: legKey(from, to) });
    }
    if (home) {
      const b2b = dates.length === 2 && addDays(dates[0]!, 1) === dates[1];
      out.push({ when: days(g.dateEt, last.dateEt, b2b ? 'and' : 'to'), text: `home, ${dates.length} game${dates.length === 1 ? '' : 's'}${b2b ? ' on back-to-back nights' : dates.length > 1 ? ', no travel' : ''}.` });
    } else if (!moved) out.push({ when: list(dates), text: `plays in ${to?.city ?? (g.arenaCity || 'an arena not set yet')}.` });
    prev = last;
  }

  // the days off at the end whose strip names the next city: a trip for a game after these days, so not in the total
  const next = prev && all.find((g) => g.dateEt > prev!.dateEt);
  const off = next && breakDays(prev!.dateEt, next.dateEt, span);
  const [from, to] = [prev && arenaOf(prev), next && arenaOf(next)];
  const miles = next && milesSincePrev(data, teamId, next)?.miles;
  if (next && off?.inside && from && to && from !== to && miles !== undefined) {
    out.push({ when: days(off.from, off.to), text: `${goes(miles)} ${from.city} → ${to.city}, ${distanceText(miles, unit)}, for ${zoomDayHead(next.dateEt)} (not in the total).` });
  }

  const s = stretchSummary(data, teamId, span);
  const what = moves.every((m) => m >= FLIGHT_MIN) ? 'flight' : 'trip';
  out.push({ text: moves.length ? `${moves.length} ${what}${moves.length === 1 ? '' : 's'}, ${milesText(s.miles, unit)} in ${s.days} days.` : `No travel in ${s.days} days.` });
  return out;
}
