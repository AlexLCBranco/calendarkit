// The matchup view (CK-62, CK-63): two teams' schedules over the same days, opened from one of their games. Pure
// helpers: the days on show and the other meetings of the two teams in them.

import type { ScheduleGame } from '../shared/nba-schedule/parse';
import { leagueFatigue } from './fatigue';
import { addDays, daysBetween, teamGames, type CalendarData } from './model';
import { teamRuns } from './runs';
import { ordinal } from './scheduleTags';

/** Days on show: the game's day with MATCHUP_BEFORE days before it, 14 in all. */
export const MATCHUP_DAYS = 14;
export const MATCHUP_BEFORE = 7;
/** The arrows move this many days. */
export const MATCHUP_STEP = 7;

/** The first day on show for a game: MATCHUP_BEFORE days before its day. */
export const matchupFrom = (gameDate: string) => addDays(gameDate, -MATCHUP_BEFORE);

/** The 14 days from `from`. */
export const matchupDays = (from: string): string[] => Array.from({ length: MATCHUP_DAYS }, (_, i) => addDays(from, i));

/** The game's two teams, the away team first (the top lane, the left side). */
export const matchupTeams = (g: ScheduleGame): [number, number] => [g.awayTeam.teamId, g.homeTeam.teamId];

/** The games between teams `a` and `b` on `days` (either one at home), by date. */
export function meetings(data: CalendarData, a: number, b: number, days: readonly string[]): Map<string, ScheduleGame> {
  const out = new Map<string, ScheduleGame>();
  for (const d of days)
    for (const g of data.byDate.get(d) ?? []) {
      const ids = [g.homeTeam.teamId, g.awayTeam.teamId];
      if (ids.includes(a) && ids.includes(b)) out.set(d, g);
    }
  return out;
}

/** The days on show on which both teams play (each against anyone). */
export function sharedDays(data: CalendarData, a: number, b: number, days: readonly string[]): string[] {
  const has = (t: number, d: string) => data.teamDates.get(t)?.has(d) ?? false;
  return days.filter((d) => has(a, d) && has(b, d));
}

/**
 * A team's situation on the night of one of its games, in plain facts (CK-155): its rest, its place in a road trip or
 * homestand (else just where it plays) and in a 3-in-4 stretch. ["2 days rest", "road game 4 of 6"]. The same rules as
 * the marks: rest = the difference of the game dates (rest.ts), runs.ts, scheduleTags.ts.
 */
export function situationFacts(data: CalendarData, game: ScheduleGame, teamId: number): string[] {
  const games = teamGames(data, teamId);
  const prev = games[games.findIndex((g) => g.gameId === game.gameId) - 1];
  const f = leagueFatigue(data).get(game.gameId)?.get(teamId);
  const out: string[] = [];
  if (f?.nights.includes(2)) out.push('2nd night of a back-to-back');
  else if (!prev) out.push('first game of the season');
  else {
    const days = daysBetween(prev.dateEt, game.dateEt);
    out.push(`${days} ${days === 1 ? 'day' : 'days'} rest`);
  }
  if (f?.nights.includes(1)) out.push('1st night of a back-to-back');
  const run = teamRuns(data, teamId).byGame.get(game.gameId);
  const where = game.isNeutral ? 'neutral court' : game.homeTeam.teamId === teamId ? 'home game' : 'road game';
  out.push(run ? `${where} ${run.index + 1} of ${run.run.games.length}` : where);
  const m = f?.tif?.merged;
  if (m) out.push(`${ordinal(m.position)} of ${m.ids.length} games in ${m.days} days`);
  return out;
}
