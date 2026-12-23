// Time zones of the arenas and the clock change between two games (the travel view's and Spots' "+3h"), from the
// arena's state or country. Pure.

import { arenaOf } from './geo';
import { dateFormat } from './model';
import type { Arena } from './arenas';
import { STATE_ZONE } from './zones';
import type { ScheduleGame } from '../shared/nba-schedule/parse';

/** IANA zone of an arena (US by state; Arizona keeps standard time; the few places abroad by country / city). */
export function ianaZone(a: Arena): string | undefined {
  if (a.state === 'AZ') return 'America/Phoenix';
  if (a.state === 'ON') return 'America/Toronto';
  if (a.state === 'MX') return 'America/Mexico_City';
  if (a.state === 'FR') return 'Europe/Paris';
  if (a.city === 'Manchester' || a.city === 'London') return 'Europe/London';
  const z = STATE_ZONE[a.state];
  return z && { ET: 'America/New_York', CT: 'America/Chicago', MT: 'America/Denver', PT: 'America/Los_Angeles' }[z];
}

/** UTC offset in hours of `zone` at `ms` ("GMT-05:00" → -5). */
export function utcOffset(zone: string, ms: number): number {
  const s = dateFormat('en-US', { timeZone: zone, timeZoneName: 'longOffset' }).formatToParts(ms).find((p) => p.type === 'timeZoneName')?.value ?? 'GMT';
  const m = /GMT([+-])(\d\d):(\d\d)/.exec(s);
  return m ? (m[1] === '-' ? -1 : 1) * (+m[2]! + +m[3]! / 60) : 0;
}

const when = (g: ScheduleGame) => (g.startTimeUtc ? Date.parse(g.startTimeUtc) : Date.parse(`${g.dateEt}T12:00:00Z`));

/** Clock change (hours) from game a's place to game b's (a before b); undefined if either place has no known zone. */
export function tzChange(a: ScheduleGame, b: ScheduleGame): number | undefined {
  const [x, y] = [arenaOf(a), arenaOf(b)];
  const [zx, zy] = [x && ianaZone(x), y && ianaZone(y)];
  if (!zx || !zy) return undefined;
  // both at the later tip-off: a DST switch between the games is no travel
  return utcOffset(zy, when(b)) - utcOffset(zx, when(b));
}

/** What a page says about the clock: "clock +1h"; nothing when it doesn't move (or nobody knows). */
export const clockText = (h: number | undefined) => (h ? `clock ${tzLabel(h)}` : '');

/** "+3h", "−2h", "+0.5h", "none"; undefined → "?". */
export const tzLabel = (h: number | undefined) => (h === undefined ? '?' : h === 0 ? 'none' : `${h > 0 ? '+' : '−'}${Math.abs(h)}h`);
