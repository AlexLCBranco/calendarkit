// @vitest-environment jsdom
// CK-110: in a calendar cell a game being played reads "LIVE" and the period only ("LIVE Q4", "LIVE HT", "LIVE 2OT"),
// no game clock; the lists and the Slate keep the clock.

import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, render } from '@testing-library/react';
import { CalendarView } from '../src/components/CalendarView';
import { createOddsStore, oddsKey, type DayOdds } from '../src/slate/odds';
import { LiveLabel } from '../src/slate/live';
import { dataOf, game, TEAM } from './synthetic';

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const TIP = Date.parse('2026-11-11T00:00:00Z');
const g1 = game({ date: '2026-11-10', utc: '2026-11-11T00:00:00Z', away: TEAM.BOS, home: TEAM.NYK });
const inPlay = (period: number, clock: string, status = 'STATUS_IN_PROGRESS'): DayOdds => ({ date: g1.dateEt, games: {}, live: true, inPlay: { [oddsKey(g1)]: { away: 112, home: 111, period, clock, status } } });
const noDoc = { visibilityState: 'visible', addEventListener: () => {}, removeEventListener: () => {} } as unknown as Document;

// every period, halftime, the break after a period, overtimes
const CASES: [number, string, string, string][] = [
  [1, '11:48', 'STATUS_IN_PROGRESS', 'LIVE Q1'],
  [2, '3:01', 'STATUS_IN_PROGRESS', 'LIVE Q2'],
  [2, '0.0', 'STATUS_HALFTIME', 'LIVE HT'],
  [3, '0.0', 'STATUS_END_PERIOD', 'LIVE Q3'],
  [4, '4:54', 'STATUS_IN_PROGRESS', 'LIVE Q4'],
  [5, '1:30', 'STATUS_IN_PROGRESS', 'LIVE OT'],
  [6, '0:12', 'STATUS_IN_PROGRESS', 'LIVE 2OT'],
];

describe('the calendar cell badge', () => {
  it.each(CASES)('period %i, clock %s, %s → "%s"', (period, clock, status, text) => {
    const r = render(<LiveLabel live={{ away: 1, home: 2, period, clock, status }} clock={false} />);
    expect(r.getByTestId('live').textContent).toBe(text);
  });

  it.each(['week', 'month'] as const)('the team calendar (%s range): "LIVE Q4", no "4:54"; the list row keeps the clock', async (range) => {
    vi.useFakeTimers({ now: TIP + 60 * 60_000 });
    const store = createOddsStore(async () => inPlay(4, '4:54'), Date.now, noDoc);
    const data = dataOf([g1]);
    const initial = { mode: 'team' as const, layout: 'calendar' as const, teamId: TEAM.BOS, date: '2026-11-10', ...(range === 'week' ? { teamSpan: 2 } : {}) };
    const cal = render(<CalendarView data={data} odds={store} size={{ width: 1840, height: 1000 }} now={Date.now()} timeZone="UTC" initial={initial as never} />);
    await act(async () => vi.advanceTimersByTimeAsync(0));
    const cell = cal.container.querySelector<HTMLElement>(`.ck-card[data-game-id="${g1.gameId}"]`)!;
    expect(cell.querySelector('[data-testid="live"]')!.textContent).toBe('LIVE Q4');
    expect(cell.textContent).not.toContain('4:54');
    expect(cell.textContent).toContain('112');
    cal.unmount();

    const store2 = createOddsStore(async () => inPlay(4, '4:54'), Date.now, noDoc);
    const list = render(<CalendarView data={data} odds={store2} size={{ width: 1840, height: 1000 }} now={Date.now()} timeZone="UTC" initial={{ date: '2026-11-10' }} />);
    await act(async () => vi.advanceTimersByTimeAsync(0));
    expect(list.container.querySelector(`.ck-card[data-game-id="${g1.gameId}"] [data-testid="live"]`)!.textContent).toBe('LIVE Q4 4:54');
  });
});
