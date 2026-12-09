// The "Cup" label of a game, wherever it is shown: a link to the NBA Cup page (that game's group, or the bracket for a
// knockout game), and on hover one line saying what the game is (its group or knockout round; CK-51: no table). Like the team links: an
// <a> only under a `CupLinkContext` provider (calendarkit's CalendarView; a host outside it gives `cupPageUrl`), else
// the plain <span> it always was. The host handles every label with one click handler on its root (`cupLinkTarget`),
// and shows the popup with `useCupPopup` (one per widget, on useHoverPopup).

import { createContext, useContext, type ReactNode } from 'react';
import type { ScheduleGame } from '../shared/nba-schedule/parse';
import type { CalendarData } from '../data/model';
import { cupFocusOf, cupFocusParam, cupPopupData, type CupFocus } from '../data/cupPopup';
import { useHoverPopup } from './hoverPopup';

export interface CupLinks {
  /** The Cup page's URL for a game's group or the bracket ('' = no link). */
  href: (focus: CupFocus) => string;
}
export const CupLinkContext = createContext<CupLinks | undefined>(undefined);

export const CUP_LINK_TIP = 'Open the NBA Cup page';
export const CUP_LINK_SELECTOR = 'a[data-cup-link]';

/** The Cup label an event happened on, with its game id, or undefined. */
export function cupLinkTarget(target: EventTarget | null): { a: HTMLAnchorElement; gameId: string } | undefined {
  const a = target instanceof Element ? target.closest<HTMLAnchorElement>(CUP_LINK_SELECTOR) : null;
  return a?.dataset.cupLink ? { a, gameId: a.dataset.cupLink } : undefined;
}

/**
 * The Cup page for a game, for a host outside calendarkit (the gauntlet's Slate widget opens it in a new tab):
 * calendarkit's own address (App.tsx cupLinkUrl) under `base` (calendarkit's root).
 */
export function cupPageUrl(focus: CupFocus, base = '/calendar/'): string {
  const p = new URLSearchParams({ view: 'cup' });
  if (focus.kind === 'bracket') p.set('cup', 'simulator');
  p.set('cg', cupFocusParam(focus));
  return `${base}?${p}`;
}

/**
 * A game's Cup label ("Cup", "Cup QF", "NBA Cup", "West A"…). Under a provider: a link to the Cup page (pointer, the
 * tooltip "Open the NBA Cup page"; not in the tab order, as the team links). Always: `data-cup-pop`, the popup's hook.
 */
export function CupLabel({ game, className, long, children }: { game: ScheduleGame; className: string; /** The label's full name ("NBA Cup Quarterfinal") */ long: string; children: ReactNode }) {
  const links = useContext(CupLinkContext);
  const focus = cupFocusOf(game);
  const href = links && focus ? links.href(focus) : '';
  if (!href)
    return (
      <span className={className} title={long} data-cup-pop={focus ? game.gameId : undefined} data-testid="cup-label">
        {children}
      </span>
    );
  return (
    <a className={`${className} ck-cuplink`} href={href} data-cup-link={game.gameId} data-cup-pop={game.gameId} draggable={false} tabIndex={-1} aria-label={`${long}. ${CUP_LINK_TIP}`} data-testid="cup-label">
      {children}
    </a>
  );
}

/** The popup's content for a game (exported for tests): one line, what the game is, and what a click does. No table (CK-51). */
export function CupPopupBody({ data, gameId, linked }: { data: CalendarData; gameId: string; /** the label is a link: say what a click does */ linked: boolean }) {
  const d = cupPopupData(data, gameId);
  if (!d) return null;
  return (
    <div className="ck-cuppop-line" data-testid="cup-pop-line">
      <span className="ck-series-title">NBA Cup · {d.kind === 'group' ? d.group : d.round}</span>
      {linked && (
        <span className="ck-cuppop-foot" data-testid="cup-pop-foot">
          {' '}· click: {CUP_LINK_TIP.replace(/^Open/, 'open')}
        </span>
      )}
    </div>
  );
}

/**
 * The widget's one Cup popup: spread `handlers` on the wrapper, render `node` inside it. A click inside the popup pins
 * it (the label's own click goes to the Cup page); `close` for the host's navigation.
 */
export function useCupPopup(data: CalendarData | undefined, opts: { /** the labels are links (a CupLinkContext is provided) */ linked?: boolean } = {}) {
  return useHoverPopup('data-cup-pop', (gameId) => (data ? <CupPopupBody data={data} gameId={gameId} linked={!!opts.linked} /> : null), { className: 'ck-series-pop ck-cuppop', label: 'NBA Cup', testId: 'cup-popup', pinInside: true });
}
