// The standings simulator (CK-99), behind Standings › "If the season ended today" › Simulate. Two ways to change the
// table, both pure here, the view holds the state:
// - picks: the winners of regular-season games still to play. The records, GB and the order are worked out again by
//   computeStandings with the picks counted as wins and losses (the site's normal tie-break rules); a pick has no score.
// - an order: a conference's teams in the order the person dragged them to. It changes the places only, never the
//   records; it sits over the picks (picks made after a drag change the records, the dragged order stays until reset).
// Nothing here is a forecast: no percentages, no ratings.

import type { ScheduleGame } from '../shared/nba-schedule/parse';
import { computeStandings, type SeededTeam, type Standings } from './standings';
import type { Conference } from './teams';

/** gameId → the team picked to win it. */
export type GamePicks = ReadonlyMap<string, number>;
/** Per conference, the teams (ids) top to bottom as dragged; none: the table's own order. */
export type SimOrder = Partial<Record<Conference, readonly number[]>>;

export interface SimState {
  games: GamePicks;
  order: SimOrder;
}
export const NO_SIM: SimState = { games: new Map(), order: {} };

/** Regular-season games still to play with both teams known, in the order they are played. */
export function gamesLeft(games: readonly ScheduleGame[]): ScheduleGame[] {
  return games
    .filter((g) => g.gameType === 'regular' && g.status !== 'final' && !g.teamsTbd && !!g.homeTeam.teamId && !!g.awayTeam.teamId)
    .sort((a, b) => a.dateEt.localeCompare(b.dateEt) || (a.startTimeUtc ?? '').localeCompare(b.startTimeUtc ?? '') || a.gameId.localeCompare(b.gameId));
}

/** The regular season is not over: a regular-season game is still to be played. */
export const seasonOn = (games: readonly ScheduleGame[]) => games.some((g) => g.gameType === 'regular' && g.status !== 'final');

/** A click on a team of a game left: it wins (again: the pick is cleared). */
export function pickGame(picks: GamePicks, gameId: string, teamId: number): GamePicks {
  const next = new Map(picks);
  if (next.get(gameId) === teamId) next.delete(gameId);
  else next.set(gameId, teamId);
  return next;
}

/**
 * "Rest of season: better record wins": every game left without a pick goes to the team with the better record in
 * `standings` (the table on screen, picks included); level records: the home team. The picks already made stay.
 */
export function fillBetterRecord(left: readonly ScheduleGame[], picks: GamePicks, standings: Pick<Standings, Conference>): GamePicks {
  const pct = new Map([...standings.West, ...standings.East].map((t) => [t.teamId, t.pct]));
  const next = new Map(picks);
  for (const g of left) {
    if (next.has(g.gameId)) continue;
    const h = g.homeTeam.teamId;
    const a = g.awayTeam.teamId;
    next.set(g.gameId, (pct.get(a) ?? 0) > (pct.get(h) ?? 0) ? a : h);
  }
  return next;
}

/** A dragged order fits the conference: every one of its teams, once. */
function fits(conf: readonly SeededTeam[], order: readonly number[] | undefined): order is readonly number[] {
  if (!order || order.length !== conf.length) return false;
  const ids = new Set(conf.map((t) => t.teamId));
  return new Set(order).size === order.length && order.every((id) => ids.has(id));
}

/** The table in the dragged order: places (seeds) from the new order; records and GB (behind the best record) as they are, no tie notes. */
export function applyOrder(s: Standings, order: SimOrder): Standings {
  const out = { ...s };
  for (const c of ['West', 'East'] as const) {
    const o = order[c];
    if (!fits(s[c], o)) continue;
    const by = new Map(s[c].map((t) => [t.teamId, t]));
    out[c] = o.map((id, i) => ({ ...by.get(id)!, seed: i + 1, tie: undefined }));
  }
  return out;
}

/** The conferences whose dragged order is in use (it fits the table). */
export const orderedConfs = (s: Standings, order: SimOrder): Conference[] => (['West', 'East'] as const).filter((c) => fits(s[c], order[c]));

/** The table with the picks counted and the dragged order over it. */
export function simStandings(games: readonly ScheduleGame[], sim: SimState): Standings {
  return applyOrder(computeStandings(games, sim.games), sim.order);
}

/** A drag: the team at place `from` (0-based) of the conference as shown is put at place `to`. */
export function moveTeam(shown: readonly SeededTeam[], from: number, to: number): number[] {
  const ids = shown.map((t) => t.teamId);
  if (from === to || from < 0 || to < 0 || from >= ids.length || to >= ids.length) return ids;
  const [id] = ids.splice(from, 1);
  ids.splice(to, 0, id!);
  return ids;
}

/** Any change on screen (a pick or a dragged order). */
export const simulated = (sim: SimState) => sim.games.size > 0 || Object.values(sim.order).some((o) => !!o?.length);
