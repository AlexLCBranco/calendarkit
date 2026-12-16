// The zoomed stretch of a team's calendar (CK-79): any run of 2 to ZOOM_MAX_DAYS days, cut by the person with the
// marquee, shown as big cells. Pure: the grid's row split, the day list, the header line, a rest day's place in its
// break and the miles from the team's previous game (the map's number: the two arenas' straight-line distance).

import type { ScheduleGame } from '../shared/nba-schedule/parse';
import { arenaOf, miles } from './geo';
import { addDays, dateFormat, daysBetween, teamGames, type CalendarData } from './model';
import { TEAM_BY_ID } from './teams';

/** The longest stretch that can be zoomed on (the owner's cap). */
export const ZOOM_MAX_DAYS = 14;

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

/** A valid stretch from an address or a stored page: two real days in order, at most ZOOM_MAX_DAYS. */
export function parseZoom(v: unknown): ZoomSpan | undefined {
  const day = (s: unknown): s is string => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(`${s}T12:00:00Z`));
  if (typeof v === 'string') {
    const [from, to] = v.split('..');
    return parseZoom({ from, to });
  }
  const z = v as Partial<ZoomSpan> | undefined;
  if (!z || !day(z.from) || !day(z.to) || z.to < z.from) return undefined;
  const n = spanLength(z as ZoomSpan);
  return n >= 2 && n <= ZOOM_MAX_DAYS ? { from: z.from, to: z.to } : undefined;
}

/** The address form: "2026-12-10..2026-12-22". */
export const zoomParam = (z: ZoomSpan) => `${z.from}..${z.to}`;

const fmt = (date: string, opts: Intl.DateTimeFormatOptions) => dateFormat('en-GB', { ...opts, timeZone: 'UTC' }).format(Date.parse(`${date}T12:00:00Z`));

/** A cell's heading: "Thu 10 Dec". */
export const zoomDayHead = (date: string) => `${fmt(date, { weekday: 'short' })} ${Number(date.slice(8))} ${fmt(date, { month: 'short' })}`;

/** "10 to 22 Dec", "28 Nov to 6 Dec", "28 Dec 2026 to 3 Jan 2027". */
export function zoomRange(z: ZoomSpan): string {
  const d = (s: string) => Number(s.slice(8));
  const m = (s: string) => fmt(s, { month: 'short' });
  if (z.from.slice(0, 4) !== z.to.slice(0, 4)) return `${d(z.from)} ${m(z.from)} ${z.from.slice(0, 4)} to ${d(z.to)} ${m(z.to)} ${z.to.slice(0, 4)}`;
  if (z.from.slice(0, 7) !== z.to.slice(0, 7)) return `${d(z.from)} ${m(z.from)} to ${d(z.to)} ${m(z.to)}`;
  return `${d(z.from)} to ${d(z.to)} ${m(z.to)}`;
}

/** The team's games inside the stretch (`tvOnly`: national TV games only, as the calendar shows them). */
export function zoomGames(data: CalendarData, teamId: number, z: ZoomSpan, keep: (g: ScheduleGame) => boolean = () => true): ScheduleGame[] {
  return teamGames(data, teamId).filter((g) => g.dateEt >= z.from && g.dateEt <= z.to && keep(g));
}

/** "BOS · 10 to 22 Dec · 13 days · 7 games". */
export function zoomTitle(teamId: number, z: ZoomSpan, games: number): string {
  const n = spanLength(z);
  return `${TEAM_BY_ID.get(teamId)?.tricode ?? 'Team'} · ${zoomRange(z)} · ${n} days · ${games} game${games === 1 ? '' : 's'}`;
}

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
