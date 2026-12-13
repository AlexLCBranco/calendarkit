// @vitest-environment jsdom
// "Today" button next to the period arrows: where it goes in each view, disabled once there, desktop only.
// Real scrolling (League List, Team List) is covered by e2e/today.spec.ts.

import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { CalendarView } from '../src/components/CalendarView';
import { data } from './feed';

afterEach(cleanup);

const DESKTOP = { width: 1840, height: 1000 };
const PHONE = { width: 360, height: 700 };
const NOW = Date.parse('2026-11-15T15:00:00Z'); // default day Nov 15 (evening games not over)
const today = () => screen.getByTestId('today') as HTMLButtonElement;
const BOS = 1610612738;

describe('Today button', () => {
  it('League List: disabled on the default day; elsewhere it jumps back to the default day', () => {
    render(<CalendarView data={data} size={DESKTOP} now={NOW} timeZone="UTC" />);
    expect(screen.getByTestId('day-title').textContent).toBe('Sun, Nov 15');
    expect(today().disabled).toBe(true);
    for (let i = 0; i < 3; i++) fireEvent.click(screen.getByLabelText('Next day'));
    expect(screen.getByTestId('day-title').textContent).not.toBe('Sun, Nov 15');
    expect(today().disabled).toBe(false);
    fireEvent.click(today());
    expect(screen.getByTestId('day-title').textContent).toBe('Sun, Nov 15');
    expect(today().disabled).toBe(true);
  });

  it('League List opened on another date: Today goes to today — the day strip\'s date, the rule the page opens with (round 6)', () => {
    // 06:00 UTC Nov 16: today is Nov 16
    const at = Date.parse('2026-11-16T06:00:00Z');
    render(<CalendarView data={data} size={DESKTOP} now={at} timeZone="UTC" initial={{ date: '2027-01-10' }} />);
    expect(today().disabled).toBe(false);
    fireEvent.click(today());
    expect(screen.getByTestId('day-title').textContent).toBe('Mon, Nov 16');
    expect(document.querySelector('.ck-strip-selected.ck-strip-today')).not.toBeNull(); // the strip's today is the day shown
    expect(today().disabled).toBe(true);
  });
  it('opens on today without a date (CK-75: still last night before 06:00), and on a later date than the season → its last day', () => {
    render(<CalendarView data={data} size={DESKTOP} now={Date.parse('2026-11-16T05:59:00Z')} timeZone="UTC" />);
    expect(screen.getByTestId('day-title').textContent).toBe('Sun, Nov 15');
    cleanup();
    render(<CalendarView data={data} size={DESKTOP} now={Date.parse('2026-11-16T06:00:00Z')} timeZone="UTC" />);
    expect(screen.getByTestId('day-title').textContent).toBe('Mon, Nov 16');
    cleanup();
    render(<CalendarView data={data} size={DESKTOP} now={Date.parse('2027-08-01T15:00:00Z')} timeZone="UTC" />);
    expect(screen.getByTestId('day-title').textContent).toBe(new Date(`${data.dates.at(-1)}T12:00:00Z`).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' }));
    expect(document.querySelector(`[data-day="${data.dates.at(-1)}"]`)).toBeTruthy();
  });

  it('League Calendar (week view): Today puts the default day in the first column (CK-59)', () => {
    render(<CalendarView data={data} size={DESKTOP} now={NOW} timeZone="UTC" initial={{ layout: 'calendar', date: '2027-01-12' }} />);
    expect(screen.getByTestId('period-title').textContent).toContain('Jan 12 – 18, 2027');
    expect(today().disabled).toBe(false);
    fireEvent.click(today());
    expect(screen.getByTestId('period-title').textContent).toContain('Nov 15 – 21, 2026');
    expect(today().disabled).toBe(true);
    fireEvent.click(screen.getByLabelText('Next week'));
    expect(screen.getByTestId('period-title').textContent).toContain('Nov 22 – 28, 2026');
    expect(today().disabled).toBe(false);
    fireEvent.click(today());
    expect(screen.getByTestId('period-title').textContent).toContain('Nov 15 – 21, 2026');
  });

  it('Team Calendar: jumps to the current month (clamped into the season)', () => {
    render(<CalendarView data={data} size={DESKTOP} now={NOW} timeZone="UTC" initial={{ mode: 'team', layout: 'calendar', teamId: BOS }} />);
    expect(screen.getByTestId('period-title').textContent).toBe('November 2026');
    expect(today().disabled).toBe(true);
    fireEvent.click(screen.getByLabelText('Next month'));
    fireEvent.click(screen.getByLabelText('Next month'));
    expect(today().disabled).toBe(false);
    fireEvent.click(today());
    expect(screen.getByTestId('period-title').textContent).toBe('November 2026');
    expect(today().disabled).toBe(true);
    cleanup();
    // after the season: the last month of the season
    render(<CalendarView data={data} size={DESKTOP} now={Date.parse('2027-08-01T12:00:00Z')} timeZone="UTC" initial={{ mode: 'team', layout: 'calendar', teamId: BOS }} />);
    fireEvent.click(screen.getByLabelText('Previous month'));
    fireEvent.click(today());
    const last = data.dates.at(-1)!.slice(0, 7);
    expect(screen.getByTestId('period-title').textContent).toBe(new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(Date.parse(`${last}-15T12:00:00Z`)));
  });

  it('Team List has a Today button too (no arrows there)', () => {
    render(<CalendarView data={data} size={DESKTOP} now={NOW} timeZone="UTC" initial={{ mode: 'team', layout: 'list', teamId: BOS }} />);
    expect(today().textContent).toBe('Today');
  });

  it('sits after the next arrow and the calendar icon (round 21), and is left out on phones', () => {
    render(<CalendarView data={data} size={DESKTOP} now={NOW} timeZone="UTC" />);
    expect(screen.getByLabelText('Next day').nextElementSibling).toBe(screen.getByTestId('date-pick'));
    // the arrows, the date and the calendar icon are one box (CK-64/65); Today comes right after it
    expect(screen.getByTestId('date-pick').nextElementSibling).toBeNull();
    expect(screen.getByTestId('date-box').nextElementSibling).toBe(today());
    cleanup();
    render(<CalendarView data={data} size={PHONE} now={NOW} timeZone="UTC" />);
    expect(screen.queryByTestId('today')).toBeNull();
  });
});
