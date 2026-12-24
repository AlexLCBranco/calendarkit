// Every view the widget draws, and every text a visitor can read or hover in it: for the "nowhere on any page" tests
// (CK-135 no "vs", CK-136 no "(+1)", CK-137 one date format).
import type { ComponentProps } from 'react';
import type { CalendarView } from '../src/components/CalendarView';
import { TEAM } from './synthetic';

export const NOW = Date.parse('2026-11-15T15:00:00Z');
export const XL = { width: 1840, height: 1000 };
const PHONE = { width: 390, height: 800 };
export type Initial = NonNullable<ComponentProps<typeof CalendarView>['initial']>;

/** Every text a visitor can read or hover: text nodes, tooltips, labels. */
export const said = (el: HTMLElement) => {
  const out: string[] = [];
  const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  for (let n = walk.nextNode(); n; n = walk.nextNode()) out.push(n.nodeValue ?? '');
  for (const e of el.querySelectorAll('*')) for (const a of ['data-tip', 'title', 'aria-label', 'placeholder']) out.push(e.getAttribute(a) ?? '');
  return out;
};
export const VIEWS: [string, Initial, typeof XL][] = [
  ['Slate', { layout: 'slate', date: '2026-11-13' }, XL],
  ['Spots', { layout: 'spots', date: '2026-11-17' }, XL],
  ['league list', { layout: 'list', date: '2026-11-17' }, XL],
  ['league calendar', { layout: 'calendar', date: '2026-11-15' }, XL],
  ['league grid', { layout: 'grid', date: '2026-11-15' }, XL],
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
