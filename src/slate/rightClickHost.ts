// What the page gives the right-click menu (CK-167; the menu itself is private code, behind the gate): the actions a
// left click already has. Types only, and nothing of the page's own code: the gauntlet's Slate reaches this file through
// the gate (tests/slatepart.test.tsx).

import type { CalendarData } from '../data/model';
import type { ZoomSpan } from '../data/zoom';
import type { GameLink } from './links';

export interface RightClickHost {
  data: CalendarData;
  now: number;
  timeZone?: string;
  gameLink?: GameLink;
  /** The page on show: an entry that leads to it is left out. */
  mode: 'team' | 'league' | 'cup' | 'standings' | 'matchup';
  layout: 'list' | 'calendar' | 'grid' | 'slate' | 'spots' | 'notes';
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
  history?: { labels: { get: () => { back?: string; forward?: string } }; onBack: () => void; onForward: () => void };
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
  /** The menu's code didn't load (a new version is out): the page's way with that (`onPartLoadError`). */
  onLoadError: (err: unknown) => Promise<never>;
}
