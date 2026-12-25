// What the page gives the right-click menu (CK-167; the menu itself is private code, behind the gate): the actions a
// left click already has. Types only.

import type { CalendarData } from '../data/model';
import type { ZoomSpan } from '../data/zoom';
import type { GameLink } from '../slate/links';
import type { CalendarLayout, CalendarMode, PageHistory } from './calendarState';

export interface RightClickHost {
  data: CalendarData;
  now: number;
  timeZone?: string;
  gameLink?: GameLink;
  /** The page on show: an entry that leads to it is left out. */
  mode: CalendarMode;
  layout: CalendarLayout;
  /** A Team page's team, or the one highlighted in Standings. */
  teamId?: number;
  /** The two-schedules page's game. */
  matchup?: string;
  /** The stretch on show. */
  stretch?: ZoomSpan;
  /** The date looked at. */
  date: string;
  /** A desktop window: the Slate, Standings and the two-schedules page exist. */
  wide: boolean;
  teamHref?: (teamId: number) => string;
  openTeam: (teamId: number, view: 'calendar' | 'list') => void;
  openPlace: (teamId: number) => void;
  openMatchup: (gameId: string) => void;
  openList: (date: string) => void;
  openSlate: (date: string) => void;
  /** A run as a stretch of its team; `map`: its route map brought into view. */
  openStretch: (teamId: number, span: ZoomSpan, map: boolean) => void;
  /** The start page: every team's List, today. */
  goHome: () => void;
  history?: PageHistory;
  /** The view's picture; none: the page has none (the notes never leave the browser). */
  copyView?: (button: HTMLButtonElement) => Promise<unknown>;
  /** One thing's picture (a card, a row, a day). */
  copyNode: (node: HTMLElement) => Promise<unknown>;
}

export interface RightClickProps {
  /** Read when a menu opens, never rendered. */
  host: () => RightClickHost;
  /** Counts the page changes: a change closes the menu. */
  moves: { get: () => number; subscribe: (listener: () => void) => () => void };
}
