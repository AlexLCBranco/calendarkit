// The note mark: a small "N" in a soft box on a game that has a note, wherever the game is drawn outside the Slate card
// (calendars, lists, the zoom, the two-schedules views, the pop-up squares, the Cup, Spots). Three tiny dots under the N
// say which spaces have text (PRE / LIVE / POST). It takes no room: absolutely placed; where a place lists spots to try,
// the first that covers no text of its box wins, and none: it isn't drawn there (the game's menu has a "Notes" line).
// Hover: the page's one note pop-up (the game's line, then each filled space, whole); a click pins it (CK-88: popupGate)
// and the texts become editable in place (RichField, the Slate's field: same store, same save rule — typing is saved
// as typed, at once on a blur or when the pop-up closes). A pinned pop-up has the three spaces as buttons, so an empty
// one can be written. "+ note" (NoteAddButton) opens the same pinned pop-up for a game without a note.
// Never in a copied picture (data-capture-exclude); hidden with the "Note marks" setting off.

import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type KeyboardEvent, type MouseEvent } from 'react';
import type { ScheduleGame } from '../shared/nba-schedule/parse';
import { dateFormat, finalScore, teamLabel } from '../data/model';
import { localNotesStore, SLOT_LABEL, SLOTS, type GameNote, type Slot } from './notes';
import { filledSlots, hasNoteText, noteDots, notePop, notePopHosts, useNoteMarks, useNotePopHosted, type NotePopState } from './noteMarks';
import { claimPopup, pinPopup, POPUP_GRACE_MS, releasePopup } from './popupGate';
import { RichField, RichText } from './RichField';
import type { NoteFmt } from './richNote';

/** The game's note from the page's store; re-renders on that game's changes only. */
export function useGameNote(gameId: string): GameNote {
  const store = localNotesStore();
  return useSyncExternalStore(
    useCallback((fn: () => void) => store.subscribe(gameId, fn), [store, gameId]),
    () => store.get(gameId),
  );
}

/** Inside another pop-up (a stretch's day strip, the series or streak pop-up): hovering a mark there must not take
    the gate from that pop-up (it would close the pop-up the mark is in); a click (a pin) does take it. */
const NESTED = '.ck-tooltip, .ck-series-pop, [role="dialog"]';

let closer: ReturnType<typeof setTimeout> | undefined;

/** Closes the page's note pop-up, saving what was typed. */
export function closeNotes() {
  clearTimeout(closer);
  if (!notePop.get()) return;
  localNotesStore().flush();
  releasePopup(closeNotes);
  notePop.set(undefined);
}

/**
 * Opens the pop-up for `game` at `el`: on hover (`pin` false) unless another pop-up is pinned; pinned on a click.
 * `toggle`: a click on the mark of the game whose pop-up is pinned closes it.
 */
export function openNotes(game: ScheduleGame, el: Element, pin: boolean, toggle = false) {
  const cur = notePop.get();
  clearTimeout(closer);
  if (cur?.pinned && !pin) return;
  if (toggle && cur?.pinned && cur.game.gameId === game.gameId) return closeNotes();
  if (pin) {
    claimPopup(closeNotes, true);
    pinPopup(closeNotes, true);
  } else if (!el.closest(NESTED) && !claimPopup(closeNotes)) return;
  const r = el.getBoundingClientRect();
  notePop.set({ game, x: r.left + r.width / 2, top: r.top, bottom: r.bottom, pinned: pin });
}

/** The pointer left a mark or the pop-up: an unpinned pop-up closes after the grace that lets it reach the pop-up. */
export function leaveNotes() {
  clearTimeout(closer);
  if (notePop.get()?.pinned) return;
  closer = setTimeout(closeNotes, POPUP_GRACE_MS);
}
const keepNotes = () => clearTimeout(closer);

/** A left edge for a box `w` px wide near `x`, kept 8 px inside the window. */
const clampX = (x: number, w: number) => Math.max(8, Math.min(x, document.documentElement.clientWidth - w - 8));

/** Where a mark is tried, in order (CSS data-place); `none` when no spot is free. */
export type MarkPlaces = readonly string[] | ((mark: HTMLElement) => readonly string[]);

/**
 * A game card's spots (calendarkit's GameCard, the matchup lanes' cards): in a calendar cell the bottom-right corner
 * left of the watch eyes' corner, then under the card, then the left; a Team List row's mark left of the season block
 * ("G27 18-8 W6"), left of the eyes; another list row's at the row's right end, left of the eyes.
 */
export const cardPlaces: MarkPlaces = (m) =>
  m.parentElement?.classList.contains('ck-season')
    ? ['season', 'season2']
    : m.closest('[role="gridcell"], .ck-lane-cell, .ck-mcell')
      ? ['br', 'br2', 'below-r', 'below-r2', 'bl', 'below-l']
      : m.closest('.ck-card-rail')
        ? ['end'] // the League List keeps this spot free: the mark never moves
        : ['end', 'end2', 'end3'];

/** The box a mark must stay inside and whose text it must not cover: its calendar cell, else its row / square. */
function boxOf(m: HTMLElement): Element {
  return m.closest('[role="gridcell"], .ck-lane-cell') ?? m.closest('.ck-card, .ck-cg, td, .ck-tip-day, .ck-series-sq') ?? m.parentElement ?? m;
}

const overlaps = (a: DOMRect, b: DOMRect) => b.width > 1 && b.height > 1 && b.left < a.right - 0.5 && b.right > a.left + 0.5 && b.top < a.bottom - 0.5 && b.bottom > a.top + 0.5;

/** Inside its box and over none of the box's text, pictures or icons (the watch eyes count; hover-only buttons don't). */
export function markFits(m: HTMLElement, box: Element): boolean {
  const r = m.getBoundingClientRect();
  const b = box.getBoundingClientRect();
  if (r.left < b.left - 0.5 || r.right > b.right + 0.5 || r.top < b.top - 0.5 || r.bottom > b.bottom + 0.5) return false;
  const skip = (n: Node) => m.contains(n) || !!(n instanceof Element ? n : n.parentElement)?.closest('.ck-copy-hover, .ck-sr');
  const walker = document.createTreeWalker(box, NodeFilter.SHOW_TEXT);
  for (let t = walker.nextNode(); t; t = walker.nextNode()) {
    if (!t.textContent?.trim() || skip(t)) continue;
    const range = document.createRange();
    range.selectNodeContents(t);
    if (typeof range.getClientRects !== 'function') continue;
    for (const q of range.getClientRects()) if (overlaps(r, q)) return false;
  }
  for (const e of box.querySelectorAll('img, svg')) if (!skip(e) && overlaps(r, e.getBoundingClientRect())) return false;
  return true;
}

function useMarkPlace(el: React.RefObject<HTMLElement | null>, places: MarkPlaces | undefined, on: boolean) {
  useLayoutEffect(() => {
    const m = el.current;
    if (!m || !places || !on) return;
    const box = boxOf(m);
    const place = () => {
      const list = typeof places === 'function' ? places(m) : places;
      for (const p of list) {
        m.dataset.place = p;
        if (markFits(m, box)) return;
      }
      m.dataset.place = 'none';
    };
    place();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(place);
    ro.observe(box);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `places` is a constant per call site
  }, [on]);
}

/** The three dots: filled where that space has text. */
export function NoteDots({ note }: { note: GameNote }) {
  const dots = noteDots(note);
  return (
    <span className="ck-note-dots" aria-hidden="true">
      {SLOTS.map((s, i) => (
        <i key={s} data-slot={s} data-on={dots[i] || undefined} />
      ))}
    </span>
  );
}

/**
 * The mark on one game, or nothing (no text in any space, the setting off, or no pop-up host on the page). `places`:
 * the spots to try (measured); none: CSS alone places it. `add`: a game without a note gets a "+" in the mark's spot,
 * shown only while its square is hovered (the pop-up squares), which opens the pinned pop-up.
 */
export function NoteMark({ game, places, className = '', add = false }: { game: ScheduleGame; places?: MarkPlaces; className?: string; add?: boolean }) {
  const note = useGameNote(game.gameId);
  const on = useNoteMarks();
  const hosted = useNotePopHosted();
  const el = useRef<HTMLSpanElement>(null);
  const shown = hosted && on && hasNoteText(note);
  useMarkPlace(el, places, shown);
  if (!hosted) return null;
  if (!shown) return add ? <NotePlus game={game} className={className} /> : null;
  const filled = filledSlots(note).map((s) => SLOT_LABEL[s]);
  const label = `Notes: ${filled.join(', ')}`;
  const pin = (e: MouseEvent | KeyboardEvent) => {
    e.preventDefault();
    e.stopPropagation();
    openNotes(game, e.currentTarget, true, true);
  };
  return (
    <span
      ref={el}
      className={`ck-note-mark${className}`}
      data-note-mark={game.gameId}
      data-testid="note-mark"
      data-dots={filled.join(' ').toLowerCase()}
      data-place={places ? 'none' : undefined}
      data-capture-exclude="true"
      data-no-marquee=""
      role="button"
      tabIndex={0}
      aria-label={label}
      onMouseEnter={(e) => openNotes(game, e.currentTarget, false)}
      onMouseLeave={leaveNotes}
      onFocus={(e) => openNotes(game, e.currentTarget, false)}
      onBlur={leaveNotes}
      onClick={pin}
      onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && pin(e)}
    >
      <span className="ck-note-n">N</span>
      <NoteDots note={note} />
    </span>
  );
}

/** The pop-up squares' hover-only "+" on a game without a note. */
function NotePlus({ game, className }: { game: ScheduleGame; className: string }) {
  return (
    <button
      type="button"
      className={`ck-note-plus${className}`}
      data-note-mark={game.gameId}
      data-testid="note-plus"
      data-capture-exclude="true"
      data-no-marquee=""
      title="Write a note on this game"
      aria-label="Write a note on this game"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        openNotes(game, e.currentTarget, true);
      }}
    >
      +
    </button>
  );
}

/** "+ note" (no note yet) or "Notes" at the end of a game's menu or pop-up: opens the pinned note pop-up. */
export function NoteAddButton({ game, className = 'ck-note-add', onOpen, menuItem = false }: { game: ScheduleGame; className?: string; /** the menu it is in closes */ onOpen?: () => void; /** a line of a menu (its arrow keys reach it) */ menuItem?: boolean }) {
  const note = useGameNote(game.gameId);
  const hosted = useNotePopHosted();
  if (!hosted) return null;
  const has = hasNoteText(note);
  return (
    <button
      type="button"
      className={className}
      data-testid="note-add"
      role={menuItem ? 'menuitem' : undefined}
      data-has={has || undefined}
      data-no-marquee=""
      onClick={(e) => {
        e.stopPropagation();
        openNotes(game, e.currentTarget, true);
        onOpen?.();
      }}
    >
      {has ? 'Notes' : '+ note'}
    </button>
  );
}

const fmtDay = (date: string) => dateFormat('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' }).format(Date.parse(`${date}T12:00:00Z`));

/** The pop-up's top line: "Tue, Nov 18 · BOS 113 @ 121 DET" (the score once final). The score has its own class and
    data-score, so a host that hides scores can hide it with one CSS rule. */
export function NoteGameLine({ game }: { game: ScheduleGame }) {
  const away = teamLabel(game.awayTeam);
  const home = teamLabel(game.homeTeam);
  const r = game.awayTeam.teamId ? finalScore(game, game.awayTeam.teamId) : undefined;
  return (
    <div className="ck-note-pop-head" data-testid="note-pop-head">
      <span className="ck-note-pop-date">{fmtDay(game.dateEt)}</span>
      <span className="ck-note-pop-match">
        {away}
        {r && (
          <>
            {' '}
            <span className="ck-note-pop-score" data-score="" data-testid="note-pop-score">
              {r.score}
            </span>
          </>
        )}{' '}
        @{' '}
        {r && (
          <>
            <span className="ck-note-pop-score" data-score="" data-testid="note-pop-score">
              {r.oppScore}
            </span>{' '}
          </>
        )}
        {home}
      </span>
    </div>
  );
}

/** The pop-up's body: each filled space (pinned: also the ones opened to write in), its label and its text. */
function NotePopBody({ game, pinned }: { game: ScheduleGame; pinned: boolean }) {
  const store = localNotesStore();
  const id = game.gameId;
  const note = useGameNote(id);
  // pinned: the spaces opened to write in (or written in) stay listed while the pop-up is open, even emptied
  const [open, setOpen] = useState<Slot[]>([]);
  const [focusSlot, setFocusSlot] = useState<Slot>();
  const filled = filledSlots(note);
  const shown = pinned ? SLOTS.filter((s) => filled.includes(s) || open.includes(s)) : filled;
  const fields = useRef(new Map<Slot, HTMLDivElement>());
  useEffect(() => {
    if (!focusSlot) return;
    fields.current.get(focusSlot)?.focus();
    setFocusSlot(undefined);
  }, [focusSlot]);
  const change = useCallback((slot: Slot) => (text: string, fmt: NoteFmt | undefined) => store.set(id, { [slot]: text, fmt } as Partial<GameNote>), [store, id]);
  const keep = (slot: Slot) => setOpen((o) => (o.includes(slot) ? o : [...o, slot]));
  return (
    <>
      {pinned && (
        <div className="ck-note-pop-slots" role="group" aria-label="Spaces">
          {SLOTS.map((s) => (
            <button
              key={s}
              type="button"
              className="ck-note-pop-slotbtn"
              data-testid={`note-pop-open-${s}`}
              data-filled={filled.includes(s) || undefined}
              aria-pressed={shown.includes(s)}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                keep(s);
                setFocusSlot(s);
              }}
            >
              {SLOT_LABEL[s]}
            </button>
          ))}
        </div>
      )}
      {pinned && !shown.length && <p className="ck-note-pop-hint">Pick a space to write in.</p>}
      {shown.length > 0 && (
        <div className="ck-note-pop-body" data-testid="note-pop-body">
          {shown.map((s) => (
            <div key={s} className="ck-note-pop-slot" data-testid="note-pop-slot" data-slot={s}>
              <span className="ck-note-pop-label">{SLOT_LABEL[s]}</span>
              {pinned ? (
                <div className="ck-note-pop-field" onFocus={() => keep(s)}>
                  <RichField
                    note={note}
                    slot={s}
                    label={`${SLOT_LABEL[s]} note, ${teamLabel(game.awayTeam)} at ${teamLabel(game.homeTeam)}`}
                    fieldRef={(d) => {
                      if (d) fields.current.set(s, d);
                      else fields.current.delete(s);
                    }}
                    onChange={change(s)}
                    onBlur={() => store.flush()}
                  />
                </div>
              ) : (
                <div className="ck-note-pop-text" data-testid="note-pop-text">
                  <RichText note={note} slot={s} />
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </>
  );
}

function NotePopBox({ state, allNotes }: { state: NotePopState; allNotes?: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  // below what opened it (above when there is no room), kept inside the window; placed again when it opens elsewhere
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const w = el.offsetWidth;
    const h = el.offsetHeight;
    el.style.left = `${clampX(state.x - w / 2, w)}px`;
    const below = state.bottom + 6;
    el.style.top = `${below + h <= window.innerHeight - 4 ? below : Math.max(4, state.top - h - 6)}px`;
  }, [state]);
  return (
    <div
      ref={ref}
      className="ck-note-pop"
      role="dialog"
      aria-label="Notes"
      data-testid="note-pop"
      data-game-id={state.game.gameId}
      data-pinned={state.pinned || undefined}
      data-capture-exclude="true"
      data-no-marquee=""
      onMouseEnter={keepNotes}
      onMouseLeave={leaveNotes}
      onClick={(e) => e.stopPropagation()}
    >
      <NoteGameLine game={state.game} />
      <NotePopBody key={`${state.game.gameId} ${state.pinned}`} game={state.game} pinned={state.pinned} />
      {allNotes && (
        <a
          className="ck-note-pop-all"
          data-testid="note-pop-all"
          href={`${window.location.pathname}?view=league&layout=notes`}
          onClick={(e) => {
            if (e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
            e.preventDefault();
            closeNotes();
            allNotes();
          }}
        >
          All my notes
        </a>
      )}
    </div>
  );
}

/**
 * The page's one note pop-up: mount it once (calendarkit's shell does). While none is mounted no mark is drawn.
 * Pinned, it closes on Escape or a press outside it (and outside the game's marks); unpinned, also on a scroll.
 * `allNotes`: the host's page of every note, linked at the pop-up's foot ("All my notes").
 */
export function NotePopHost({ allNotes }: { allNotes?: () => void } = {}) {
  const state = useSyncExternalStore(notePop.subscribe, notePop.get, notePop.get);
  useEffect(() => {
    notePopHosts.set(notePopHosts.get() + 1);
    return () => {
      notePopHosts.set(notePopHosts.get() - 1);
      closeNotes();
    };
  }, []);
  const pinned = !!state?.pinned;
  const gameId = state?.game.gameId;
  useEffect(() => {
    if (!gameId) return;
    const esc = (e: globalThis.KeyboardEvent) => e.key === 'Escape' && closeNotes();
    const outside = (e: PointerEvent) => {
      const t = e.target as Element;
      if (!t.closest?.('.ck-note-pop, .ck-style-bar') && t.closest?.('[data-note-mark]')?.getAttribute('data-note-mark') !== gameId) closeNotes();
    };
    const scrolled = (e: Event) => !(e.target instanceof Element && e.target.closest('.ck-note-pop')) && closeNotes();
    window.addEventListener('keydown', esc);
    if (pinned) window.addEventListener('pointerdown', outside, true);
    else window.addEventListener('scroll', scrolled, true);
    return () => {
      window.removeEventListener('keydown', esc);
      window.removeEventListener('pointerdown', outside, true);
      window.removeEventListener('scroll', scrolled, true);
    };
  }, [gameId, pinned]);
  return state ? <NotePopBox state={state} allNotes={allNotes} /> : null;
}
