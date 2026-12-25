// Spots (CK-100): every team playing on a night with how tired or rested it is — days since its last game, its
// back-to-back night, its 3-in-4 stretch, its road trip or homestand, the miles and the clock change since its last
// game, and its rest edge over the opponent — and the night's unusual ones counted. No score and no single "difficulty"
// number on purpose (the owner: shallow stats are worse than none). Everything comes from what the other views already
// work out (leagueFatigue, teamRuns, milesSincePrev, tzChange, leagueSeasonLines): the same rules everywhere. Pure.

import type { ScheduleGame } from '../shared/nba-schedule/parse';
import { leagueFatigue, type TeamFatigue } from './fatigue';
import { matchupText, leagueSeasonLines, teamGames, teamLabel, type CalendarData, type SeasonLine } from './model';
import { restDays, REST_FLAG_DAYS } from './rest';
import { teamRuns, type Run } from './runs';
import { milesSincePrev } from './zoom';
import { distanceText, type DistanceUnit } from './distance';
import { tzChange } from './tz';

/** The top line's filters, in their order. */
export type SpotFlag = 'b2b2' | 'rest' | 'edge' | 'road' | 'stretch' | 'miles';

/** 3+ days between the last game and tonight: abnormal rest (rest.ts). */
export const SPOT_REST_DAYS = REST_FLAG_DAYS;
/** Two days more rest than the opponent. */
export const SPOT_EDGE_DAYS = 2;
/** The 4th game of a road trip or later. */
export const SPOT_ROAD_GAME = 4;
/** A 3-in-4 stretch of 6 games or more (the site's "6in9", "7in11"). */
export const SPOT_STRETCH_GAMES = 6;
/** 1,000 miles or more from the last game's arena. */
export const SPOT_MILES = 1000;

export const SPOT_FLAGS: { id: SpotFlag; label: string; tip: string }[] = [
  { id: 'b2b2', label: '2nd night of a B2B', tip: 'Played yesterday too' },
  { id: 'rest', label: `${SPOT_REST_DAYS}+ days rest`, tip: `${SPOT_REST_DAYS} days or more since the last game (2 days = one day off)` },
  { id: 'edge', label: `Rest edge ${SPOT_EDGE_DAYS}+ days`, tip: `${SPOT_EDGE_DAYS} days or more of rest than the opponent` },
  { id: 'road', label: `${SPOT_ROAD_GAME}th game or later of a road trip`, tip: `Away from home for ${SPOT_ROAD_GAME} games or more in a row, tonight included` },
  { id: 'stretch', label: '6in9 or 7in11', tip: `In a stretch of ${SPOT_STRETCH_GAMES} games or more, each 3 of them within 4 days` },
  { id: 'miles', label: `${SPOT_MILES.toLocaleString('en-US')}+ miles since last game`, tip: `${SPOT_MILES.toLocaleString('en-US')} miles or more from the last game's arena (straight line)` },
];

export interface SpotRow {
  game: ScheduleGame;
  teamId: number;
  tricode: string;
  oppId: number;
  oppTricode: string;
  home: boolean;
  /** Record and streak (going in; after the game once final). */
  line?: SeasonLine;
  /** Days between the last game's date and tonight's (1 = back-to-back); none: the season opener. */
  rest?: number;
  fatigue?: TeamFatigue;
  /** Tonight's back-to-back night and its legs. */
  b2b?: { night: 1 | 2; code: string };
  /** The merged 3-in-4 stretch tonight is in: its games, days and tonight's place. */
  stretch?: { games: number; days: number; position: number };
  /** The road trip or homestand tonight is in, and tonight's place in it (0-based). */
  run?: { run: Run; index: number };
  /** Straight-line miles from the last game's arena (0: same arena). */
  miles?: number;
  /** Hours the clock moved since the last game (+3: west to east). */
  tz?: number;
  /** Days of rest more than the opponent (negative: fewer); none when either has no last game. */
  edge?: number;
  flags: Set<SpotFlag>;
}

/** One team's row for a game. */
export function spotRow(data: CalendarData, game: ScheduleGame, teamId: number): SpotRow {
  const home = game.homeTeam.teamId === teamId;
  const team = home ? game.homeTeam : game.awayTeam;
  const opp = home ? game.awayTeam : game.homeTeam;
  const games = teamGames(data, teamId);
  const i = games.findIndex((g) => g.gameId === game.gameId);
  const prev = i > 0 ? games[i - 1] : undefined;
  const f = leagueFatigue(data).get(game.gameId)?.get(teamId);
  const pair = f?.pairs[0];
  const night = f?.nights.includes(2) ? 2 : f?.nights[0];
  const m = f?.tif?.merged;
  const run = teamRuns(data, teamId).byGame.get(game.gameId);
  const far = milesSincePrev(data, teamId, game);
  const row: SpotRow = {
    game,
    teamId,
    tricode: teamLabel(team),
    oppId: opp.teamId,
    oppTricode: teamLabel(opp),
    home,
    line: leagueSeasonLines(data).get(game.gameId)?.get(teamId),
    rest: prev ? restDays(prev, game) : undefined,
    fatigue: f,
    b2b: night && pair ? { night, code: (f!.pairs[f!.nights.indexOf(night)] ?? pair).code } : undefined,
    stretch: m ? { games: m.ids.length, days: m.days, position: m.position } : undefined,
    run,
    miles: far?.miles,
    tz: prev ? tzChange(prev, game) : undefined,
    flags: new Set(),
  };
  return row;
}

/** The flags of a row, its edge already set. */
function flagsOf(r: SpotRow): Set<SpotFlag> {
  const out = new Set<SpotFlag>();
  if (r.b2b?.night === 2) out.add('b2b2');
  if (r.rest !== undefined && r.rest >= SPOT_REST_DAYS) out.add('rest');
  if (r.edge !== undefined && r.edge >= SPOT_EDGE_DAYS) out.add('edge');
  if (r.run?.run.kind === 'road' && r.run.index + 1 >= SPOT_ROAD_GAME) out.add('road');
  if (r.stretch && r.stretch.games >= SPOT_STRETCH_GAMES) out.add('stretch');
  if (r.miles !== undefined && r.miles >= SPOT_MILES) out.add('miles');
  return out;
}

/** The night's rows: per game the away team then the home team, games in the order given. Undecided teams are left out. */
export function spotRows(data: CalendarData, games: readonly ScheduleGame[]): SpotRow[] {
  const out: SpotRow[] = [];
  for (const g of games) {
    if (!g.awayTeam.teamId || !g.homeTeam.teamId) continue;
    const a = spotRow(data, g, g.awayTeam.teamId);
    const h = spotRow(data, g, g.homeTeam.teamId);
    if (a.rest !== undefined && h.rest !== undefined) {
      a.edge = a.rest - h.rest;
      h.edge = h.rest - a.rest;
    }
    a.flags = flagsOf(a);
    h.flags = flagsOf(h);
    out.push(a, h);
  }
  return out;
}

/** How many rows have each flag. */
export function spotCounts(rows: readonly SpotRow[]): Record<SpotFlag, number> {
  const out = Object.fromEntries(SPOT_FLAGS.map((f) => [f.id, 0])) as Record<SpotFlag, number>;
  for (const r of rows) for (const f of r.flags) out[f]++;
  return out;
}

/** "2 days", "1 day". */
export const daysText = (n: number) => `${n} day${n === 1 ? '' : 's'}`;
/** "+2 days" / "−1 day" / "even". */
export const edgeText = (n: number) => (n === 0 ? 'even' : `${n > 0 ? '+' : '−'}${daysText(Math.abs(n))}`);

/** CK-102: the miles flag's chip label and tip in the chosen unit ("1,000+ miles since last game" / "1,609+ km …"). */
export function milesFlag(unit: DistanceUnit): { label: string; tip: string } {
  if (unit === 'mi') return SPOT_FLAGS.find((f) => f.id === 'miles')!;
  const km = distanceText(SPOT_MILES, 'km');
  return { label: `${km.replace(' km', '+ km')} since last game`, tip: `${km} or more (${SPOT_MILES.toLocaleString('en-US')} miles) from the last game's arena (straight line)` };
}
/** The filters as they read in the distance unit chosen. */
export const spotFlags = (unit: DistanceUnit) => SPOT_FLAGS.map((f) => ({ ...f, ...(f.id === 'miles' ? milesFlag(unit) : {}) }));

/** A flag said in a few words for one row, for the next-7-days list: "2nd night", "4 days rest", "road trip 4/6". */
export function flagPhrase(r: SpotRow, f: SpotFlag, unit: DistanceUnit = 'mi'): string {
  switch (f) {
    case 'b2b2':
      return '2nd night';
    case 'rest':
      return `${daysText(r.rest!)} rest`;
    case 'edge':
      return `rest edge ${edgeText(r.edge!)}`;
    case 'road':
      return `road trip ${r.run!.index + 1}/${r.run!.run.games.length}`;
    case 'stretch':
      return `${r.stretch!.games}in${r.stretch!.days}`;
    case 'miles':
      return distanceText(r.miles!, unit);
  }
}

/** "SAS 2nd night (SAS @ TOR)": a row with its flags (only `only` when given), or undefined when it has none of them. */
export function spotLine(r: SpotRow, only?: SpotFlag, unit: DistanceUnit = 'mi'): string | undefined {
  const flags = SPOT_FLAGS.map((f) => f.id).filter((f) => r.flags.has(f) && (!only || f === only));
  if (!flags.length) return undefined;
  return `${r.tricode} ${flags.map((f) => flagPhrase(r, f, unit)).join(', ')} (${matchupText(r.game)})`;
}
