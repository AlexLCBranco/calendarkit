// @vitest-environment jsdom
// CK-77: a team month grid fills its first and last week with the days of the months next door, dimmed, with their games.

import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render } from '@testing-library/react';
import { TeamMonthGrid } from '../src/components/CalendarView';
import { monthCells, monthGridDays, seasonMonths, teamGames } from '../src/data/model';
import { data } from './feed';

afterEach(cleanup);

const BOS = 1610612738;
const WIDE = { width: 1000, height: 800 };
const NOW = Date.parse('2026-10-23T15:00:00Z');

describe('monthGridDays', () => {
  it('a month starting on Sunday: no days before, the next month after', () => {
    const days = monthGridDays('2026-11'); // Sun 1 Nov … Mon 30 Nov
    expect(days[0]).toBe('2026-11-01');
    expect(days).toHaveLength(35);
    expect(days.slice(30)).toEqual(['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05']);
  });
  it('a month starting on Saturday: six days before, still six weeks', () => {
    const days = monthGridDays('2026-08'); // Sat 1 Aug … Mon 31 Aug
    expect(days.slice(0, 7)).toEqual(['2026-07-26', '2026-07-27', '2026-07-28', '2026-07-29', '2026-07-30', '2026-07-31', '2026-08-01']);
    expect(days).toHaveLength(42);
    expect(days.at(-1)).toBe('2026-09-05');
  });
  it('December 2026: Nov 29, Nov 30 before; Jan 1, Jan 2 after; no extra rows', () => {
    const days = monthGridDays('2026-12');
    expect(days.slice(0, 3)).toEqual(['2026-11-29', '2026-11-30', '2026-12-01']);
    expect(days.slice(-3)).toEqual(['2026-12-31', '2027-01-01', '2027-01-02']);
    expect(days).toHaveLength(monthCells('2026-12').length);
  });
  it('consecutive days, never an empty box, same length as the month', () => {
    for (const m of seasonMonths(data)) {
      const days = monthGridDays(m);
      expect(days).toHaveLength(monthCells(m).length);
      days.slice(1).forEach((d, i) => expect(Date.parse(d) - Date.parse(days[i]!)).toBe(86_400_000));
    }
  });
});

const grid = (month: string, onMonthChange = vi.fn()) => {
  const r = render(<TeamMonthGrid data={data} teamId={BOS} month={month} onMonthChange={onMonthChange} size={WIDE} now={NOW} timeZone="UTC" nav={false} today="2026-11-30" />);
  return { ...r, cell: (d: string) => r.container.querySelector<HTMLElement>(`[data-date="${d}"]`)!, onMonthChange };
};
const bosOn = new Map(teamGames(data, BOS).map((g) => [g.dateEt, g]));

describe('team month grid (CK-77)', () => {
  it('December 2026: the four boxes next door are dimmed, labelled with their month, with their games', () => {
    const { cell, container } = grid('2026-12');
    for (const [d, label] of [['2026-11-29', '29 Nov'], ['2026-11-30', '30 Nov'], ['2027-01-01', '1 Jan'], ['2027-01-02', '2 Jan']]) {
      const c = cell(d!);
      expect(c.classList.contains('ck-cell-outside')).toBe(true);
      expect(c.querySelector('.ck-daynum')!.textContent).toBe(label);
      expect(!!c.querySelector('.ck-card')).toBe(bosOn.has(d!));
    }
    // the month's own days: not dimmed, the plain number
    expect(cell('2026-12-01').classList.contains('ck-cell-outside')).toBe(false);
    expect(cell('2026-12-01').querySelector('.ck-daynum')!.textContent).toBe('1');
    expect(container.querySelectorAll('.ck-cell-empty')).toHaveLength(0);
    expect(container.querySelectorAll('.ck-cell-outside')).toHaveLength(4);
    // today in a dimmed box keeps today's class (outline)
    expect(cell('2026-11-30').classList.contains('ck-cell-today')).toBe(true);
  });

  it("the feed has games next door to check (fixture guard)", () => {
    expect(['2026-11-29', '2026-11-30', '2027-01-01', '2027-01-02'].some((d) => bosOn.has(d))).toBe(true);
  });

  it("a click on a dimmed box's empty part moves the month; a click on its game does not", () => {
    const { cell, onMonthChange } = grid('2026-12');
    const withGame = ['2026-11-29', '2026-11-30', '2027-01-01', '2027-01-02'].find((d) => bosOn.has(d))!;
    fireEvent.click(cell(withGame).querySelector('.ck-card')!);
    expect(onMonthChange).not.toHaveBeenCalled();
    fireEvent.click(cell('2027-01-02'));
    expect(onMonthChange).toHaveBeenCalledWith('2027-01');
    fireEvent.click(cell('2026-11-29').querySelector('.ck-daynum')!);
    expect(onMonthChange).toHaveBeenLastCalledWith('2026-11');
    // the shown month's own days never move it
    onMonthChange.mockClear();
    fireEvent.click(cell('2026-12-02'));
    expect(onMonthChange).not.toHaveBeenCalled();
  });

  it("the season's first and last month: boxes outside the season are empty with their number and don't move", () => {
    const months = seasonMonths(data);
    for (const m of [months[0]!, months.at(-1)!]) {
      const { container, onMonthChange, unmount } = grid(m);
      const out = [...container.querySelectorAll<HTMLElement>('.ck-cell-outside')].filter((c) => !months.includes(c.dataset.date!.slice(0, 7)));
      expect(out.length).toBeGreaterThan(0);
      for (const c of out) {
        expect(c.querySelector('.ck-card')).toBeNull();
        expect(c.querySelector('.ck-daynum')!.textContent).toMatch(/^\d+ [A-Z][a-z]{2}$/);
        fireEvent.click(c);
      }
      expect(onMonthChange).not.toHaveBeenCalled();
      unmount();
    }
  });
});

describe('dimmed boxes say where a click goes (CK-77)', () => {
  it('data-goto-month only on dimmed boxes inside the season', () => {
    const { cell, unmount } = grid('2026-12');
    expect(cell('2026-11-29').dataset.gotoMonth).toBe('2026-11');
    expect(cell('2027-01-02').dataset.gotoMonth).toBe('2027-01');
    expect(cell('2026-12-02').dataset.gotoMonth).toBeUndefined();
    unmount();
    const last = seasonMonths(data).at(-1)!;
    const { container } = grid(last);
    const after = [...container.querySelectorAll<HTMLElement>('.ck-cell-outside')].filter((c) => c.dataset.date! > `${last}-31`);
    expect(after.length).toBeGreaterThan(0);
    expect(after.every((c) => c.dataset.gotoMonth === undefined)).toBe(true);
  });
});
