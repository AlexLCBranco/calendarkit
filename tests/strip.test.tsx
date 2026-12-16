// @vitest-environment jsdom
// League List week strip: a fixed Sun–Sat week, month over day number, the game count (TV filter respected) under
// each date, selected day filled, today blue, ‹ › for the previous / next week with games. Team List: no strip (its rows
// show their dates); the date title follows the row at the top through a store — scrolling re-renders no row.

import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { CalendarView } from '../src/components/CalendarView';
import { hasNationalTv, monthOf, teamGames, weekOf } from '../src/data/model';
import { TEAM_BY_ID } from '../src/data/teams';
import { fmtMonth } from '../src/components/widget';
import { data } from './feed';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const NOW = Date.parse('2026-11-15T15:00:00Z');
const XL = { width: 1840, height: 1000 };
const LAL = 1610612747;
const strip = () => within(screen.getByTestId('week-strip'));
const days = () => strip().getAllByRole('tab');
const sub = (d: HTMLElement) => d.querySelector('.ck-strip-sub')!.textContent;

describe('League List strip', () => {
  it('Sun–Sat of the top day, "Nov" over "15", count under each date (TV filter too), selected filled, today blue', () => {
    render(<CalendarView data={data} size={XL} now={NOW} timeZone="UTC" initial={{ date: '2026-11-17' }} />);
    expect(days().map((d) => d.dataset.date)).toEqual(weekOf('2026-11-17'));
    for (const d of days()) {
      const n = data.byDate.get(d.dataset.date!)?.length ?? 0;
      expect(d.querySelector('.ck-strip-mon')!.textContent).toMatch(/ Nov$/);
      expect(d.querySelector('.ck-strip-num')!.textContent).toBe(String(Number(d.dataset.date!.slice(8))));
      expect(sub(d)).toBe(n ? String(n) : '–');
      expect((d as HTMLButtonElement).disabled).toBe(!n);
    }
    const sel = days().find((d) => d.getAttribute('aria-selected') === 'true')!;
    expect([sel.dataset.date, sel.classList.contains('ck-strip-selected')]).toEqual(['2026-11-17', true]);
    expect(days().filter((d) => d.classList.contains('ck-strip-today')).map((d) => d.dataset.date)).toEqual(['2026-11-15']);
    cleanup();
    render(<CalendarView data={data} size={XL} now={NOW} timeZone="UTC" initial={{ date: '2026-11-17', tvOnly: true }} />);
    for (const d of days()) {
      const n = (data.byDate.get(d.dataset.date!) ?? []).filter(hasNationalTv).length;
      expect(sub(d), d.dataset.date).toBe(n ? String(n) : '–');
    }
  });

  it('a day click keeps the week (no recentering); › / ‹ jump to the next / previous week with games', () => {
    render(<CalendarView data={data} size={XL} now={NOW} timeZone="UTC" initial={{ date: '2026-11-17' }} />);
    const week = days().map((d) => d.dataset.date);
    fireEvent.click(days().find((d) => d.dataset.date === '2026-11-20')!);
    expect(screen.getByTestId('day-title').textContent).toBe('Fri, Nov 20');
    expect(days().map((d) => d.dataset.date)).toEqual(week);
    fireEvent.click(screen.getByLabelText('Next week'));
    expect(days().map((d) => d.dataset.date)).toEqual(weekOf('2026-11-22'));
    expect(screen.getByTestId('day-title').textContent).toBe('Sun, Nov 22');
    fireEvent.click(screen.getByLabelText('Previous week'));
    expect(days().map((d) => d.dataset.date)).toEqual(week);
    expect(screen.getByTestId('day-title').textContent).toBe('Sun, Nov 15'); // the week's first game day
  });
});

/** jsdom has no layout: rows get offsetTop = index × 40 px in the list, so the row at the top follows scrollTop. */
function fakeLayout() {
  vi.spyOn(HTMLElement.prototype, 'offsetTop', 'get').mockImplementation(function (this: HTMLElement) {
    if (!this.dataset.rowDate) return 0;
    return [...this.parentElement!.children].indexOf(this) * 40;
  });
  vi.spyOn(HTMLElement.prototype, 'scrollHeight', 'get').mockImplementation(() => 100_000);
  vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockImplementation(() => 800);
}
/** Scrolls the list and waits a frame (the list reads its position once per animation frame). */
const scrollTo = async (y: number) => {
  const list = screen.getByTestId('team-list');
  list.scrollTop = y;
  fireEvent.scroll(list);
  await act(() => new Promise((r) => requestAnimationFrame(r)));
};

describe('Team List title (no strip)', () => {
  it('desktop: no day strip; the title shows the month of the row at the top (CK-96)', async () => {
    fakeLayout();
    render(<CalendarView data={data} size={XL} now={NOW} timeZone="UTC" initial={{ mode: 'team', layout: 'list', teamId: LAL, showRest: false }} />);
    expect(screen.queryByTestId('week-strip')).toBeNull();
    const all = teamGames(data, LAL);
    // opens at the next game not over (Nov 15 15:00 UTC), in its month (the list holds that month's rows)
    const next = all.find((g) => Date.parse(g.startTimeUtc!) + 3 * 3_600_000 > NOW)!;
    const games = all.filter((g) => monthOf(g.dateEt) === monthOf(next.dateEt));
    expect(screen.getByTestId('team-day-title').textContent).toBe(fmtMonth(monthOf(next.dateEt)));
    await scrollTo(10 * 40);
    expect(screen.getByTestId('team-day-title').textContent).toBe(fmtMonth(monthOf(games[10]!.dateEt)));
    expect(screen.queryByTestId('week-strip')).toBeNull();
    // and with "Show rest days"
    cleanup();
    render(<CalendarView data={data} size={XL} now={NOW} timeZone="UTC" initial={{ mode: 'team', layout: 'list', teamId: LAL, showRest: true }} />);
    expect(screen.queryByTestId('week-strip')).toBeNull();
  });

  it('scrolling re-renders no row: a scroll that changes the top row formats no tip-off time', async () => {
    fakeLayout();
    render(<CalendarView data={data} size={XL} now={NOW} timeZone="UTC" initial={{ mode: 'team', layout: 'list', teamId: LAL, showRest: false }} />);
    const real = Object.getOwnPropertyDescriptor(Intl.DateTimeFormat.prototype, 'format')!.get!;
    let tipoffs = 0;
    vi.spyOn(Intl.DateTimeFormat.prototype as unknown as Record<'format', unknown>, 'format', 'get').mockImplementation(function (this: Intl.DateTimeFormat) {
      if (this.resolvedOptions().hour) tipoffs++;
      return real.call(this);
    });
    const before = screen.getByTestId('team-day-title').textContent;
    await scrollTo(30 * 40);
    expect(screen.getByTestId('team-day-title').textContent).toBe(before); // the same month: the title stays (CK-96)
    expect(tipoffs).toBe(0);
  });

  it('phones: no strip, no title', () => {
    render(<CalendarView data={data} size={{ width: 390, height: 800 }} now={NOW} timeZone="UTC" initial={{ mode: 'team', layout: 'list', teamId: LAL }} />);
    expect(screen.queryByTestId('week-strip')).toBeNull();
    expect(screen.queryByTestId('team-day-title')).toBeNull();
    expect(TEAM_BY_ID.get(LAL)!.tricode).toBe('LAL');
  });
});
