// The "@" between a game's two teams opens the matchup view (CK-62): both teams' schedules over the same
// days. Like the team links: the "@" is marked only under a `MatchupLinkContext` provider (calendarkit's CalendarView; a
// host outside it opens `matchupUrl`); elsewhere (images, tests without a host) it is the plain text it always was. The host handles
// every "@" with its one capture-phase click handler (`matchupTarget`), so no listener per game.

import { createContext, useContext, type ReactNode } from 'react';

/** On when the host opens the matchup view. */
export const MatchupLinkContext = createContext(false);

export const MATCHUP_TIP = 'Both schedules';
export const MATCHUP_ATTR = 'data-matchup';

/** A neutral-court game's mark (CK-69): it stands where the "@" would, since neither team is at home. */
export const NEUTRAL_MARK = 'N';
export const NEUTRAL_TIP = 'Neutral court: nobody is at home';

/** The mark between a game's two teams, away team first (CK-135: never "vs"): "N" on a neutral court, else "@". */
export const atMark = (g: { isNeutral?: boolean } | undefined): 'N' | '@' => (g?.isNeutral ? NEUTRAL_MARK : '@');

/**
 * The mark before the opponent where only the opponent is written, on one team's row, square or chip (CK-179): "vs" at
 * home, "@" away, "N" on a neutral court ("vs NOP", "@ BKN"). Where both teams are written: atMark, never "vs".
 */
export const oppMark = (g: { isNeutral?: boolean } | undefined, home: boolean): 'N' | '@' | 'vs' => (g?.isNeutral ? NEUTRAL_MARK : home ? 'vs' : '@');

/** The neutral mark's own attributes (its tooltip and class), or none on a game with a home team. */
export const neutralProps = (neutral: boolean | undefined) => (neutral ? { title: NEUTRAL_TIP, 'data-neutral': '' } : {});

/** The "@" / "N" of a game: a press opens both teams' schedules under a host; plain text elsewhere. */
export function MatchupAt({ gameId, className, neutral, children }: { gameId: string; className: string; /** a neutral court: the "N" and its tooltip */ neutral?: boolean; children: ReactNode }) {
  const on = useContext(MatchupLinkContext);
  if (!on || !gameId) return <span className={className} {...neutralProps(neutral)}>{children}</span>;
  return (
    <span className={`${className} ck-at-link`} data-matchup={gameId} title={MATCHUP_TIP} aria-label={`${MATCHUP_TIP} (${String(children).trim()})`} data-testid="matchup-at" {...neutralProps(neutral)}>
      {children}
    </span>
  );
}

/**
 * The marks that make an existing element a game's "@" (the Slate's "@" cell, whose parts stay as they were), or
 * none without a host.
 */
export function useMatchupAtProps(gameId: string | undefined) {
  const on = useContext(MatchupLinkContext);
  return on && gameId ? { 'data-matchup': gameId, title: MATCHUP_TIP, 'data-testid': 'matchup-at' } : {};
}

/** The game id of the "@" an event happened on, or undefined. */
export function matchupTarget(target: EventTarget | null): string | undefined {
  const el = target instanceof Element ? target.closest<HTMLElement>(`[${MATCHUP_ATTR}]`) : null;
  return el?.dataset.matchup || undefined;
}

/**
 * A game's matchup page, for a host outside calendarkit (the gauntlet's Slate widget): the address calendarkit's own "@"
 * opens (App.tsx urlOf) with the default options, under `base` (calendarkit's root).
 */
export function matchupUrl(gameId: string, base = '/calendar/'): string {
  return `${base}?${new URLSearchParams({ view: 'matchup', game: gameId, layout: 'list' })}`;
}
