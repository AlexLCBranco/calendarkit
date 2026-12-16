// CK-99: the standings simulator — picks change records and order (with the tie-breaks), quick fill, a drag changes the
// order only, and Standings' scenarios keep picks and order (old bracket-only scenarios read back the same).
import { describe, expect, it } from 'vitest';
import { computeStandings, fmtRec, type Standings } from '../src/data/standings';
import { applyOrder, fillBetterRecord, gamesLeft, moveTeam, NO_SIM, orderedConfs, pickGame, seasonOn, simStandings, simulated } from '../src/data/standingsSim';
import { playoffCodec, readScenarios, saveAs, standingsCodec, writeScenarios, type StandingsScenario } from '../src/data/scenarios';
import type { PlayoffKey, PlayoffPicks } from '../src/data/playoffPicture';
import { game, TEAM } from './synthetic';

const { BOS, NYK, DEN, MIA } = TEAM;
// played: BOS beat NYK at home 110-100. Left: NYK @ DEN, BOS @ DEN, MIA @ BOS
const played = game({ date: '2026-11-01', utc: '2026-11-01T23:30:00Z', home: BOS, away: NYK, final: [100, 110] });
const g1 = game({ date: '2026-12-20', utc: '2026-12-20T23:30:00Z', home: DEN, away: NYK });
const g2 = game({ date: '2026-12-21', utc: '2026-12-21T23:30:00Z', home: DEN, away: BOS });
const g3 = game({ date: '2026-12-22', utc: '2026-12-22T23:30:00Z', home: BOS, away: MIA });
const games = [g3, played, g1, g2];
const line = (s: Standings, id: number) => [...s.West, ...s.East].find((t) => t.teamId === id)!;
const eastOrder = (s: Standings) => s.East.map((t) => t.tricode);

describe('standings simulator', () => {
  it('lists the games left in order; the season is on while one is left', () => {
    expect(gamesLeft(games).map((g) => g.gameId)).toEqual([g1.gameId, g2.gameId, g3.gameId]);
    expect(seasonOn(games)).toBe(true);
    expect(seasonOn([played])).toBe(false);
  });

  it('picks change records, GB and the order, with the tie-breaks; never the points, games or "through"', () => {
    const real = computeStandings(games);
    expect(fmtRec(line(real, BOS))).toBe('1-0');
    expect(fmtRec(line(real, NYK))).toBe('0-1');
    // NYK wins at DEN, BOS loses at DEN: both 1-1, BOS ahead on head-to-head
    let picks = pickGame(new Map(), g1.gameId, NYK);
    picks = pickGame(picks, g2.gameId, DEN);
    const s = simStandings(games, { games: picks, order: {} });
    const bos = line(s, BOS);
    const nyk = line(s, NYK);
    expect([fmtRec(bos), fmtRec(nyk), fmtRec(line(s, DEN))]).toEqual(['1-1', '1-1', '1-1']);
    expect(bos.seed).toBeLessThan(nyk.seed);
    expect(bos.tie?.steps[0]?.criterion).toBe('h2h');
    expect(fmtRec(bos.road)).toBe('0-1');
    expect(nyk.streak).toBe('W1');
    // a pick has no score
    expect([bos.pf, bos.pa, bos.ppg]).toEqual([110, 100, 110]);
    expect(s.games).toBe(1);
    expect(s.through).toBe('2026-11-01');
    expect(bos.left.total).toBe(1);
    // NYK over BOS when NYK also wins the other way
    const s2 = simStandings(games, { games: pickGame(picks, g3.gameId, MIA), order: {} });
    expect(eastOrder(s2).indexOf('NYK')).toBeLessThan(eastOrder(s2).indexOf('BOS'));
    // a click on the picked team again clears it
    expect(pickGame(picks, g1.gameId, NYK).has(g1.gameId)).toBe(false);
  });

  it('quick fill: better record wins, level records go to the home team, picks already made stay', () => {
    const left = gamesLeft(games);
    const s = computeStandings(games);
    const filled = fillBetterRecord(left, new Map([[g2.gameId, BOS]]), s);
    // NYK 0-1 at DEN 0-0: DEN better; BOS kept; MIA 0-0 at BOS 1-0: BOS
    expect([filled.get(g1.gameId), filled.get(g2.gameId), filled.get(g3.gameId)]).toEqual([DEN, BOS, BOS]);
    // level records: the home team
    const level = fillBetterRecord(left, new Map(), computeStandings([]));
    expect(level.get(g1.gameId)).toBe(DEN);
  });

  it('a drag changes the order only: records and GB stay, places follow, the picks still count', () => {
    const picks = pickGame(new Map(), g1.gameId, NYK);
    const base = simStandings(games, { games: picks, order: {} });
    const from = base.East.findIndex((t) => t.teamId === NYK);
    const order = { East: moveTeam(base.East, from, 0) };
    const s = simStandings(games, { games: picks, order });
    expect(s.East[0]!.teamId).toBe(NYK);
    expect(s.East[0]!.seed).toBe(1);
    expect(fmtRec(s.East[0]!)).toBe('1-1');
    expect(fmtRec(line(s, BOS))).toBe('1-0');
    expect(line(s, BOS).gb).toBe(0);
    expect(s.East[0]!.gb).toBe(line(base, NYK).gb);
    expect(s.West).toEqual(base.West);
    expect(orderedConfs(s, order)).toEqual(['East']);
    // an order that doesn't fit the conference is ignored
    expect(applyOrder(base, { East: [NYK, BOS] }).East).toBe(base.East);
    expect(simulated(NO_SIM)).toBe(false);
    expect(simulated({ games: new Map(), order })).toBe(true);
  });

  it("scenarios keep the bracket, the game picks and the order; bracket-only scenarios read back as before", () => {
    const bracket: PlayoffPicks = new Map<PlayoffKey, number>([['PI-West-78', 1610612759]]);
    const x: StandingsScenario = { bracket, sim: { games: new Map([[g1.gameId, NYK]]), order: { East: [NYK, BOS] } } };
    const text = writeScenarios(null, 'playoff', saveAs({ saved: [] }, 'Sim', x), standingsCodec);
    const back = readScenarios(text, 'playoff', standingsCodec).saved[0]!.picks;
    expect(back.bracket).toEqual(bracket);
    expect(back.sim.games).toEqual(x.sim.games);
    expect(back.sim.order).toEqual(x.sim.order);
    // a CK-46 scenario (bracket only) reads back, and is written the same way
    const old = writeScenarios(null, 'playoff', saveAs({ saved: [] }, 'Old', bracket), playoffCodec);
    const read = readScenarios(old, 'playoff', standingsCodec).saved[0]!.picks;
    expect(read.bracket).toEqual(bracket);
    expect(simulated(read.sim)).toBe(false);
    expect(writeScenarios(null, 'playoff', saveAs({ saved: [] }, 'Old', read), standingsCodec)).toBe(old);
    expect(standingsCodec.fromJson({ bracket: {}, games: { bad: NYK }, order: {} })).toBeUndefined();
  });
});
