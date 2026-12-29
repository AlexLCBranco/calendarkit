// @vitest-environment jsdom
// CK-197: the Grid's cells say how a finished game went, its "Games" heading sorts, its week reads "Dec 28 – Jan 3".
import { cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { GRID_TEAMS, gridResult, LeagueGridView, nextGridSort, sortGridTeams, type GridSort } from '../src/components/LeagueGridView';
import { fmtWeek } from '../src/components/widget';
import { dataOf, game as mk, TEAM } from './synthetic';

afterEach(cleanup);
const { BOS, NYK, LAL, DEN, MIA } = TEAM;
const g = (date: string, home: number, away: number, more: object = {}) => mk({ date, utc: `${date}T23:00:00Z`, home, away, ...more });
const won = g('2026-12-14', BOS, LAL, { final: [104, 112] }); // away, home
const next = g('2026-12-16', NYK, BOS);
const D = dataOf([won, next, g('2026-12-18', BOS, DEN), g('2026-12-18', MIA, NYK)]);
const grid = (more: object = {}) => render(<LeagueGridView data={D} start="2026-12-14" tvOnly={false} size={{ width: 1860, height: 860 }} today="2026-12-16" timeZone="UTC" onSelectDate={() => {}} onStart={() => {}} {...more} />).container;
const words = (el: HTMLElement, tri: string, date: string) => el.querySelector(`[data-team="${tri}"] [data-date="${date}"] .ck-gwords`)!.textContent;

describe('a cell’s words', () => {
  it('won, lost, to come; the row’s team’s score first', () => {
    const el = grid();
    const [b, l] = [words(el, 'BOS', '2026-12-14')!, words(el, 'LAL', '2026-12-14')!];
    expect(b).toBe('W 112–104 vs LAL');
    expect(l).toBe('L 104–112 @ BOS');
    expect(words(el, 'BOS', '2026-12-16')).toBe('@ NYK');
    expect(el.querySelector('[data-team="BOS"] .ck-gcell-w')).not.toBeNull();
    expect(el.querySelector('[data-team="LAL"] .ck-gcell-l')).not.toBeNull();
    expect(gridResult(next, BOS)).toBeUndefined();
  });
  it('a narrow window: the letter alone', () => {
    expect(words(grid({ size: { width: 1240, height: 860 } }), 'LAL', '2026-12-14')).toBe('L @ BOS');
  });
  it('the start time is in the hover', () => {
    expect(grid().querySelector('[data-team="BOS"] [data-date="2026-12-16"] .ck-gcell')!.getAttribute('data-tip')).toMatch(/^Wed, Dec 16, 23:00 · BOS @ NYK/);
  });
});

describe('the sort', () => {
  it('most, fewest, A to Z; as many games: A to Z', () => {
    expect([undefined, 'most', 'fewest'].map((s) => nextGridSort(s as GridSort))).toEqual(['most', 'fewest', undefined]);
    const n = (id: number) => (id === BOS ? 3 : id === NYK || id === DEN ? 2 : 1);
    const tri = (s: GridSort) => sortGridTeams(n, s).map((t) => t.tricode);
    const rest = GRID_TEAMS.map((t) => t.tricode).filter((t) => !['BOS', 'NYK', 'DEN'].includes(t));
    expect(tri('most')).toEqual(['BOS', 'DEN', 'NYK', ...rest]);
    expect(tri('fewest')).toEqual([...rest, 'DEN', 'NYK', 'BOS']);
    expect(tri(undefined)).toEqual(GRID_TEAMS.map((t) => t.tricode));
  });
  it('the heading: rows by the games on show, a click asks for the next order', () => {
    const onSort = vi.fn();
    const el = grid({ sort: 'most', onSort });
    const rows = [...el.querySelectorAll<HTMLElement>('.ck-lgrid-table [data-team]')].map((r) => [r.dataset.team, r.querySelector('.ck-lgrid-n')!.textContent]);
    expect(rows.slice(0, 5)).toEqual([['BOS', '3'], ['NYK', '2'], ['DEN', '1'], ['LAL', '1'], ['MIA', '1']]);
    expect(el.querySelector('[aria-sort="descending"]')).not.toBeNull();
    fireEvent.click(el.querySelector('[data-testid="grid-sort"]')!);
    expect(onSort).toHaveBeenCalledWith('fewest');
  });
});

it('the week’s words: the year only where it crosses into another', () => {
  expect(fmtWeek('2026-12-14', '2026-12-20')).toBe('Dec 14 – 20');
  expect(fmtWeek('2026-11-30', '2026-12-06')).toBe('Nov 30 – Dec 6');
  expect(fmtWeek('2026-12-28', '2027-01-03')).toBe('Dec 28 – Jan 3, 2027');
});
