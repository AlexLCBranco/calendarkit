// CK-45: the play-in and the playoff bracket from a standings table, on the recorded feed of 2026-11-05.

import { describe, expect, it } from 'vitest';
import feed from './fixtures/standings-feed-2026-11-05.json';
import { leagueStandings } from '../src/data/standings';
import { buildCalendarData } from '../src/data/model';
import { parseSchedule } from '../src/shared/nba-schedule/parse';
import { FIRST_ROUND, pickWinner, playoffPicture, PLAYOFF_KEYS, type PlayoffKey, type PlayoffPicks } from '../src/data/playoffPicture';

const data = buildCalendarData(parseSchedule(feed));
const st = leagueStandings(data);
const CONFS = ['West', 'East'] as const;
const id = (c: 'West' | 'East', seed: number) => st[c][seed - 1]!.teamId;
const picks = (o: Partial<Record<PlayoffKey, number>>): PlayoffPicks => new Map(Object.entries(o) as [PlayoffKey, number][]);
const pair = (p: ReturnType<typeof playoffPicture>, k: PlayoffKey) => [p.matches[k].a?.teamId, p.matches[k].b?.teamId];

describe('seeds and play-in pairings match the standings', () => {
  const p = playoffPicture(st);
  it('seeds 1–6 are in, 7 and 8 wait for the play-in', () => {
    for (const c of CONFS) {
      expect(p.seeds[c].slice(0, 6).map((s) => [s!.teamId, s!.seed])).toEqual(st[c].slice(0, 6).map((t) => [t.teamId, t.seed]));
      expect(p.seeds[c].slice(6)).toEqual([undefined, undefined]);
    }
  });
  it('7 v 8 and 9 v 10, the higher seed at home; the last game waits', () => {
    for (const c of CONFS) {
      expect(pair(p, `PI-${c}-78`)).toEqual([id(c, 7), id(c, 8)]);
      expect(pair(p, `PI-${c}-910`)).toEqual([id(c, 9), id(c, 10)]);
      expect(p.matches[`PI-${c}-78`].home).toBe(id(c, 7));
      expect(p.matches[`PI-${c}-910`].home).toBe(id(c, 9));
      expect(pair(p, `PI-${c}-8`)).toEqual([undefined, undefined]);
    }
  });
  it('the first round: 1 v 8, 4 v 5, 3 v 6, 2 v 7 — 4 v 5 and 3 v 6 known at once', () => {
    expect(FIRST_ROUND).toEqual([[1, 8], [4, 5], [3, 6], [2, 7]]);
    for (const c of CONFS) {
      expect(pair(p, `R1-${c}-1`)).toEqual([id(c, 1), undefined]);
      expect(pair(p, `R1-${c}-2`)).toEqual([id(c, 4), id(c, 5)]);
      expect(pair(p, `R1-${c}-3`)).toEqual([id(c, 3), id(c, 6)]);
      expect(pair(p, `R1-${c}-4`)).toEqual([id(c, 2), undefined]);
      expect(p.matches[`R1-${c}-2`].home).toBe(id(c, 4));
    }
    expect(Object.keys(p.matches).sort()).toEqual([...PLAYOFF_KEYS].sort());
  });
});

describe('each play-in outcome puts the right teams at 7 and 8', () => {
  const c = 'West';
  // [winner of 7 v 8, winner of 9 v 10, winner of the last game] as table places → the 7th seed, the 8th, the two out
  const cases: [number, number, number, number, number, number[]][] = [
    [7, 9, 8, 7, 8, [10, 9]],
    [7, 9, 9, 7, 9, [10, 8]],
    [7, 10, 8, 7, 8, [9, 10]],
    [7, 10, 10, 7, 10, [9, 8]],
    [8, 9, 7, 8, 7, [10, 9]],
    [8, 9, 9, 8, 9, [10, 7]],
    [8, 10, 7, 8, 7, [9, 10]],
    [8, 10, 10, 8, 10, [9, 7]],
  ];
  for (const [w78, w910, wLast, seventh, eighth, out] of cases)
    it(`${w78} beats ${w78 === 7 ? 8 : 7}, ${w910} beats ${w910 === 9 ? 10 : 9}, ${wLast} wins the last game → 7th: ${seventh}, 8th: ${eighth}`, () => {
      const p = playoffPicture(st, picks({ 'PI-West-78': id(c, w78), 'PI-West-910': id(c, w910), 'PI-West-8': id(c, wLast) }));
      // the last game: the loser of 7 v 8 (at home) against the winner of 9 v 10
      const loser78 = id(c, w78 === 7 ? 8 : 7);
      expect(pair(p, 'PI-West-8')).toEqual([loser78, id(c, w910)]);
      expect(p.matches['PI-West-8'].home).toBe(loser78);
      expect(p.seeds.West[6]).toMatchObject({ teamId: id(c, seventh), seed: 7 });
      expect(p.seeds.West[7]).toMatchObject({ teamId: id(c, eighth), seed: 8 });
      expect(p.out.West).toEqual(out.map((n) => id(c, n)));
      expect(pair(p, 'R1-West-1')).toEqual([id(c, 1), id(c, eighth)]);
      expect(pair(p, 'R1-West-4')).toEqual([id(c, 2), id(c, seventh)]);
      // the East is untouched
      expect(p.seeds.East.slice(6)).toEqual([undefined, undefined]);
    });
});

describe('picks', () => {
  /** Every game to the higher seed (the Finals: West), in order. */
  const chalk = () => {
    let p: PlayoffPicks = new Map();
    for (const k of PLAYOFF_KEYS) p = pickWinner(st, p, k, playoffPicture(st, p).matches[k].a!.teamId);
    return p;
  };
  it('a full bracket has a champion; home court is the higher seed, the better record in the Finals', () => {
    const p = playoffPicture(st, chalk());
    expect(p.picks.size).toBe(PLAYOFF_KEYS.length);
    expect(p.champion).toBe(id('West', 1));
    expect(pair(p, 'CF-East')).toEqual([id('East', 1), id('East', 3)]);
    expect(pair(p, 'F')).toEqual([id('West', 1), id('East', 1)]);
    for (const k of PLAYOFF_KEYS.filter((x) => x !== 'F')) expect(p.matches[k].home).toBe(p.matches[k].a!.seed < p.matches[k].b!.seed ? p.matches[k].a!.teamId : p.matches[k].b!.teamId);
    const [w, e] = [st.West[0]!, st.East[0]!];
    expect(p.matches.F.home).toBe(w.pct === e.pct ? undefined : w.pct > e.pct ? w.teamId : e.teamId);
  });
  it('a second click takes the pick back', () => {
    const one = pickWinner(st, new Map(), 'R1-East-2', id('East', 5));
    expect([...one]).toEqual([['R1-East-2', id('East', 5)]]);
    expect(pickWinner(st, one, 'R1-East-2', id('East', 5)).size).toBe(0);
    // the other team instead: the pick changes
    expect([...pickWinner(st, one, 'R1-East-2', id('East', 4))]).toEqual([['R1-East-2', id('East', 4)]]);
  });
  it('clearing an early pick clears the picks that depended on it, and only those', () => {
    const full = chalk();
    // take back West's 1 v 8: the 1st seed's later wins go, the rest stays
    const cleared = pickWinner(st, full, 'R1-West-1', id('West', 1));
    const gone: PlayoffKey[] = ['R1-West-1', 'R2-West-1', 'CF-West', 'F'];
    expect([...cleared.keys()].sort()).toEqual(PLAYOFF_KEYS.filter((k) => !gone.includes(k)).sort());
    expect(playoffPicture(st, cleared).champion).toBeUndefined();
    // the other 7 v 8 winner: the old 7th seed's place in 2 v 7 is the new one's; the last play-in game is new, so the
    // 8th seed and 1 v 8 are open again
    const flipped = pickWinner(st, full, 'PI-East-78', id('East', 8));
    const p = playoffPicture(st, flipped);
    expect(pair(p, 'R1-East-4')).toEqual([id('East', 2), id('East', 8)]);
    expect(pair(p, 'PI-East-8')).toEqual([id('East', 7), id('East', 9)]);
    // the last game's pick was the team that now won 7 v 8: gone, and with it everything after 1 v 8
    for (const k of ['PI-East-8', 'R1-East-1', 'R2-East-1', 'CF-East', 'F'] as const) expect(flipped.has(k)).toBe(false);
    expect(flipped.get('R1-East-4')).toBe(id('East', 2));
    for (const k of ['PI-West-78', 'R1-West-1', 'CF-West'] as const) expect(flipped.get(k)).toBe(full.get(k));
  });
  it('a pick for a team not in the game is dropped', () => {
    expect(playoffPicture(st, picks({ 'R1-West-2': id('West', 1), 'CF-East': id('East', 1) })).picks.size).toBe(0);
  });
});
