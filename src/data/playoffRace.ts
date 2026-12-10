// Standings › Playoff race: each conference's table read against its two lines — after 6th "Straight to the
// playoffs", after 10th "Last play-in spot" — with how many games every team is from each line, and which teams are
// close enough to one to be in its race. Pure: a standings table (today's or a past date's) and the schedule as of it.
//
// Games from a line: the usual "games behind", (wins gap + losses gap) / 2, against the team just across the line — a
// team above it against the first team below (how far ahead), a team below against the last team above (how far
// behind). 0 is level on games: the tie-breakers decide the side. A team that has played fewer games can be above a
// line on win % and still show half a game behind: that is what the games say.
//
// In the race for a line: at most RACE_GAP games from it, either side. A team's race games are its regular-season games
// still to play against a team in the race for a line it is in the race for too: the games that move both.

import type { ScheduleGame } from '../shared/nba-schedule/parse';
import { cellGames, PLAY_IN_SEEDS, PLAYOFF_SEEDS, TWO_TEAM_ORDER, fmtRec, type Criterion, type SeededTeam, type Standings } from './standings';
import type { Conference } from './teams';

/** How many games from a line a team can be and still be in its race. */
export const RACE_GAP = 3;
/** How many results and games to come a row shows. */
export const RACE_LAST = 5;
export const RACE_NEXT = 3;

export type RaceLine = 'playoffs' | 'playin';
export const RACE_LINES: readonly RaceLine[] = ['playoffs', 'playin'];
/** The last seed above each line. */
export const LINE_SEED: Record<RaceLine, number> = { playoffs: PLAYOFF_SEEDS, playin: PLAY_IN_SEEDS };
export const LINE_TEXT: Record<RaceLine, string> = { playoffs: 'Straight to the playoffs', playin: 'Last play-in spot' };

export type RaceZone = 'playoffs' | 'playin' | 'out';

export interface RaceTeam {
  team: SeededTeam;
  /** Games from each line: > 0 ahead (above it), < 0 behind, 0 level. */
  gaps: Record<RaceLine, number>;
  /** The lines it is within RACE_GAP games of. */
  races: RaceLine[];
  zone: RaceZone;
  /** Its last RACE_LAST results, oldest first. */
  last: ScheduleGame[];
  /** Its next RACE_NEXT regular-season games. */
  next: ScheduleGame[];
  /** Regular-season games left. */
  left: number;
  /** Its games still to play against teams in the same race (the ones that count double), in date order. */
  raceGames: ScheduleGame[];
}

/** Games between two records: how far `a` is ahead of `b` (negative: behind). */
export const gamesApart = (a: { w: number; l: number }, b: { w: number; l: number }) => (a.w - b.w + (b.l - a.l)) / 2;

/** How many games `t` is from a line of its conference table (seed order): > 0 above it, < 0 below. */
export function lineGap(conf: readonly SeededTeam[], t: SeededTeam, line: RaceLine): number {
  const n = LINE_SEED[line];
  return t.seed <= n ? gamesApart(t, conf[n]!) : -gamesApart(conf[n - 1]!, t);
}

export const zoneOf = (seed: number): RaceZone => (seed <= PLAYOFF_SEEDS ? 'playoffs' : seed <= PLAY_IN_SEEDS ? 'playin' : 'out');

/** One conference's race, in seed order. `games`: the schedule as of the table (gamesAsOf on a past date). */
export function conferenceRace(conf: readonly SeededTeam[], games: readonly ScheduleGame[]): RaceTeam[] {
  const rows = conf.map((team) => {
    const gaps = { playoffs: lineGap(conf, team, 'playoffs'), playin: lineGap(conf, team, 'playin') };
    const left = cellGames(games, team.teamId, 'left');
    return {
      team,
      gaps,
      races: RACE_LINES.filter((l) => Math.abs(gaps[l]) <= RACE_GAP),
      zone: zoneOf(team.seed),
      last: cellGames(games, team.teamId, 'wl'),
      next: left.slice(0, RACE_NEXT),
      left: left.length,
      raceGames: left,
    };
  });
  const races = new Map(rows.map((r) => [r.team.teamId, r.races]));
  for (const r of rows) {
    const mine = r.races;
    r.raceGames = mine.length
      ? r.raceGames.filter((g) => {
          const opp = g.homeTeam.teamId === r.team.teamId ? g.awayTeam.teamId : g.homeTeam.teamId;
          return races.get(opp)?.some((l) => mine.includes(l)) ?? false;
        })
      : [];
  }
  return rows;
}

export function playoffRace(standings: Standings, games: readonly ScheduleGame[]): Record<Conference, RaceTeam[]> {
  return { West: conferenceRace(standings.West, games), East: conferenceRace(standings.East, games) };
}

/** "2½ ahead", "1 behind", "level". */
export function gapText(n: number): string {
  if (n === 0) return 'level';
  const a = Math.abs(n);
  const whole = Math.floor(a);
  const num = a % 1 ? `${whole || ''}½` : `${whole}`;
  return `${num} ${n > 0 ? 'ahead' : 'behind'}`;
}

/** The tie-breakers in plain words, in the NBA's order for two teams (TWO_TEAM_ORDER). */
export const TIE_WORDS: Record<Criterion, string> = {
  h2h: 'Who won more of the games between the two teams.',
  'division-winner': 'A team that is first in its division goes ahead.',
  division: 'Only if both are in the same division: who did better against that division.',
  conference: 'Who did better against teams of its own conference.',
  'eligible-own': 'Who did better against the top 10 teams of its own conference.',
  'eligible-other': 'Who did better against the top 10 teams of the other conference.',
  'point-diff': 'Who scored more points than it let in, over all its games.',
};
/** The same steps, as a few words inside a sentence. */
const TIE_SHORT: Record<Criterion, string> = {
  h2h: 'who won more games between them',
  'division-winner': 'being first in its division',
  division: 'its record against its division',
  conference: 'its record against its conference',
  'eligible-own': 'its record against the top 10 of its conference',
  'eligible-other': 'its record against the top 10 of the other conference',
  'point-diff': 'points scored minus points let in',
};
export const TIE_STEPS: readonly string[] = TWO_TEAM_ORDER.map((c) => TIE_WORDS[c]);
export const TIE_DRAW = 'Still level after all that? The NBA draws lots.';
export const TIE_MANY = `Three or more teams level: first in its division goes first, then the games among them, then steps 3, 4, 5 and 7.`;

export interface TieExample {
  conference: Conference;
  /** The level teams, in the order the tie-breakers put them. */
  teams: SeededTeam[];
  /** The record they share, "18-5" (the first team's: same win %). */
  record: string;
  /** The step that split them; none: a drawing. */
  criterion?: Criterion;
  /** Its number in the list shown (two teams), else undefined. */
  step?: number;
  /** "HOU and LAL are level at 18-5. HOU goes first on step 1, who won more games between them: HOU 1-0, LAL 0-1." */
  text: string;
}

const listWords = (xs: string[]) => (xs.length < 3 ? xs.join(' and ') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);

/**
 * A real tie from the table to explain the steps with: two teams level on win % if there is any (else a bigger tie),
 * the one nearest a line first. None when no two teams are level.
 */
export function tieExample(standings: Standings): TieExample | undefined {
  const groups: { conference: Conference; teams: SeededTeam[] }[] = [];
  for (const conference of ['West', 'East'] as const) {
    const seen = new Set<string>();
    for (const t of standings[conference]) {
      if (!t.tie) continue;
      const key = t.tie.tiedWith.join(',');
      if (seen.has(key)) continue;
      seen.add(key);
      groups.push({ conference, teams: standings[conference].filter((x) => t.tie!.tiedWith.includes(x.tricode)) });
    }
  }
  if (!groups.length) return undefined;
  const distance = (ts: SeededTeam[]) => Math.min(...ts.flatMap((t) => [Math.abs(t.seed - (PLAYOFF_SEEDS + 0.5)), Math.abs(t.seed - (PLAY_IN_SEEDS + 0.5))]));
  groups.sort((a, b) => Number(a.teams.length !== 2) - Number(b.teams.length !== 2) || distance(a.teams) - distance(b.teams));
  const { conference, teams } = groups[0]!;
  const first = teams[0]!;
  const record = fmtRec(first);
  const names = listWords(teams.map((t) => t.tricode));
  const lead = `${names} are level at ${record}.`;
  const criterion = first.tie!.steps[0]?.criterion;
  if (!criterion) return { conference, teams, record, text: `${lead} Nothing splits them: the NBA would draw lots (shown A–Z).` };
  const step = teams.length === 2 ? TWO_TEAM_ORDER.indexOf(criterion) + 1 : undefined;
  const values = teams.map((t) => `${t.tricode} ${t.tie!.steps[0]!.value}`).join(', ');
  const on = step ? `on step ${step}, ${TIE_SHORT[criterion]}` : `on ${TIE_SHORT[criterion]}`;
  return { conference, teams, record, criterion, step, text: `${lead} ${first.tricode} goes first ${on}: ${values}.` };
}

