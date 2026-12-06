// CK-44: Standings on a past date and the places-moved arrows, on the recorded feed of 2026-11-05 (games through Nov 4).

import { describe, expect, it } from 'vitest';
import feed from './fixtures/standings-feed-2026-11-05.json';
import { cellGames, computeStandings, countsInStandings, gamesAsOf, leagueStandings, placesMoved, standingsDates, standingsOn, MOVE_DAYS, type SeededTeam } from '../src/data/standings';
import { buildCalendarData } from '../src/data/model';
import { parseSchedule } from '../src/shared/nba-schedule/parse';

const data = buildCalendarData(parseSchedule(feed));
const range = standingsDates(data)!;
const day = (d: string, n: number) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
/**
 * A line without what depends on the games still to come: the games left, and the 1st nights of back-to-backs (a 1st
 * night already played counts on the date, though its 2nd night is only on the schedule).
 */
const played = (t: SeededTeam) => ({ ...t, left: undefined, b2bFirst: undefined });

describe('standings on a past date', () => {
  const date = day(range.last, -5);

  it('equals a table built from only the games finished by then', () => {
    const only = computeStandings(data.games.filter((g) => countsInStandings(g) && g.dateEt <= date));
    const s = standingsOn(data, date).standings;
    expect(only.games).toBeGreaterThan(0);
    expect(only.games).toBeLessThan(leagueStandings(data).games);
    expect(s.games).toBe(only.games);
    expect(s.through).toBe(only.through);
    for (const conf of ['West', 'East'] as const) expect(s[conf].map(played)).toEqual(only[conf].map(played));
  });

  it('games after the date are games left, in the numbers and in the cells’ lists', () => {
    const { standings, games } = standingsOn(data, date);
    const today = leagueStandings(data);
    for (const conf of ['West', 'East'] as const)
      for (const t of standings[conf]) {
        const now = today[conf].find((x) => x.teamId === t.teamId)!;
        // every game played since then was still to play
        expect(t.left.total - now.left.total).toBe(now.w + now.l - t.w - t.l);
        expect(cellGames(games, t.teamId, 'left')).toHaveLength(t.left.total);
        expect(cellGames(games, t.teamId, 'wl').every((g) => g.dateEt <= date && g.status === 'final')).toBe(true);
      }
    expect(gamesAsOf(data.games, date).some((g) => g.dateEt > date && g.status === 'final')).toBe(false);
  });

  it('the last date is today’s table, and a date is worked out once', () => {
    expect(standingsOn(data, range.last).standings.West.map(played)).toEqual(leagueStandings(data).West.map(played));
    expect(standingsOn(data, date)).toBe(standingsOn(data, date));
  });

  it('its streak ends at each team’s last game by the date', () => {
    const { lastGame, games } = standingsOn(data, date);
    for (const [id, gameId] of lastGame) expect(cellGames(games, id, 'wl').at(-1)!.gameId).toBe(gameId);
  });
});

describe('places moved in 7 days', () => {
  it('equal the seed difference against the table 7 days earlier', () => {
    const date = range.last;
    const before = day(date, -MOVE_DAYS);
    const moves = placesMoved(data, date);
    expect(moves.size).toBe(30);
    const now = standingsOn(data, date).standings;
    const then = standingsOn(data, before).standings;
    let moved = 0;
    for (const conf of ['West', 'East'] as const)
      for (const t of now[conf]) {
        const was = then[conf].find((x) => x.teamId === t.teamId)!.seed;
        expect(moves.get(t.teamId)).toEqual({ places: was - t.seed, was, date: before });
        if (was !== t.seed) moved++;
      }
    expect(moved).toBeGreaterThan(0);
    // places gained and lost cancel out within a conference
    for (const conf of ['West', 'East'] as const) expect(now[conf].reduce((n, t) => n + moves.get(t.teamId)!.places, 0)).toBe(0);
  });

  it('none in the first 7 days of the season', () => {
    for (let n = 0; n < MOVE_DAYS; n++) expect(placesMoved(data, day(range.first, n)).size).toBe(0);
    expect(placesMoved(data, day(range.first, MOVE_DAYS)).size).toBe(30);
  });
});
