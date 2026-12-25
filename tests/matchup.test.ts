// CK-62: the matchup view's days (the game's day, 7 before, 6 after) and the days the two teams share.
import { describe, expect, it } from 'vitest';
import { matchupDays, matchupFrom, matchupTeams, meetings, sharedDays, situationFacts, MATCHUP_DAYS } from '../src/data/matchup';
import { addDays, teamGames } from '../src/data/model';
import { TEAMS } from '../src/data/teams';
import { data } from './feed';

const id = (tri: string) => TEAMS.find((t) => t.tricode === tri)!.id;

describe('matchup days', () => {
  it('14 days: the game day is the 8th, 7 days before it and 6 after', () => {
    const days = matchupDays(matchupFrom('2026-12-13'));
    expect(days).toHaveLength(MATCHUP_DAYS);
    expect(days[0]).toBe('2026-12-06');
    expect(days[7]).toBe('2026-12-13');
    expect(days.at(-1)).toBe('2026-12-19');
  });

  it('crosses a month and a year', () => {
    const days = matchupDays(matchupFrom('2027-01-03'));
    expect(days[0]).toBe('2026-12-27');
    expect(days).toContain('2026-12-31');
    expect(days).toContain('2027-01-01');
    expect(days.at(-1)).toBe('2027-01-09');
  });

  it('the away team first', () => {
    const g = data.games.find((x) => x.gameType === 'regular')!;
    expect(matchupTeams(g)).toEqual([g.awayTeam.teamId, g.homeTeam.teamId]);
  });
});

describe('days two teams share', () => {
  const BOS = id('BOS');
  const NYK = id('NYK');
  const game = teamGames(data, BOS).find((g) => g.homeTeam.teamId === NYK || g.awayTeam.teamId === NYK)!;
  const days = matchupDays(matchupFrom(game.dateEt));

  it('their meeting is one of their meetings in the 14 days, and every meeting is a game between them', () => {
    const m = meetings(data, BOS, NYK, days);
    expect(m.get(game.dateEt)?.gameId).toBe(game.gameId);
    for (const [d, g] of m) {
      expect(days).toContain(d);
      expect([g.homeTeam.teamId, g.awayTeam.teamId].sort()).toEqual([BOS, NYK].sort());
    }
  });

  it('a day is shared exactly when both teams play on it', () => {
    const shared = sharedDays(data, BOS, NYK, days);
    const plays = (t: number, d: string) => teamGames(data, t).some((g) => g.dateEt === d);
    for (const d of days) expect(shared.includes(d)).toBe(plays(BOS, d) && plays(NYK, d));
    expect(shared).toContain(game.dateEt);
  });

  it('a team that rests every day of the window shares none', () => {
    const before = addDays(teamGames(data, BOS)[0]!.dateEt, -30);
    expect(sharedDays(data, BOS, NYK, matchupDays(before))).toEqual([]);
  });
});

describe('situationFacts (CK-155): a team’s night in plain facts', () => {
  const BOS = id('BOS');
  const games = teamGames(data, BOS);
  const facts = (g: (typeof games)[number]) => situationFacts(data, g, BOS);
  const at = (i: number) => Date.parse(games[i]!.dateEt) / 86_400_000;

  it('rest is the difference of the game dates; a back-to-back is said by its night; the first game has no rest', () => {
    expect(facts(games[0]!)[0]).toBe('first game of the season');
    for (let i = 1; i < games.length; i++) {
      const days = at(i) - at(i - 1);
      expect(facts(games[i]!)[0], games[i]!.dateEt).toBe(days === 1 ? '2nd night of a back-to-back' : `${days} days rest`);
      expect(facts(games[i - 1]!).includes('1st night of a back-to-back'), games[i - 1]!.dateEt).toBe(days === 1);
    }
  });

  it('the place in a road trip or homestand, else where the team plays; the stretch when there is one', () => {
    const all = games.flatMap(facts);
    expect(all.some((f) => /^road game \d of \d+$/.test(f))).toBe(true);
    expect(all.some((f) => /^home game \d of \d+$/.test(f))).toBe(true);
    expect(all.some((f) => /^\d(st|nd|rd|th) of \d games in \d+ days$/.test(f))).toBe(true);
    for (const g of games) {
      const where = facts(g).filter((f) => /^(road|home) game|^neutral court/.test(f));
      expect(where, g.dateEt).toHaveLength(1);
      expect(where[0]!.startsWith(g.isNeutral ? 'neutral' : g.homeTeam.teamId === BOS ? 'home' : 'road'), g.dateEt).toBe(true);
    }
  });
});
