// CK-79: the zoomed stretch — the grid's row split, a stretch over a month edge, the header's day and game counts,
// rest days' place in their break, the address form and the miles from the previous game.
import { describe, expect, it } from 'vitest';
import { daysBetween, teamGames } from '../src/data/model';
import { TEAMS } from '../src/data/teams';
import { addDaysToSpan, milesSincePrev, parseZoom, restPlace, spanOf, zoomDayHead, zoomDays, zoomGames, zoomParam, zoomRange, zoomRows, zoomTitle, ZOOM_MAX_DAYS } from '../src/data/zoom';
import { data } from './feed';

const id = (tri: string) => TEAMS.find((t) => t.tricode === tri)!.id;
const BOS = id('BOS');

describe('row split', () => {
  it('up to 7 days one row; 8 to 14 two, the first the longer', () => {
    const want: Record<number, number[]> = { 2: [2], 3: [3], 4: [4], 5: [5], 6: [6], 7: [7], 8: [4, 4], 9: [5, 4], 10: [5, 5], 11: [6, 5], 12: [6, 6], 13: [7, 6], 14: [7, 7] };
    for (const [n, rows] of Object.entries(want)) expect(zoomRows(Number(n)), `${n} days`).toEqual(rows);
  });
});

describe('the stretch', () => {
  it('runs from the first to the last day touched, in any order', () => {
    expect(spanOf(['2026-12-12', '2026-12-10', '2026-12-11'])).toEqual({ from: '2026-12-10', to: '2026-12-12' });
    expect(spanOf(['2026-12-10'])).toBeUndefined();
    expect(spanOf(['2026-12-10', '2026-12-10'])).toBeUndefined();
  });

  it('crosses a month edge (and a year): every day once, in order', () => {
    const days = zoomDays({ from: '2026-12-28', to: '2027-01-03' });
    expect(days).toEqual(['2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03']);
    expect(zoomDays({ from: '2026-11-27', to: '2026-12-04' })).toHaveLength(8);
    expect(zoomRange({ from: '2026-11-27', to: '2026-12-04' })).toBe('27 Nov to 4 Dec');
    expect(zoomRange({ from: '2026-12-28', to: '2027-01-03' })).toBe('28 Dec 2026 to 3 Jan 2027');
  });

  it('moves a day at a time, keeping its length', () => {
    expect(addDaysToSpan({ from: '2026-11-30', to: '2026-12-09' }, 1)).toEqual({ from: '2026-12-01', to: '2026-12-10' });
    expect(addDaysToSpan({ from: '2026-12-01', to: '2026-12-10' }, -1)).toEqual({ from: '2026-11-30', to: '2026-12-09' });
  });

  it('the address form round-trips; bad or too long stretches are refused', () => {
    const z = { from: '2026-12-10', to: '2026-12-22' };
    expect(parseZoom(zoomParam(z))).toEqual(z);
    expect(parseZoom('2026-12-10..2026-12-10')).toBeUndefined();
    expect(parseZoom('2026-12-22..2026-12-10')).toBeUndefined();
    expect(parseZoom('2026-12-01..2026-12-15')).toBeUndefined(); // 15 days
    expect(parseZoom('2026-12-01..2026-12-14')).toEqual({ from: '2026-12-01', to: '2026-12-14' });
    expect(daysBetween('2026-12-01', '2026-12-14') + 1).toBe(ZOOM_MAX_DAYS);
    expect(parseZoom('junk')).toBeUndefined();
    expect(parseZoom(undefined)).toBeUndefined();
  });
});

describe('the header', () => {
  it('names the team, the range, the days and the games in it', () => {
    const z = { from: '2026-12-10', to: '2026-12-22' };
    const n = zoomGames(data, BOS, z).length;
    expect(n).toBe(teamGames(data, BOS).filter((g) => g.dateEt >= z.from && g.dateEt <= z.to).length);
    expect(n).toBeGreaterThan(0);
    expect(zoomTitle(BOS, z, n)).toBe(`BOS · 10 to 22 Dec · 13 days · ${n} games`);
    expect(zoomTitle(BOS, z, 1)).toBe('BOS · 10 to 22 Dec · 13 days · 1 game');
  });

  it('a cell is headed by its weekday and date', () => {
    expect(zoomDayHead('2026-12-10')).toBe('Thu 10 Dec');
  });
});

describe('rest days and travel', () => {
  const games = teamGames(data, BOS);
  // a break of 2+ days between two games
  const i = games.findIndex((g, k) => k > 0 && daysBetween(games[k - 1]!.dateEt, g.dateEt) >= 3);
  const [a, b] = [games[i - 1]!, games[i]!];

  it('a day off says which day of the break it is', () => {
    const off = daysBetween(a.dateEt, b.dateEt) - 1;
    const second = zoomDays({ from: a.dateEt, to: b.dateEt })[2]!;
    expect(restPlace(data, BOS, second)).toEqual({ day: 2, of: off });
  });

  it('none outside the season', () => {
    expect(restPlace(data, BOS, '2026-08-01')).toBeUndefined();
  });

  it('miles from the previous game: none for the opener, 0 in the same arena, the arenas apart otherwise', () => {
    expect(milesSincePrev(data, BOS, games[0]!)).toBeUndefined();
    const home2 = games.findIndex((g, k) => k > 0 && g.homeTeam.teamId === BOS && games[k - 1]!.homeTeam.teamId === BOS && g.arenaName === games[k - 1]!.arenaName);
    expect(milesSincePrev(data, BOS, games[home2]!)?.miles).toBe(0);
    const away = games.findIndex((g, k) => k > 0 && g.awayTeam.teamId === BOS && games[k - 1]!.homeTeam.teamId === BOS);
    expect(milesSincePrev(data, BOS, games[away]!)?.miles).toBeGreaterThan(50);
  });
});
