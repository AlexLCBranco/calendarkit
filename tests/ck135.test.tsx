// @vitest-environment jsdom
// CK-135: every game reads "away @ home"; the word "vs" is in no view's text, tooltip or label.
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { CalendarView } from '../src/components/CalendarView';
import type { ComponentProps } from 'react';
import { SET_OPTIONS } from '../src/components/standingsSets';
import { data } from './feed';
import { TEAM } from './synthetic';

afterEach(cleanup);

const NOW = Date.parse('2026-11-15T15:00:00Z');
const XL = { width: 1840, height: 1000 };
const PHONE = { width: 390, height: 800 };
type Initial = NonNullable<ComponentProps<typeof CalendarView>['initial']>;

/** Every text a visitor can read or hover: text nodes, tooltips, labels. */
const said = (el: HTMLElement) => {
  const out: string[] = [];
  const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  for (let n = walk.nextNode(); n; n = walk.nextNode()) out.push(n.nodeValue ?? '');
  for (const e of el.querySelectorAll('*')) for (const a of ['data-tip', 'title', 'aria-label', 'placeholder']) out.push(e.getAttribute(a) ?? '');
  return out;
};
const withVs = (el: HTMLElement) => [...new Set(said(el).filter((s) => /\bvs\b/i.test(s)))];

describe('no "vs" anywhere', () => {
  const views: [string, Initial, typeof XL][] = [
    ['Slate', { layout: 'slate', date: '2026-11-13' }, XL],
    ['Spots', { layout: 'spots', date: '2026-11-17' }, XL],
    ['league list', { layout: 'list', date: '2026-11-17' }, XL],
    ['league calendar', { layout: 'calendar', date: '2026-11-15' }, XL],
    ['team list', { mode: 'team', layout: 'list', teamId: TEAM.BOS }, XL],
    ['team list, phone', { mode: 'team', layout: 'list', teamId: TEAM.BOS }, PHONE],
    ['team calendar', { mode: 'team', layout: 'calendar', teamId: TEAM.BOS }, XL],
    ['team calendar, 2 weeks', { mode: 'team', layout: 'calendar', teamId: TEAM.BOS, teamSpan: 2 }, XL],
    ['team calendar, phone', { mode: 'team', layout: 'calendar', teamId: TEAM.BOS }, PHONE],
    ['Standings', { mode: 'standings' }, XL],
    ['Cup standings', { mode: 'cup', cup: { tab: 'standings' } }, XL],
    ['Cup schedule', { mode: 'cup', cup: { tab: 'schedule' } }, XL],
    ['Cup schedule, one team', { mode: 'cup', cup: { tab: 'schedule', list: 'team', teamId: TEAM.BOS } }, XL],
    ['Cup simulator', { mode: 'cup', cup: { tab: 'simulator' } }, XL],
  ];
  for (const [name, initial, size] of views)
    it(name, async () => {
      const el = render(<CalendarView data={data} size={size} now={NOW} timeZone="UTC" initial={initial} />).container;
      await waitFor(() => expect(el.textContent!.length).toBeGreaterThan(500)); // Standings and the Cup load on demand
      expect(withVs(el)).toEqual([]);
    });

  it('Standings: every column set, the Playoff race', async () => {
    const el = render(<CalendarView data={data} size={XL} now={NOW} timeZone="UTC" initial={{ mode: 'standings' }} />).container;
    await screen.findByTestId('standings-capture');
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
