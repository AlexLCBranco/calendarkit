// @vitest-environment jsdom
// CK-135: every game reads "away @ home"; the word "vs" is in no view's text, tooltip or label.
// The one exception so far (owner, 2026-12-24): where only the opponent is written, a home game is "vs NOP": Standings › Games' squares.
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { CalendarView } from '../src/components/CalendarView';
import { SET_OPTIONS } from '../src/components/standingsSets';
import { data } from './feed';
import { NOW, said, VIEWS, XL, type Initial } from './everyView';

afterEach(cleanup);

const withVs = (el: HTMLElement) => {
  const rest = el.cloneNode(true) as HTMLElement;
  rest.querySelectorAll('.ck-sq-at').forEach((mark) => mark.remove());
  return [...new Set(said(rest).filter((s) => /\bvs\b/i.test(s)))];
};

describe('no "vs" where two teams are written', () => {
  for (const [name, initial, size] of VIEWS)
    it(name, async () => {
      const el = render(<CalendarView data={data} size={size} now={NOW} timeZone="UTC" initial={initial} />).container;
      await waitFor(() => expect(el.textContent!.length).toBeGreaterThan(500)); // Standings and the Cup load on demand
      expect(withVs(el)).toEqual([]);
    });

  it('Standings: every column set, the Playoff race', async () => {
    const el = render(<CalendarView data={data} size={XL} now={NOW} timeZone="UTC" initial={{ mode: 'standings' }} />).container;
    await screen.findByTestId('standings-capture');
    expect(new Set([...el.querySelectorAll('.ck-sq-at')].map((m) => m.textContent!.trim()))).toEqual(new Set(['vs', '@']));
    for (const [, label] of SET_OPTIONS) {
      fireEvent.click([...el.querySelectorAll('button')].find((b) => b.textContent === label)!);
      expect(withVs(el), label).toEqual([]);
    }
    fireEvent.click([...el.querySelectorAll('button')].find((b) => /Playoff race/.test(b.textContent ?? ''))!);
    await screen.findAllByTestId('race-next');
    expect(withVs(el)).toEqual([]);
  });

  it('the two-schedules page, both layouts', () => {
    const g = data.games.find((x) => x.dateEt === '2026-11-17' && !x.isNeutral)!;
    for (const layout of ['calendar', 'list'] as const) {
      const el = render(<CalendarView data={data} size={XL} now={NOW} timeZone="UTC" initial={{ mode: 'matchup', layout, mu: { game: g.gameId, from: '2026-11-12' } } as Initial} />).container;
      expect(el.querySelectorAll('[data-game-id]').length).toBeGreaterThan(8);
      expect(withVs(el), layout).toEqual([]);
      cleanup();
    }
  });
});
