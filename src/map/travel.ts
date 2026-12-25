// The maps' travel view: for a focused game, for each of its two teams, the leg from the team's previous game to
// this one and from this one to its next game. Both ends are the feed's own arena for each game (gameLocation), so
// neutral-site and international games land where they're played. Rest = days between the two game dates (rest.ts
// restDays: the same count as the lists' rest chips; a back-to-back is 1). Time-zone change = the two arenas' UTC offsets at the
// later game's tip-off (so a DST switch in between isn't counted). Straight-line (great-circle) miles.
// Pure; worked out once per game (cached per data set): hovering rows never recomputes it.

import { arenaOf, miles } from '../data/geo';
import { leagueFatigue } from '../data/fatigue';
import type { CalendarData } from '../data/model';
import { teamLabel } from '../data/model';
import { restDays } from '../data/rest';
import { mergedChip } from '../data/scheduleTags';
import { tzChange } from '../data/tz';
import type { ScheduleGame } from '../shared/nba-schedule/parse';
import { gameLocation, type GameLocation } from './location';

// the clock change between two games: in the data layer (Spots uses it without the map)
export { clockText, ianaZone, tzChange, tzLabel, utcOffset } from '../data/tz';

export interface Leg {
  /** The team's other game: the previous one (for `prev`) or the next one (for `next`). */
  game: ScheduleGame;
  loc: GameLocation;
  /** Straight-line miles between the two arenas (0 when the same); undefined when either place is unknown. */
  miles?: number;
  /** Both games in one arena: no line to draw. */
  stays: boolean;
  /** Days between the two game dates (1 = back-to-back). */
  rest: number;
  /** Hours the clock moves going from the earlier game's place to the later one's (+3: LA → Boston); undefined if unknown. */
  tz?: number;
}

export interface TeamTravel {
  teamId: number;
  team: string;
  /** The team's side in the focused game. */
  side: 'away' | 'home';
  /** undefined: the season opener. */
  prev?: Leg;
  /** undefined: no next game in the schedule. */
  next?: Leg;
  /** The team didn't travel (its last game was in this arena): the date of its first game of that run in this arena. */
  hereSince?: string;
  /** The merged 3-in-4 stretch label ("3in4 · 2nd"), as the lists' chip; and its position (1–3+), for the chip's tint. */
  tif?: { label: string; position: number };
}

export interface GameTravel {
  game: ScheduleGame;
  loc: GameLocation;
  /** Away team first. */
  teams: TeamTravel[];
}

const legOf = (other: ScheduleGame, earlier: ScheduleGame, later: ScheduleGame): Leg => {
  const [a, b] = [arenaOf(earlier), arenaOf(later)];
  const stays = !!a && a === b;
  return { game: other, loc: gameLocation(other), miles: a && b ? Math.round(miles(a, b)) : undefined, stays, rest: restDays(earlier, later), tz: tzChange(earlier, later) };
};

/** Per data set: each team's games in order, and the travel of each game asked for. */
const cache = new WeakMap<CalendarData, { teams: Map<number, ScheduleGame[]>; games: Map<string, GameTravel> }>();
const cacheOf = (data: CalendarData) => {
  let c = cache.get(data);
  if (!c) cache.set(data, (c = { teams: new Map(), games: new Map() }));
  return c;
};

function gamesOf(data: CalendarData, teamId: number): ScheduleGame[] {
  const c = cacheOf(data);
  let t = c.teams.get(teamId);
  if (!t) c.teams.set(teamId, (t = data.games.filter((g) => g.homeTeam.teamId === teamId || g.awayTeam.teamId === teamId)));
  return t;
}

/** The travel view of a game (both teams' previous → this → next). Cached per game. */
export function gameTravel(data: CalendarData, game: ScheduleGame): GameTravel {
  const c = cacheOf(data);
  const hit = c.games.get(game.gameId);
  if (hit) return hit;
  const fatigue = leagueFatigue(data).get(game.gameId);
  const teams: TeamTravel[] = [];
  for (const [side, t] of [['away', game.awayTeam], ['home', game.homeTeam]] as const) {
    if (!t.teamId) continue;
    const games = gamesOf(data, t.teamId);
    const i = games.findIndex((g) => g.gameId === game.gameId);
    const prev = i > 0 ? games[i - 1] : undefined;
    const next = i >= 0 ? games[i + 1] : undefined;
    const m = fatigue?.get(t.teamId)?.tif?.merged;
    const prevLeg = prev ? legOf(prev, prev, game) : undefined;
    // already here: back through the team's games in this same arena
    let since: string | undefined;
    if (prevLeg?.stays) {
      const here = arenaOf(game);
      let j = i - 1;
      while (j > 0 && arenaOf(games[j - 1]!) === here) j--;
      since = games[j]!.dateEt;
    }
    teams.push({
      teamId: t.teamId,
      team: teamLabel(t),
      side,
      ...(prevLeg ? { prev: prevLeg } : {}),
      ...(next ? { next: legOf(next, game, next) } : {}),
      ...(since ? { hereSince: since } : {}),
      ...(m ? { tif: { label: mergedChip(m), position: m.position } } : {}),
    });
  }
  const out = { game, loc: gameLocation(game), teams };
  c.games.set(game.gameId, out);
  return out;
}
