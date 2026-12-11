// @vitest-environment jsdom
// CK-59: the league calendar's week starts on today (then the next six days), not on Sunday; the arrows move seven
// days, "Today" comes back, a picked date is the first column, a reload keeps the week.
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { createRef } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { reloadedState } from '../src/App';
import { leagueWeek } from '../src/components/calendarState';
import { CalendarView, type CalendarHandle } from '../src/components/CalendarView';
import { tipoff } from '../src/data/model';
import { data } from './feed';

afterEach(cleanup);

const NOW = Date.parse('2026-12-11T15:00:00Z'); // a Friday
const XL = { width: 1600, height: 1000 };
const shown = () => [...screen.getByRole('region', { name: 'League week' }).querySelectorAll<HTMLElement>('[role="gridcell"]')].map((c) => c.dataset.date);
const title = () => screen.getByTestId('period-title').textContent;

describe('leagueWeek', () => {
  it('the seven days from a given today', () => {
    expect(leagueWeek('2026-12-11')).toEqual(['2026-12-11', '2026-12-12', '2026-12-13', '2026-12-14', '2026-12-15', '2026-12-16', '2026-12-17']);
  });
  it("across a month's and a year's end", () => {
    expect(leagueWeek('2026-11-28')).toEqual(['2026-11-28', '2026-11-29', '2026-11-30', '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04']);
    expect(leagueWeek('2026-12-29')).toEqual(['2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03', '2027-01-04']);
    expect(leagueWeek('2028-02-26').slice(3)).toEqual(['2028-02-29', '2028-03-01', '2028-03-02', '2028-03-03']);
  });
});

describe('the league calendar', () => {
  const open = (now = NOW, timeZone = 'UTC', handle?: React.RefObject<CalendarHandle | null>) => render(<CalendarView data={data} size={XL} now={now} timeZone={timeZone} initial={{ layout: 'calendar' }} handle={handle} />);

  it('opens on today first, then the next six days; the range reads the real days; today highlighted', () => {
    open();
    expect(shown()).toEqual(leagueWeek('2026-12-11'));
    expect(title()).toBe('Dec 11 – 17, 2026');
    const cells = screen.getByRole('region', { name: 'League week' }).querySelectorAll('.ck-cell-today');
    expect([...cells].map((c) => (c as HTMLElement).dataset.date)).toEqual(['2026-12-11']);
  });

  it('the arrows move seven days; Today comes back and is disabled there', () => {
    open();
    fireEvent.click(screen.getByLabelText('Next week'));
    expect(shown()[0]).toBe('2026-12-18');
    expect(title()).toBe('Dec 18 – 24, 2026');
    fireEvent.click(screen.getByLabelText('Previous week'));
    fireEvent.click(screen.getByLabelText('Previous week'));
    expect(shown()[0]).toBe('2026-12-04');
    fireEvent.click(screen.getByRole('button', { name: 'Today' }));
    expect(shown()[0]).toBe('2026-12-11');
    expect((screen.getByRole('button', { name: 'Today' }) as HTMLButtonElement).disabled).toBe(true);
  });

  it('a date picked in the date picker is the first column', () => {
    open();
    fireEvent.click(screen.getByTestId('date-pick'));
    const picker = screen.getByTestId('week-picker');
    fireEvent.click(within(picker).getByLabelText(/^December 23\b/));
    expect(shown()[0]).toBe('2026-12-23');
    expect(title()).toBe('Dec 23 – 29, 2026');
  });

  it('a reload keeps the week that was open', async () => {
    const handle = createRef<CalendarHandle>();
    open(NOW, 'UTC', handle);
    fireEvent.click(screen.getByLabelText('Next week'));
    await act(async () => {});
    const snap = handle.current!.snap();
    cleanup();
    render(<CalendarView data={data} size={XL} now={NOW} timeZone="UTC" initial={reloadedState({ ck: 1, i: 0, max: 0, trail: [], snap })} />);
    expect(shown()[0]).toBe('2026-12-18');
  });

  it('a late-night game (past local midnight) stays in the column of its own day', () => {
    const zone = 'Asia/Tokyo'; // every evening game in the US tips off after midnight there
    const late = data.dates.flatMap((d) => data.byDate.get(d) ?? []).find((g) => g.dateEt >= '2026-12-11' && tipoff(g, zone).label.includes('(+1)'))!;
    expect(late).toBeTruthy();
    open(Date.parse(`${late.dateEt}T03:00:00Z`), zone); // noon in Tokyo on the game's own day
    const cell = screen.getByRole('region', { name: 'League week' }).querySelector(`[data-game-id="${late.gameId}"]`)!.closest<HTMLElement>('[role="gridcell"]')!;
    expect(cell.dataset.date).toBe(late.dateEt);
  });
});
