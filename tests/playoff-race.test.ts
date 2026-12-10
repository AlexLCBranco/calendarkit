// CK-53: Standings › Playoff race — games from each line, who is in each race, the race games, and the tie-breakers'
// order and example, against fixed tables.

import { describe, expect, it } from 'vitest';
import { computeStandings, MULTI_TEAM_ORDER, TWO_TEAM_ORDER, type SeededTeam, type Standings } from '../src/data/standings';
import { conferenceRace, gapText, lineGap, RACE_GAP, tieExample, TIE_MANY, TIE_STEPS, TIE_WORDS, zoneOf } from '../src/data/playoffRace';
import { TEAMS } from '../src/data/teams';
import { game } from './synthetic';

const ID = Object.fromEntries(TEAMS.map((t) => [t.tricode, t.id])) as Record<string, number>;
const WEST = TEAMS.filter((t) => t.conference === 'West');
const RECORDS: [number, number][] = [[20, 5], [18, 7], [17, 8], [16, 9], [15, 10], [14, 11], [13, 12], [12, 12], [11, 14], [10, 15], [9, 15], [8, 17], [6, 19], [5, 20], [3, 22]];
/** A fixed West table: seed n has RECORDS[n - 1]; only what the race reads. */
const table: SeededTeam[] = RECORDS.map(([w, l], i) => ({ teamId: WEST[i]!.id, tricode: WEST[i]!.tricode, conference: 'West', seed: i + 1, w, l }) as SeededTeam);
const bySeed = (n: number) => table[n - 1]!;
const later = (date: string, home: SeededTeam, away: SeededTeam) => game({ date, utc: `${date}T00:30:00Z`, home: home.teamId, away: away.teamId });

describe('games from each line', () => {
  it('above the line against the first team below it, below against the last team above', () => {
    const gaps = table.map((t) => [lineGap(table, t, 'playoffs'), lineGap(table, t, 'playin')]);
    expect(gaps[0]).toEqual([7, 10.5]); // 20-5 vs 13-12 (7th), vs 9-15 (11th)
    expect(gaps[5]).toEqual([1, 4.5]); // 6th 14-11
    expect(gaps[6]).toEqual([-1, 3.5]); // 7th 13-12: 1 behind 6th
    expect(gaps[7]).toEqual([-1.5, 3]); // 12-12
    expect(gaps[9]).toEqual([-4, 0.5]); // 10th 10-15 vs 11th 9-15
    expect(gaps[10]).toEqual([-4.5, -0.5]); // 11th
    expect(gaps[13]).toEqual([-9, -5]); // 5-20
  });
  it('in words', () => {
    expect([gapText(7), gapText(2.5), gapText(0.5), gapText(0), gapText(-1), gapText(-0.5), gapText(-3.5)]).toEqual(['7 ahead', '2½ ahead', '½ ahead', 'level', '1 behind', '½ behind', '3½ behind']);
  });
  it('the lines: 1–6 straight in, 7–10 play-in, 11–15 out', () => {
    expect(table.map((t) => zoneOf(t.seed))).toEqual([...Array(6).fill('playoffs'), ...Array(4).fill('playin'), ...Array(5).fill('out')]);
  });
});

describe('who is in each race, and the race games', () => {
  const games = [
    later('2026-12-20', bySeed(9), bySeed(4)), // both in the playoffs race
    later('2026-12-21', bySeed(1), bySeed(9)), // 1st: in no race
    later('2026-12-22', bySeed(9), bySeed(12)), // both in the play-in race
    later('2026-12-23', bySeed(4), bySeed(12)), // 4th only playoffs, 12th only play-in: not a race game
    later('2026-12-24', bySeed(9), bySeed(5)),
  ];
  const race = conferenceRace(table, games);
  const of = (n: number) => race[n - 1]!;
  it(`within ${RACE_GAP} games of a line, either side`, () => {
    expect(race.filter((r) => r.races.includes('playoffs')).map((r) => r.team.seed)).toEqual([4, 5, 6, 7, 8, 9]);
    expect(race.filter((r) => r.races.includes('playin')).map((r) => r.team.seed)).toEqual([8, 9, 10, 11, 12]);
    expect(of(1).races).toEqual([]);
    expect(of(9).races).toEqual(['playoffs', 'playin']);
  });
  it('race games: against a team in a race this team is in too', () => {
    expect(of(9).raceGames.map((g) => g.dateEt)).toEqual(['2026-12-20', '2026-12-22', '2026-12-24']);
    expect(of(4).raceGames.map((g) => g.dateEt)).toEqual(['2026-12-20']);
    expect(of(12).raceGames.map((g) => g.dateEt)).toEqual(['2026-12-22']);
    expect(of(1).raceGames).toEqual([]);
  });
  it('games left and the next three', () => {
    expect(of(9).left).toBe(4);
    expect(of(9).next.map((g) => g.dateEt)).toEqual(['2026-12-20', '2026-12-21', '2026-12-22']);
    expect(of(15).next).toEqual([]);
  });
});

describe('tie-breakers', () => {
  it('the steps are the engine’s order for two teams, in plain words', () => {
    expect(TIE_STEPS).toEqual(TWO_TEAM_ORDER.map((c) => TIE_WORDS[c]));
    expect(TIE_STEPS[0]).toBe('Who won more of the games between the two teams.');
    expect(TIE_STEPS[TIE_STEPS.length - 1]).toBe('Who scored more points than it let in, over all its games.');
  });
  it('the note for three or more follows the engine’s order too', () => {
    expect(MULTI_TEAM_ORDER.slice(0, 2)).toEqual(['division-winner', 'h2h']);
    const rest = MULTI_TEAM_ORDER.slice(2).map((c) => TWO_TEAM_ORDER.indexOf(c) + 1);
    expect(TIE_MANY).toContain(`first in its division goes first, then the games among them, then steps ${rest.slice(0, -1).join(', ')} and ${rest[rest.length - 1]}.`);
  });
  it('a real tie from the table: two level teams, the step that splits them', () => {
    let d = 0;
    const fin = (winner: string, loser: string) => {
      const date = new Date(Date.UTC(2026, 9, 20) + 2 * 86_400_000 * d++).toISOString().slice(0, 10);
      return game({ date, utc: `${date}T23:30:00Z`, home: ID[winner], away: ID[loser], final: [100, 110] });
    };
    // DEN and LAL both 1-1; DEN beat LAL
    const s = computeStandings([fin('DEN', 'LAL'), fin('BOS', 'DEN'), fin('LAL', 'NYK')]);
    const ex = tieExample(s)!;
    expect(ex.teams.map((t) => t.tricode)).toEqual(['DEN', 'LAL']);
    expect(ex).toMatchObject({ conference: 'West', record: '1-1', criterion: 'h2h', step: 1 });
    expect(ex.text).toBe('DEN and LAL are level at 1-1. DEN goes first on step 1, who won more games between them: DEN 1-0, LAL 0-1.');
  });
  it('none when no two teams are level', () => {
    const lone = (conf: SeededTeam[]) => conf.map((t) => ({ ...t, tie: undefined }));
    const s = { West: lone(table), East: lone(table), games: 0 } as Standings;
    expect(tieExample(s)).toBeUndefined();
  });
});
