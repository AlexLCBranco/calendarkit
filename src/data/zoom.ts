// The zoomed stretch of a team's calendar (CK-79): any run of 2 to ZOOM_MAX_DAYS days, cut by the person with the
// marquee, shown as big cells. Pure: the grid's row split, the day list, the header line, a rest day's place in its
// break and the miles from the team's previous game (the map's number: the two arenas' straight-line distance).

import type { ScheduleGame } from '../shared/nba-schedule/parse';
import { arenaOf, miles } from './geo';
import { distanceText, type DistanceUnit } from './distance';
import { addDays, dateFormat, daysBetween, teamB2BPairs, teamGames, type CalendarData } from './model';
import { TEAM_BY_ID } from './teams';

/** The longest stretch that can be picked or dragged (the owner's cap). */
export const ZOOM_MAX_DAYS = 14;
/**
 * The longest stretch a page can hold: a road trip or homestand opens whole from its tag (CK-152), and a few of the
 * season's run a day or two past ZOOM_MAX_DAYS (16 days, 8 games: still two readable rows).
 */
export const STRETCH_MAX_DAYS = 21;

/** A zoomed stretch: its first and last day (YYYY-MM-DD), both inclusive. */
export interface ZoomSpan {
  from: string;
  to: string;
}

/** The cells per row: up to 7 days one row; 8 to 14 two rows, the first the longer one (9 → 5 + 4). */
export function zoomRows(n: number): number[] {
  if (n <= 7) return [n];
  const first = Math.ceil(n / 2);
  return [first, n - first];
}

/** Every day of the stretch, in order. */
export const zoomDays = (z: ZoomSpan): string[] => Array.from({ length: daysBetween(z.from, z.to) + 1 }, (_, i) => addDays(z.from, i));

/** The stretch from the first to the last of `days` (any order); undefined for fewer than 2 distinct days. */
export function spanOf(days: Iterable<string>): ZoomSpan | undefined {
  const sorted = [...new Set(days)].sort();
  return sorted.length >= 2 ? { from: sorted[0]!, to: sorted.at(-1)! } : undefined;
}

/** The same-length window moved `n` days. */
export const addDaysToSpan = (z: ZoomSpan, n: number): ZoomSpan => ({ from: addDays(z.from, n), to: addDays(z.to, n) });

export const spanLength = (z: ZoomSpan) => daysBetween(z.from, z.to) + 1;

/** A valid stretch from an address or a stored page: two real days in order, at most STRETCH_MAX_DAYS. */
export function parseZoom(v: unknown): ZoomSpan | undefined {
  const day = (s: unknown): s is string => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(`${s}T12:00:00Z`));
  if (typeof v === 'string') {
    const [from, to] = v.split('..');
    return parseZoom({ from, to });
  }
  const z = v as Partial<ZoomSpan> | undefined;
  if (!z || !day(z.from) || !day(z.to) || z.to < z.from) return undefined;
  const n = spanLength(z as ZoomSpan);
  return n >= 2 && n <= STRETCH_MAX_DAYS ? { from: z.from, to: z.to } : undefined;
}

/** The address form: "2026-12-10..2026-12-22". */
export const zoomParam = (z: ZoomSpan) => `${z.from}..${z.to}`;

const fmt = (date: string, opts: Intl.DateTimeFormatOptions) => dateFormat('en-US', { ...opts, timeZone: 'UTC' }).format(Date.parse(`${date}T12:00:00Z`));

/** A cell's heading: "Thu, Dec 10". */
export const zoomDayHead = (date: string) => fmt(date, { weekday: 'short', month: 'short', day: 'numeric' });

/** "Dec 10 – 22", "Nov 28 – Dec 6", "Dec 28, 2026 – Jan 3, 2027". */
export function zoomRange(z: ZoomSpan): string {
  const md = (s: string) => fmt(s, { month: 'short', day: 'numeric' });
  if (z.from.slice(0, 4) !== z.to.slice(0, 4)) return `${md(z.from)}, ${z.from.slice(0, 4)} – ${md(z.to)}, ${z.to.slice(0, 4)}`;
  return `${md(z.from)} – ${z.from.slice(0, 7) === z.to.slice(0, 7) ? Number(z.to.slice(8)) : md(z.to)}`;
}

/**
 * One piece of a stretch view's row (CK-150): a game's card, or a strip for a run of days without one: days off in a
 * break, days whose game the TV filter hides, or days outside the team's season.
 */
export interface StretchItem {
  kind: 'game' | 'rest' | 'hidden' | 'none';
  dates: string[];
  game?: ScheduleGame;
}

/** A row's days, in order, as cards and strips (`keep`: the games the filter shows). */
export function stretchItems(data: CalendarData, teamId: number, dates: readonly string[], keep: (g: ScheduleGame) => boolean = () => true): StretchItem[] {
  const byDate = new Map(teamGames(data, teamId).map((g) => [g.dateEt, g]));
  const out: StretchItem[] = [];
  for (const date of dates) {
    const g = byDate.get(date);
    if (g && keep(g)) {
      out.push({ kind: 'game', dates: [date], game: g });
      continue;
    }
    const kind = g ? 'hidden' : restPlace(data, teamId, date) ? 'rest' : 'none';
    const last = out.at(-1);
    if (last?.kind === kind) last.dates.push(date);
    else out.push({ kind, dates: [date] });
  }
  return out;
}

/** A strip's days: weekdays ("Mon–Tue") and the first and last date ("Dec 21" "–" "22", "Dec 31" " – " "Jan 1"; one day: no last). */
export function stripDays(dates: readonly string[]): { week: string; first: string; dash?: string; last?: string } {
  const [a, b] = [dates[0]!, dates.at(-1)!];
  const wd = (d: string) => fmt(d, { weekday: 'short' });
  const md = (d: string) => fmt(d, { month: 'short', day: 'numeric' });
  if (a === b) return { week: wd(a), first: md(a) };
  const month = a.slice(0, 7) === b.slice(0, 7);
  return { week: `${wd(a)}–${wd(b)}`, first: md(a), dash: month ? '–' : ' – ', last: month ? String(Number(b.slice(8))) : md(b) };
}

/** The team's games inside the stretch (`tvOnly`: national TV games only, as the calendar shows them). */
export function zoomGames(data: CalendarData, teamId: number, z: ZoomSpan, keep: (g: ScheduleGame) => boolean = () => true): ScheduleGame[] {
  return teamGames(data, teamId).filter((g) => g.dateEt >= z.from && g.dateEt <= z.to && keep(g));
}

/** The switch's entry for a stretch: "Dec 20 – 30", without the years ("Dec 28 – Jan 3"). */
export const zoomShort = (z: ZoomSpan) => zoomRange(z).replace(/, \d{4}/g, '');

/** What a stretch holds, plain counts (CK-151). Always the team's whole schedule, whatever a filter shows. */
export interface StretchSummary {
  days: number;
  games: number;
  home: number;
  away: number;
  /** Games on a neutral court: neither home nor away (as in runs.ts). */
  neutral: number;
  /** Back-to-backs with a night in the stretch (the cards' B2B chips; the other night may be just outside). */
  b2b: number;
  /** The cards' "mi since …" added up: the trip to the first game counts, the one after the last doesn't. */
  miles: number;
  /** Days between games without one (the strips' "days off"; days outside the season are not). */
  off: number;
}

export function stretchSummary(data: CalendarData, teamId: number, z: ZoomSpan): StretchSummary {
  const games = zoomGames(data, teamId, z);
  const inside = new Set(games.map((g) => g.gameId));
  const neutral = games.filter((g) => g.isNeutral).length;
  const home = games.filter((g) => !g.isNeutral && g.homeTeam.teamId === teamId).length;
  const played = new Set(games.map((g) => g.dateEt));
  return {
    days: spanLength(z),
    games: games.length,
    home,
    away: games.length - home - neutral,
    neutral,
    b2b: teamB2BPairs(data, teamId).filter((p) => inside.has(p.first.gameId) || inside.has(p.second.gameId)).length,
    miles: games.reduce((sum, g) => sum + (milesSincePrev(data, teamId, g)?.miles ?? 0), 0),
    off: zoomDays(z).filter((d) => !played.has(d) && restPlace(data, teamId, d)).length,
  };
}

/** "1,428 miles" / "2,298 km": a stretch's total. */
export const milesText = (miles: number, unit: DistanceUnit) => (unit === 'km' ? distanceText(miles, unit) : `${miles.toLocaleString('en-US')} mile${miles === 1 ? '' : 's'}`);

/** "11 days · 5 games · 4 home, 1 away · 1 back-to-back · 851 miles · 6 days off"; a count of none is left out. */
export function summaryText(s: StretchSummary, unit: DistanceUnit = 'mi'): string {
  const n = (k: number, one: string) => `${k} ${one}${k === 1 ? '' : 's'}`;
  const where = [s.home && `${s.home} home`, s.away && `${s.away} away`, s.neutral && `${s.neutral} neutral`].filter(Boolean).join(', ');
  return [n(s.days, 'day'), s.games ? n(s.games, 'game') : 'no games', where, s.b2b && n(s.b2b, 'back-to-back'), s.games && (s.miles ? milesText(s.miles, unit) : 'no travel'), s.off && `${n(s.off, 'day')} off`].filter(Boolean).join(' · ');
}

/** "BOS · Dec 10 – 22", before the summary. */
export const zoomTitle = (teamId: number, z: ZoomSpan) => `${TEAM_BY_ID.get(teamId)?.tricode ?? 'Team'} · ${zoomRange(z)}`;

/**
 * A day without a game: which day off it is in the team's break ("day 2 of 3"), counted between its games before and
 * after; undefined outside its season (before the first game or after the last).
 */
export function restPlace(data: CalendarData, teamId: number, date: string): { day: number; of: number } | undefined {
  const games = teamGames(data, teamId);
  const prev = games.findLast((g) => g.dateEt < date);
  const next = games.find((g) => g.dateEt > date);
  if (!prev || !next) return undefined;
  return { day: daysBetween(prev.dateEt, date), of: daysBetween(prev.dateEt, next.dateEt) - 1 };
}

/**
 * Miles from the team's previous game's arena (written in the chosen unit, CK-102) to this game's (the travel map's legs use the same two arenas and the
 * same distance); 0 when both are in one arena; undefined for the season's first game or an arena not in the table.
 */
export function milesSincePrev(data: CalendarData, teamId: number, game: ScheduleGame): { miles: number; from: ScheduleGame } | undefined {
  const games = teamGames(data, teamId);
  const i = games.findIndex((g) => g.gameId === game.gameId);
  const prev = i > 0 ? games[i - 1] : undefined;
  if (!prev) return undefined;
  const [a, b] = [arenaOf(prev), arenaOf(game)];
  if (!a || !b) return undefined;
  return { miles: a === b ? 0 : Math.round(miles(a, b)), from: prev };
}

/**
 * A day off on which the team still has to move: its next game is in another arena than its last one. The next
 * game's city and the miles between the two arenas (the travel map's distance); undefined when it stays put, outside
 * its season, or for an arena not in the table.
 */
export function restTravel(data: CalendarData, teamId: number, date: string): { city: string; miles: number; next: ScheduleGame } | undefined {
  const games = teamGames(data, teamId);
  const prev = games.findLast((g) => g.dateEt < date);
  const next = games.find((g) => g.dateEt > date);
  if (!prev || !next) return undefined;
  const [a, b] = [arenaOf(prev), arenaOf(next)];
  if (!a || !b || a === b) return undefined;
  return { city: next.arenaCity, miles: Math.round(miles(a, b)), next };
}
