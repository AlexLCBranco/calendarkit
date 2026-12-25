// CK-167: the right-click menu: the thing's name, then its lines, each what a left click already does somewhere. A line
// shows only where it does something. Closed by a press outside, Escape, a scroll, a resize or a page change; a copy says
// "Copied ✓" first. Keyboard: ↑ ↓ Home End, Enter.

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type KeyboardEvent, type ReactNode } from 'react';
import type { RightClickHost, RightClickProps } from '../components/rightClickHost';
import { dateFormat, matchupText } from '../data/model';
import { teamRuns } from '../data/runs';
import { TEAMS, TEAM_BY_ID } from '../data/teams';
import type { ScheduleGame } from '../shared/nba-schedule/parse';
import { AwayIcon, Eyes } from '../slate/MarksSpot';
import { normalizeMarks, toggleMark } from '../slate/marks';
import { openNotes } from '../slate/NoteMark';
import { filledSlots, hasNoteText } from '../slate/noteMarks';
import { localNotesStore, SLOT_LABEL, type GameNote, type Slot } from '../slate/notes';
import { claimPopup, pinPopup, releasePopup } from '../slate/popupGate';
import { gameLinks } from './gameMenuLinks';
import { gameText } from './gameText';
import { POPUP, type Thing } from './rightClickThing';

/** How long a copy's line says so before the menu closes. */
const DONE_MS = 1000;

type Line = { id: string; text: string } & (
  | { href: string }
  /** Does it, then the menu closes. */
  | { go: (line: HTMLElement) => void }
  /** Copies; the line says "Copied ✓" (or that it didn't work). */
  | { copy: (line: HTMLButtonElement) => Promise<unknown> }
  /** Needs a second click: the line asks for it. */
  | { sure: string; go: () => void }
  | { marks: string }
);

const fmtDay = (date: string) => dateFormat('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' }).format(Date.parse(`${date}T12:00:00Z`));
const copyText = (text: string) => navigator.clipboard.writeText(text);

function gameLines(g: ScheduleGame, el: HTMLElement, h: RightClickHost, note: GameNote): Line[] {
  const page = h.gameLink?.(g);
  const both = h.wide && g.awayTeam.teamId && g.homeTeam.teamId && !(h.mode === 'matchup' && h.matchup === g.gameId);
  // a calendar's cell with its day; else the card, row or square itself
  const picture = el.closest<HTMLElement>('.ck-day-cell') ?? el;
  return [
    ...(page ? [{ id: 'page', text: 'Open in Hoops Junkie', href: page }] : []),
    ...gameLinks(g, h.now).map((l) => ({ id: l.label === 'NBA.com' ? 'nba' : 'rotations', text: l.label, href: l.url })),
    ...(both ? [{ id: 'both', text: 'Both teams’ schedules', go: () => h.openMatchup(g.gameId) }] : []),
    ...(el.closest(`${POPUP}, .ck-map`) ? [] : [{ id: 'copy-image', text: 'Copy as image', copy: () => h.copyNode(picture) }]),
    { id: 'copy-text', text: 'Copy the game as text', copy: () => copyText(gameText(g, h.timeZone)) },
    { id: 'marks', text: 'Watch marks', marks: g.gameId },
    { id: 'note', text: hasNoteText(note) ? 'Edit the note' : 'Add a note', go: (line) => openNotes(g, el.isConnected ? el : line, true) },
  ];
}

function teamLines(teamId: number, h: RightClickHost): Line[] {
  const here = h.mode === 'team' && h.teamId === teamId && !h.stretch;
  return [
    ...(here && h.layout === 'calendar' ? [] : [{ id: 'calendar', text: 'Open its Calendar', go: () => h.openTeam(teamId, 'calendar') }]),
    ...(here && h.layout === 'list' ? [] : [{ id: 'list', text: 'Open its List', go: () => h.openTeam(teamId, 'list') }]),
    ...(!h.wide || (h.mode === 'standings' && h.teamId === teamId) ? [] : [{ id: 'standings', text: 'Standings on this team', go: () => h.openPlace(teamId) }]),
    ...(h.teamHref ? [{ id: 'new-tab', text: 'Open in a new tab', href: h.teamHref(teamId) }] : []),
  ];
}

function dayLines(date: string, el: HTMLElement, h: RightClickHost): Line[] {
  const on = (layout: string) => h.mode === 'league' && h.layout === layout && h.date === date;
  // the date in the header: its day in the List; on the Slate the whole view is the day
  const box = el.closest<HTMLElement>('.ck-day-cell, .ck-month-cell, .ck-lday') ?? (on('list') ? document.querySelector<HTMLElement>(`.ck-root .ck-lday[data-day="${date}"]`) : null);
  return [
    ...(on('list') ? [] : [{ id: 'day-list', text: 'All games that day (List)', go: () => h.openList(date) }]),
    ...(!h.wide || on('slate') || !h.data.byDate.get(date)?.length ? [] : [{ id: 'day-slate', text: 'Slate of that day', go: () => h.openSlate(date) }]),
    ...(box?.querySelector('[data-game-id]') ? [{ id: 'day-image', text: 'Copy the day as image', copy: () => h.copyNode(box) }] : on('slate') && h.copyView ? [{ id: 'day-image', text: 'Copy the day as image', copy: h.copyView }] : []),
  ];
}

function pageLines(h: RightClickHost): Line[] {
  const { back, forward } = h.history?.labels.get() ?? {};
  // the page's own Today button; a page without one: the start page
  const today = document.querySelector<HTMLButtonElement>('.ck-root [data-testid="today"]');
  return [
    ...(back !== undefined ? [{ id: 'back', text: 'Back', go: () => h.history!.onBack() }] : []),
    ...(forward !== undefined ? [{ id: 'forward', text: 'Forward', go: () => h.history!.onForward() }] : []),
    ...(!today ? [{ id: 'today', text: 'Today’s games', go: h.goHome }] : today.disabled ? [] : [{ id: 'today', text: 'Today', go: () => today.click() }]),
    ...(h.copyView ? [{ id: 'copy-view', text: 'Copy this view as image', copy: h.copyView }] : []),
  ];
}

/** Puts the caret at the end of a note's field. */
function editField(field: HTMLElement) {
  field.focus();
  const sel = window.getSelection();
  sel?.selectAllChildren(field);
  sel?.collapseToEnd();
}

function noteLines(g: ScheduleGame, slots: Slot[], el: HTMLElement, note: GameNote): Line[] {
  const words = slots.length === 1 ? note[slots[0]!].trim() : slots.map((s) => `${SLOT_LABEL[s]}: ${note[s].trim()}`).join('\n');
  const edit = (line: HTMLElement) => {
    const field = el.isConnected ? el.querySelector<HTMLElement>('[contenteditable="true"]') : null;
    const text = el.isConnected ? el.querySelector<HTMLElement>('[data-testid="notes-text"]') : null;
    if (field) editField(field);
    else if (text) text.click();
    else openNotes(g, el.isConnected ? el : line, true);
  };
  // the text goes, with its styles; the game's watch marks stay
  const remove = () => {
    const fmt = Object.fromEntries(Object.entries(note.fmt ?? {}).filter(([s]) => !slots.includes(s as Slot)));
    localNotesStore().set(g.gameId, { ...Object.fromEntries(slots.map((s) => [s, ''])), fmt: Object.keys(fmt).length ? fmt : undefined, ...(filledSlots(note).every((s) => slots.includes(s)) ? { shown: 'pre' as const } : {}) }, true);
  };
  return [
    { id: 'note-edit', text: 'Edit', go: edit },
    { id: 'note-copy', text: 'Copy text', copy: () => copyText(words) },
    { id: 'note-delete', text: 'Delete', sure: 'Click again to delete', go: remove },
  ];
}

/** The menu's name and lines for a thing. */
function menuOf(thing: Exclude<Thing, { kind: 'text' }>, h: RightClickHost): { title: string; lines: Line[] } {
  const byId = (id: string) => h.data.games.find((g) => g.gameId === id)!;
  const forGame = (gameId: string, el: HTMLElement) => ({ title: `${matchupText(byId(gameId))} · ${fmtDay(byId(gameId).dateEt)}`, lines: gameLines(byId(gameId), el, h, localNotesStore().get(gameId)) });
  switch (thing.kind) {
    case 'game':
      return forGame(thing.gameId, thing.el);
    case 'note': {
      const note = localNotesStore().get(thing.gameId);
      const slots = filledSlots(note).filter((s) => !thing.slot || s === thing.slot);
      // an empty box is no note: the game's menu, with "Add a note"
      if (!slots.length) return forGame(thing.gameId, thing.el.closest<HTMLElement>('[data-game-id]') ?? thing.el);
      return { title: `${thing.slot ? `${SLOT_LABEL[thing.slot as Slot]} note` : 'Note'} · ${matchupText(byId(thing.gameId))}`, lines: noteLines(byId(thing.gameId), slots, thing.el, note) };
    }
    case 'team': {
      const team = TEAM_BY_ID.get(thing.team ? Number(thing.team) : (h.teamId ?? 0)) ?? TEAMS.find((t) => t.tricode === thing.team);
      return team ? { title: `${team.city} ${team.name}`, lines: teamLines(team.id, h) } : { title: 'This page', lines: pageLines(h) };
    }
    case 'day':
      return { title: fmtDay(thing.date ?? h.date), lines: dayLines(thing.date ?? h.date, thing.el, h) };
    case 'run': {
      const teamId = thing.teamId ?? h.teamId ?? 0;
      const run = teamRuns(h.data, teamId).byGame.get(thing.games[0]!)?.run;
      if (!run) return { title: 'This page', lines: pageLines(h) };
      const span = { from: run.from, to: run.to };
      const on = h.stretch?.from === span.from && h.stretch.to === span.to;
      return {
        title: `${TEAM_BY_ID.get(teamId)?.name} ${run.kind === 'road' ? 'road trip' : 'homestand'} · ${run.games.length} games`,
        lines: [...(on ? [] : [{ id: 'run-stretch', text: 'Open the run as a stretch', go: () => h.openStretch(teamId, span, false) }]), { id: 'run-map', text: 'Show it on the map', go: () => h.openStretch(teamId, span, true) }],
      };
    }
    case 'page':
      return { title: 'This page', lines: pageLines(h) };
  }
}

/** The watch marks as four small buttons: live, later (recorded), seen, stay away. A second click takes one off. */
function Marks({ gameId }: { gameId: string }) {
  const store = localNotesStore();
  const note = useSyncExternalStore(
    useCallback((fn: () => void) => store.subscribe(gameId, fn), [store, gameId]),
    () => store.get(gameId),
  );
  const marks = normalizeMarks(note.marks);
  // seen: the way it was planned (recorded, highlights), else live
  const seen = marks.find((m) => m.startsWith('watched-')) ?? (marks.includes('will-rec') ? 'watched-rec' : marks.includes('will-hl') ? 'watched-hl' : 'watched-live');
  const all: [string, string, string, ReactNode][] = [
    ['will-live', 'Live', 'Will watch live', <Eyes key="i" />],
    ['will-rec', 'Later', 'Will watch recorded', <Eyes key="i" recorded />],
    [seen, 'Seen', 'Watched', <Eyes key="i" watched recorded={seen === 'watched-rec'} highlights={seen === 'watched-hl'} />],
    ['stay-away', 'Stay away', 'Stay away', <AwayIcon key="i" />],
  ];
  return (
    <div className="ck-rc-marks" role="group" aria-label="Watch marks">
      {all.map(([id, text, tip, icon]) => (
        <button
          key={text}
          type="button"
          role="menuitemcheckbox"
          aria-checked={marks.includes(id)}
          className="ck-rc-mark"
          title={tip}
          data-testid={`rc-mark-${text.toLowerCase().replace(' ', '-')}`}
          onClick={() => {
            const next = toggleMark(store.get(gameId).marks, id);
            store.set(gameId, { marks: next.length ? next : undefined }, true);
          }}
        >
          {icon}
          {text}
        </button>
      ))}
    </div>
  );
}

export default function RightClickMenu({ thing, x, y, host, moves, onClose }: { thing: Exclude<Thing, { kind: 'text' }>; x: number; y: number; host: RightClickHost; moves: RightClickProps['moves']; onClose: () => void }) {
  // the lines as the page was when the menu opened
  const [{ title, lines }] = useState(() => menuOf(thing, host));
  const menu = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<{ id: string; is: 'busy' | 'copied' | 'error' | 'sure' }>();
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  const close = useMemo(() => () => closeRef.current(), []);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  // the page's one pop-up: the others close, none opens on hover meanwhile
  useEffect(() => {
    claimPopup(close, true);
    pinPopup(close, true);
    return () => (clearTimeout(timer.current), releasePopup(close));
  }, [close]);
  // its corner at the pointer, on the other side of it where the window ends
  useLayoutEffect(() => {
    const m = menu.current!;
    const [w, h] = [m.offsetWidth, m.offsetHeight];
    m.style.left = `${Math.max(4, x + w > document.documentElement.clientWidth - 4 ? x - w : x)}px`;
    m.style.top = `${Math.max(4, y + h > window.innerHeight - 4 ? y - h : y)}px`;
    m.focus({ preventScroll: true });
  }, [x, y]);
  useEffect(() => {
    const outside = (e: Event) => !menu.current?.contains(e.target as Node) && close();
    const esc = (e: globalThis.KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.preventDefault();
      e.stopPropagation(); // the menu alone, not what is under it
      close();
    };
    document.addEventListener('pointerdown', outside, true);
    document.addEventListener('keydown', esc, true);
    window.addEventListener('scroll', outside, true);
    // the pointer is on the menu, which has nothing to scroll: the wheel's turn is the scroll
    window.addEventListener('wheel', close, { passive: true });
    window.addEventListener('resize', close);
    const off = moves.subscribe(close);
    return () => {
      document.removeEventListener('pointerdown', outside, true);
      document.removeEventListener('keydown', esc, true);
      window.removeEventListener('scroll', outside, true);
      window.removeEventListener('wheel', close);
      window.removeEventListener('resize', close);
      off();
    };
  }, [close, moves]);

  const run = async (l: Line, el: HTMLButtonElement) => {
    if ('sure' in l && state?.id !== l.id) return setState({ id: l.id, is: 'sure' });
    if ('go' in l) {
      l.go(el);
      return close();
    }
    if (!('copy' in l) || state?.is === 'busy') return;
    setState({ id: l.id, is: 'busy' });
    let is: 'copied' | 'error' = 'copied';
    try {
      await l.copy(el);
    } catch (error) {
      is = 'error';
      console.error(`${l.text} failed`, error);
    }
    setState({ id: l.id, is });
    if (is === 'copied') timer.current = setTimeout(close, DONE_MS);
  };
  const onKey = (e: KeyboardEvent) => {
    const items = [...menu.current!.querySelectorAll<HTMLElement>('[role^="menuitem"]')];
    const i = items.indexOf(document.activeElement as HTMLElement);
    const to = { ArrowDown: i + 1, ArrowUp: i < 0 ? -1 : i - 1, ArrowRight: i + 1, ArrowLeft: i < 0 ? -1 : i - 1, Home: 0, End: -1 }[e.key];
    if (e.key === 'Tab') return close();
    if (to === undefined) return;
    e.preventDefault();
    e.stopPropagation(); // never the page's own arrow keys
    items.at(to % items.length)?.focus();
  };
  return (
    <div ref={menu} className="ck-share-menu ck-rc-menu" role="menu" tabIndex={-1} aria-label={title} data-testid="right-click-menu" data-kind={thing.kind} data-capture-exclude="true" data-no-marquee="" onKeyDown={onKey} onClick={(e) => e.stopPropagation()}>
      <span className="ck-rc-title" data-testid="rc-title">
        {title}
      </span>
      {lines.map((l) => {
        const is = state?.id === l.id ? state.is : undefined;
        if ('marks' in l) return <Marks key={l.id} gameId={l.marks} />;
        if ('href' in l)
          return (
            <a key={l.id} role="menuitem" tabIndex={-1} className="ck-share-line" href={l.href} target="_blank" rel="noopener noreferrer" data-testid={`rc-${l.id}`} onClick={() => setTimeout(close)}>
              {l.text}
              {l.id !== 'new-tab' && ' ↗'}
            </a>
          );
        return (
          <button key={l.id} type="button" role="menuitem" tabIndex={-1} className="ck-share-line" data-testid={`rc-${l.id}`} data-state={is ?? 'idle'} onClick={(e) => void run(l, e.currentTarget)}>
            {is === 'busy' ? 'Copying…' : is === 'copied' ? 'Copied ✓' : is === 'error' ? 'Didn’t work, try again' : is === 'sure' && 'sure' in l ? l.sure : l.text}
          </button>
        );
      })}
    </div>
  );
}
