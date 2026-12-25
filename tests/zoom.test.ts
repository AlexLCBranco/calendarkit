// CK-79: the zoomed stretch — the grid's row split, a stretch over a month edge, the header's day and game counts,
// the cards and strips of a row (CK-150), rest days' place in their break, the address form and the miles from the previous game.
import { describe, expect, it } from 'vitest';
import { daysBetween, teamGames } from '../src/data/model';
import { TEAMS } from '../src/data/teams';
import { addDaysToSpan, milesSincePrev, parseZoom, restPlace, spanOf, stretchItems, stretchSummary, stripDays, summaryText, zoomDayHead, zoomDays, zoomGames, zoomParam, zoomRange, zoomRows, zoomShort, zoomTitle, ZOOM_MAX_DAYS } from '../src/data/zoom';
import { routeView, stopDays, stretchRoute } from '../src/map/StretchMap';
import { toPx } from '../src/map/view';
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
    expect(zoomRange({ from: '2026-11-27', to: '2026-12-04' })).toBe('Nov 27 – Dec 4');
    expect(zoomRange({ from: '2026-12-28', to: '2027-01-03' })).toBe('Dec 28, 2026 – Jan 3, 2027');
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
    // a whole run may be longer than what can be picked (CK-152)
    expect(parseZoom('2026-12-01..2026-12-21')).toEqual({ from: '2026-12-01', to: '2026-12-21' });
    expect(parseZoom('2026-12-01..2026-12-22')).toBeUndefined();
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
    expect(zoomTitle(BOS, z)).toBe('BOS · Dec 10 – 22');
    expect(summaryText(stretchSummary(data, BOS, z))).toMatch(new RegExp(`^13 days · ${n} games · `));
  });

  it('a cell is headed by its weekday and date', () => {
    expect(zoomDayHead('2026-12-10')).toBe('Thu, Dec 10');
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

describe('stretch rows (CK-150)', () => {
  const days = (from: string, to: string) => zoomDays({ from, to });
  it('a card per game, one strip per run of days off, the days in order', () => {
    const items = stretchItems(data, 1610612738, days('2026-12-01', '2026-12-14'));
    expect(items.flatMap((i) => i.dates)).toEqual(days('2026-12-01', '2026-12-14'));
    const played = new Set(data.games.filter((g) => [g.homeTeam.teamId, g.awayTeam.teamId].includes(1610612738)).map((g) => g.dateEt));
    for (const i of items) for (const d of i.dates) expect(played.has(d)).toBe(i.kind === 'game');
    for (let k = 1; k < items.length; k++) expect(items[k]!.kind === 'rest' && items[k - 1]!.kind === 'rest').toBe(false);
  });
  it('a filtered game is its own strip, never counted as a day off; before the season there is no game', () => {
    const items = stretchItems(data, 1610612738, days('2026-12-01', '2026-12-14'), () => false);
    expect(new Set(items.map((i) => i.kind))).toEqual(new Set(['hidden', 'rest']));
    expect(stretchItems(data, 1610612738, days('2026-08-01', '2026-08-03'))).toEqual([{ kind: 'none', dates: days('2026-08-01', '2026-08-03') }]);
  });
  it('a strip names its days', () => {
    expect(stripDays(['2026-12-21'])).toEqual({ week: 'Mon', first: 'Dec 21' });
    expect(stripDays(['2026-12-21', '2026-12-22'])).toEqual({ week: 'Mon–Tue', first: 'Dec 21', dash: '–', last: '22' });
    expect(stripDays(['2026-12-31', '2027-01-01'])).toEqual({ week: 'Thu–Fri', first: 'Dec 31', dash: ' – ', last: 'Jan 1' });
  });
});

describe('the summary line (CK-151)', () => {
  const sum = (tri: string, from: string, to: string) => stretchSummary(data, id(tri), { from, to });
  it("the spec's own example: Boston, Dec 20 – 30 (its back-to-back is not in the schedule); Atlanta has two", () => {
    expect(summaryText(sum('BOS', '2026-12-20', '2026-12-30'))).toBe('11 days · 5 games · 4 home, 1 away · 851 miles · 6 days off');
    expect(summaryText(sum('ATL', '2026-12-20', '2026-12-30'))).toBe('11 days · 5 games · 4 home, 1 away · 2 back-to-backs · 1,756 miles · 6 days off');
    // Dec 19 – 20 (its second night is in the stretch, with its B2B chip) and Dec 26 – 27; cut between the nights: still one
    expect(sum('ATL', '2026-12-21', '2026-12-30').b2b).toBe(1);
    expect(sum('ATL', '2026-12-27', '2026-12-30').b2b).toBe(1);
    expect(summaryText(sum('BOS', '2026-12-20', '2026-12-30'), 'km')).toContain(' · 1,370 km · ');
  });
  it('every team, every week of the season: the counts add up, the miles are the cards’', () => {
    for (const t of TEAMS)
      for (let from = '2026-10-25'; from < '2027-04-10'; from = addDaysToSpan({ from, to: from }, 7).from) {
        const z = addDaysToSpan({ from, to: from }, 6);
        const s = stretchSummary(data, t.id, { from, to: z.to });
        const games = teamGames(data, t.id).filter((g) => g.dateEt >= from && g.dateEt <= z.to);
        expect(s.games).toBe(games.length);
        expect(s.home + s.away + s.neutral).toBe(s.games);
        expect(s.neutral).toBe(games.filter((g) => g.isNeutral).length);
        expect(s.games + s.off).toBeLessThanOrEqual(7);
        expect(s.miles).toBe(games.reduce((m, g) => m + (milesSincePrev(data, t.id, g)?.miles ?? 0), 0));
      }
  });
  it('a homestand has no travel and no away games; a week without a game says so', () => {
    expect(summaryText(sum('BOS', '2026-12-23', '2026-12-28'))).toBe('6 days · 3 games · 3 home · no travel · 3 days off');
    expect(summaryText(sum('BOS', '2026-08-02', '2026-08-08'))).toBe('7 days · no games');
  });
  it('the switch names the days without their years', () => {
    expect(zoomShort({ from: '2026-12-20', to: '2026-12-30' })).toBe('Dec 20 – 30');
    expect(zoomShort({ from: '2026-12-28', to: '2027-01-03' })).toBe('Dec 28 – Jan 3');
  });
});

describe('the route (CK-151)', () => {
  it('starts where the team was, one arrow per trip, the miles the title adds up', () => {
    const z = { from: '2026-12-13', to: '2026-12-19' };
    const r = stretchRoute(data, id('GSW'), z);
    expect(r.stops[0]!.games).toEqual([]);
    expect(r.legs.map((l) => l.to.arena.city)).toEqual(zoomGames(data, id('GSW'), z).map((g) => g.arenaCity));
    expect(r.legs.reduce((m, l) => m + (l.miles ?? 0), 0)).toBe(stretchSummary(data, id('GSW'), z).miles);
  });
  it('a homestand is one stop and no trip', () => {
    const r = stretchRoute(data, BOS, { from: '2026-12-23', to: '2026-12-28' });
    expect(r.stops).toHaveLength(1);
    expect(r.legs).toEqual([]);
    expect(stopDays(r.stops[0]!.games)).toBe('Dec 23, 25, 28');
  });
  it('every team, every two weeks: the places fit the low frame', () => {
    for (const t of TEAMS)
      for (let from = '2026-10-25'; from < '2027-04-01'; from = addDaysToSpan({ from, to: from }, 14).from) {
        const { stops } = stretchRoute(data, t.id, { from, to: addDaysToSpan({ from, to: from }, 13).to });
        const v = routeView(stops.map((s) => s.loc), 700, 290);
        for (const s of stops) {
          const p = toPx(v, 700, s.loc, 145);
          expect(p.x > 5 && p.x < 695 && p.y > 5 && p.y < 285, `${t.tricode} ${from} ${s.loc.arena.city} ${JSON.stringify(p)}`).toBe(true);
        }
      }
  });
});
