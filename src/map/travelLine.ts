// CK-172: the travel around a game in one plain line per team, first thing under the map: "came 1,493 mi (long) from Boston
// (2 days ago) · after the game flies 755 mi (medium) to Atlanta, about 2 h, plays there tomorrow 21:00 (B2B), clock +1 h".
// Pure text, from the same legs as the lines on the map (travel.ts).

import { rowDate } from '../components/TeamListView';
import { distanceText, type DistanceUnit } from '../data/distance';
import { tipoff } from '../data/model';
import { clockText, type GameTravel, type Leg, type TeamTravel } from './travel';

/** Under this many miles there is no flight worth a time. */
const SHORT_TRIP = 150;

/** The size of a trip in a word, so nobody needs the map of the US in their head. A place abroad is never "coast to coast". */
export function sizeWord(miles: number, abroad = false): string {
  if (miles < SHORT_TRIP) return 'short trip';
  if (miles < 500) return 'short';
  if (miles <= 1200) return 'medium';
  return miles <= 2000 || abroad ? 'long' : 'coast to coast';
}

/** A rough flight time: half an hour to climb and land, 500 mph between, to the half hour. */
export function flightText(miles: number): string {
  const halves = Math.max(2, Math.round((0.5 + miles / 500) * 2));
  return `about ${Math.floor(halves / 2)}${halves % 2 ? '½' : ''} h`;
}

const place = (l: Leg['loc']) => (l.kind === 'unknown' ? 'a place not known yet' : l.arena.city);
/** " 1,493 mi (long)"; nothing without a known distance. */
const far = (leg: Leg, tv: GameTravel, unit: DistanceUnit) => (leg.miles === undefined ? '' : ` ${distanceText(leg.miles, unit)} (${sizeWord(leg.miles, leg.loc.kind === 'edge' || tv.loc.kind === 'edge')})`);

/** Days from the game, said from today when the game is today, else from the game's own day. */
const before = (n: number, isToday: boolean) => (n === 0 ? 'the same day' : n === 1 ? (isToday ? 'yesterday' : 'the day before') : `${n} days ${isToday ? 'ago' : 'before'}`);
const after = (n: number, isToday: boolean) => (n === 0 ? 'the same day' : n === 1 ? (isToday ? 'tomorrow' : 'the next day') : isToday ? `in ${n} days` : `${n} days later`);

export interface LineOptions {
  unit?: DistanceUnit;
  timeZone?: string;
  /** Today (YYYY-MM-DD): on the game's own day the line says "tomorrow" and "2 days ago". */
  today?: string;
}

/** A team's travel around the game, without its tag. */
export function travelLine(tv: GameTravel, t: TeamTravel, { unit = 'mi', timeZone, today }: LineOptions = {}): string {
  const isToday = tv.game.dateEt === today;
  const { prev, next } = t;
  const parts: string[] = [];
  if (!prev) parts.push('first game of the season');
  else if (prev.stays) parts.push(`already here: ${t.side === 'home' && !tv.game.isNeutral ? 'at home' : `in ${place(tv.loc)}`} since ${rowDate(t.hereSince ?? prev.game.dateEt)}`);
  else parts.push(`came${far(prev, tv, unit)} from ${place(prev.loc)} (${before(prev.rest, isToday)})`);
  if (next) {
    const tip = tipoff(next.game, timeZone);
    const when = `${after(next.rest, isToday)}${tip.tbd ? '' : ` ${tip.time}`}${next.rest === 1 ? ' (B2B)' : ''}`;
    if (next.stays) parts.push(`after the game stays, plays here again ${when}`);
    else {
      const flies = next.miles === undefined || next.miles >= SHORT_TRIP;
      const clock = clockText(next.tz).replace(/h$/, ' h');
      parts.push(`after the game ${flies ? 'flies' : 'goes'}${far(next, tv, unit)} to ${place(next.loc)}${flies && next.miles !== undefined ? `, ${flightText(next.miles)}` : ''}, plays there ${when}${clock ? `, ${clock}` : ''}`);
    }
  }
  return parts.join(' · ');
}
