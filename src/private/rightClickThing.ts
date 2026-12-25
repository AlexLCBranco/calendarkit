// What a right-click landed on (CK-167): read from the page's own data attributes, so no view has a listener or a word
// about the menu. The innermost thing wins (a team's name in a game's row is the team); what is only a container (a
// table row, an empty calendar cell) counts when nothing inside it was hit.

/** Text being typed in: the browser's own menu (paste, spelling) stays. */
const TEXT_FIELD = 'textarea, select, [contenteditable="true"], input:not([type="checkbox"]):not([type="radio"])';
/** A day's name or number, inside the element that has its date. */
const DAY_NAME = '.ck-wday, .ck-lday-head, .ck-date, .ck-lgrid-day, .ck-lane-day, .ck-mlist-date, .ck-sim-date, .ck-next-bigday, .ck-cg-head';
/** A game's date written in its row. */
const GAME_DATE = '.ck-cg-date, .ck-notes-date, .ck-note-pop-date';
const DATED = '[data-day], [data-date], [data-row-date], [data-night]';
/** The Team page's own team: its name in the month's heading. */
const PAGE_TEAM = '[data-testid="tmh-team"]';
/** The List's and the Slate's date in the header. */
const PAGE_DAY = '[data-testid="day-title"]';
/** Pop-ups close when the menu opens: a thing in one can't be copied as a picture. */
export const POPUP = '.ck-tooltip, .ck-note-pop, .ck-series-pop, [role="dialog"]';

export type Thing =
  | { kind: 'text' }
  | { kind: 'page' }
  | { kind: 'game'; gameId: string; el: HTMLElement }
  /** `team`: its id or tricode; none: the Team page's own team. */
  | { kind: 'team'; team?: string; el: HTMLElement }
  /** `date`: none for the date in the header (the day on show). */
  | { kind: 'day'; date?: string; el: HTMLElement }
  | { kind: 'run'; games: string[]; teamId?: number; el: HTMLElement }
  | { kind: 'note'; gameId: string; slot?: string; el: HTMLElement };

export interface Known {
  game: (id: string) => { dateEt: string } | undefined;
  team: (idOrTricode: string) => boolean;
  /** A day of this season. */
  day: (date: string) => boolean;
}

const gameIdOf = (d: DOMStringMap) => d.gameId ?? d.gridGame ?? d.game ?? d.mapGame ?? d.menuGame;
const dateOf = (e: Element | null) => {
  const d = (e as HTMLElement | null)?.dataset;
  return d?.day ?? d?.date ?? d?.rowDate ?? d?.night;
};

/** The thing at `target`. `editing`: the field that had the focus before the press. */
export function thingAt(target: Element, known: Known, editing?: Element | null): Thing {
  const field = target.closest(TEXT_FIELD);
  // a note not being edited is a note, not a field
  const inNote = target.closest('[data-testid="note"][data-slot], [data-testid="notes-slot"], .ck-note-pop');
  if (field && (!inNote || field === editing)) return { kind: 'text' };
  const up: HTMLElement[] = [];
  for (let e: Element | null = target; e; e = e.parentElement) if ('dataset' in e) up.push(e as HTMLElement);
  const day = (date: string | undefined, el: HTMLElement): Thing | undefined => (date && known.day(date) ? { kind: 'day', date, el } : undefined);
  const gameAbove = (el: HTMLElement) => up.slice(up.indexOf(el)).map((e) => gameIdOf(e.dataset)).find((id) => id && known.game(id));
  for (const el of up) {
    const d = el.dataset;
    if (d.noteMark && known.game(d.noteMark)) return { kind: 'note', gameId: d.noteMark, el };
    if (d.slot && ['note', 'notes-slot', 'note-pop-slot'].includes(d.testid ?? '')) {
      const gameId = gameAbove(el);
      if (gameId) return { kind: 'note', gameId, slot: d.slot, el };
    }
    if (d.run && d.tipGames && el.matches('.ck-run-label')) return { kind: 'run', games: d.tipGames.split(' '), teamId: Number(el.closest<HTMLElement>('[data-team-id]')?.dataset.teamId) || undefined, el };
    if (d.teamLink && known.team(d.teamLink)) return { kind: 'team', team: d.teamLink, el };
    if (el.matches(PAGE_DAY)) return { kind: 'day', el };
    if (el.matches(PAGE_TEAM)) return { kind: 'team', el };
    if (el.matches(GAME_DATE)) {
      const id = gameAbove(el);
      const hit = id && day(known.game(id)!.dateEt, el);
      if (hit) return hit;
    }
    if (d.dayLink || d.testid === 'big-day' || el.matches(DAY_NAME)) {
      const hit = day(d.dayLink ?? dateOf(el.closest(DATED)), el);
      if (hit) return hit;
    }
    const gameId = gameIdOf(d);
    if (gameId && known.game(gameId)) return el.matches('.ck-note-pop') ? { kind: 'note', gameId, el } : { kind: 'game', gameId, el };
  }
  for (const el of up) {
    const d = el.dataset;
    if (el.matches('.ck-day-cell')) {
      // the room around the one game of a calendar's cell
      const games = el.querySelectorAll<HTMLElement>('[data-game-id]');
      if (games.length === 1 && known.game(games[0]!.dataset.gameId!)) return { kind: 'game', gameId: games[0]!.dataset.gameId!, el: games[0]! };
    }
    // (a heading that says "as of" a date, and a page that is all one day, are no days)
    if (!el.matches('h2, section')) {
      const hit = day(d.date ?? d.rowDate ?? (d.testid === 'spots-week-day' ? d.day : undefined), el);
      if (hit) return hit;
    }
    const team = d.team ?? d.teamId;
    if (team && known.team(team)) return { kind: 'team', team, el };
  }
  return { kind: 'page' };
}
