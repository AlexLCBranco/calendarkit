// Marquee selection of games, ported from Boardkit (src/features/board/useMarqueeSelection.ts): drag past a 4 px
// threshold to draw a box; every game it touches is selected live; Shift adds to the selection; a plain click clears
// it. The box is drawn by writing to its style (no React render per pointer move); only the set of selected game ids
// goes to a small store, and an unchanged set notifies nobody. Differences from Boardkit: rows here aren't
// draggable, so a drag may start on a game; mouse only (touch keeps scrolling); dragging near the top/bottom of a
// scrolling list scrolls it, and the box's start stays anchored to the content, so rows scrolled past stay selected
// (their last measured position is remembered — the League List unmounts days far off-screen). CK-111: a Shift +
// click on a game (no drag) adds it to the selection or takes it out, through this same code on every page with the box.

import { useSyncExternalStore, type RefObject } from 'react';

/** The selected game ids, outside React state so a change re-renders only its subscribers (highlight, bar). */
export interface SelectionStore {
  get(): ReadonlySet<string>;
  /** Replaces the selection; no-op (and no notification) when the set is unchanged. */
  set(ids: Iterable<string>): void;
  /** The Team Calendar's day cells the marquee touched (CK-79: "Zoom on these days"), sorted; empty elsewhere. */
  days(): readonly string[];
  setDays(days: Iterable<string>): void;
  clear(): void;
  subscribe(listener: () => void): () => void;
}

const EMPTY: ReadonlySet<string> = new Set();

const NO_DAYS: readonly string[] = [];

export function createSelectionStore(): SelectionStore {
  let current = EMPTY;
  let days = NO_DAYS;
  const listeners = new Set<() => void>();
  const store: SelectionStore = {
    get: () => current,
    days: () => days,
    setDays(list) {
      const next = [...new Set(list)].sort();
      if (next.length === days.length && next.every((d, i) => d === days[i])) return;
      days = next.length ? next : NO_DAYS;
      listeners.forEach((l) => l());
    },
    set(ids) {
      const next = new Set(ids);
      if (next.size === current.size && [...next].every((id) => current.has(id))) return;
      current = next.size ? next : EMPTY;
      listeners.forEach((l) => l());
    },
    clear: () => (store.set([]), store.setDays([])),
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
  return store;
}

export const useSelection = (store: SelectionStore) => useSyncExternalStore(store.subscribe, store.get, store.get);
export const useSelectionDays = (store: SelectionStore) => useSyncExternalStore(store.subscribe, store.days, store.days);

/** A Team Calendar's day cells (the zoom's days: CK-79); the measuring probe is no day. */
export const DAY_CELL = '.ck-team-grid .ck-day-cell[data-date]';

/** A cell's days: its date, or every day of a stretch view's rest strip (CK-150: `data-dates`). */
const daysOfCell = (el: HTMLElement) => el.dataset.dates?.split(' ') ?? [el.dataset.date!];

/** The dates of the day cells in `root` that the box (client px) touches. */
export function daysTouching(root: ParentNode, box: Box): string[] {
  const out: string[] = [];
  for (const el of root.querySelectorAll<HTMLElement>(DAY_CELL)) {
    const r = el.getBoundingClientRect();
    if (r.width && r.height && touches(box, r)) out.push(...daysOfCell(el));
  }
  return out;
}

/** Pointer travel (px) before a press becomes a marquee; less is a click (which clears the selection). */
export const MARQUEE_THRESHOLD = 4;
/** Auto-scroll: within this distance (px) of a scrolling list's top/bottom edge, up to MAX_SCROLL_STEP px per frame. */
export const SCROLL_EDGE = 48;
export const MAX_SCROLL_STEP = 28;

/** A press on any of these keeps doing its own job instead of starting a marquee. */
/** The matchup links (GameCard MatchLink): a press on one is a click or the start of a marquee. */
// a game link (the matchup), a team link (team names and logos) or a calendar day's number (CK-166): a marquee could start on them before
const GAME_LINK = '.ck-mlink, a.ck-tlink, a.ck-day-link';
/** A drag may start on these too (their click opens something, so the click that ends a drag is dropped): CK-152's run tags. */
const DRAG_THROUGH = `${GAME_LINK}, [data-tip-act]`;
const INTERACTIVE = 'button, a, input, label, select, textarea, [role="tab"], [role="option"], [role="listbox"], [data-capture-exclude="true"], [data-no-marquee], .ck-toolbar, .ck-header';
/** Selectable items: games (list rows, week-view lines, the game in a team calendar cell). Never days or rest rows. */
export const ITEM = '[data-game-id]';
/** Scrolling containers: items are clipped to them; the one a drag starts in auto-scrolls. */
export const SCROLLER = '[data-select-scroller]';

export interface Box {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

const touches = (a: Box, b: Box) => a.left < a.right && a.top < a.bottom && a.left <= b.right && a.right >= b.left && a.top <= b.bottom && a.bottom >= b.top;

/**
 * Ids of the games in `root` that the box (client px) touches, judged by what is visible: each game's rect is first
 * clipped to its scroller (or the viewport), so one scrolled out of view isn't selected. Games inside `anchor` (the
 * scroller the drag started in) are judged in that scroller's content coordinates instead, against `seen` (every
 * rect measured during this drag, kept for games that have since been unmounted), so rows scrolled past stay in.
 */
export function gamesTouching(root: ParentNode, box: Box, anchor?: HTMLElement, seen?: Map<string, Box>): string[] {
  const ids = new Set<string>();
  const clips = new Map<Element, DOMRect>();
  const view: Box = { left: 0, top: 0, right: window.innerWidth, bottom: window.innerHeight };
  const a = anchor?.getBoundingClientRect();
  const s = anchor?.scrollTop ?? 0;
  for (const el of root.querySelectorAll<HTMLElement>(ITEM)) {
    if (el.closest('.ck-team-probe')) continue;
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) continue;
    const scroller = el.closest(SCROLLER);
    if (anchor && a && seen && scroller === anchor) {
      seen.set(el.dataset.gameId!, { left: r.left, right: r.right, top: r.top - a.top + s, bottom: r.bottom - a.top + s });
      continue;
    }
    let clip: Box = view;
    if (scroller) {
      let c = clips.get(scroller);
      if (!c) clips.set(scroller, (c = scroller.getBoundingClientRect()));
      clip = { left: Math.max(c.left, view.left), top: Math.max(c.top, view.top), right: Math.min(c.right, view.right), bottom: Math.min(c.bottom, view.bottom) };
    }
    const visible = { left: Math.max(r.left, clip.left), top: Math.max(r.top, clip.top), right: Math.min(r.right, clip.right), bottom: Math.min(r.bottom, clip.bottom) };
    if (touches(visible, box)) ids.add(el.dataset.gameId!);
  }
  if (anchor && a && seen) {
    const inContent = { left: box.left, right: box.right, top: box.top - a.top + s, bottom: box.bottom - a.top + s };
    for (const [id, r] of seen) if (touches(r, inContent)) ids.add(id);
  }
  return [...ids];
}

/** What the marquee reads from a press: a React pointer event on the content area, or a native one on the page. */
export interface MarqueePress {
  button: number;
  isPrimary: boolean;
  pointerType: string;
  pointerId: number;
  clientX: number;
  clientY: number;
  shiftKey: boolean;
  target: EventTarget | null;
}

/** CK-111: form fields keep a Shift + click; on any other part of a game it selects the game. */
const FIELD = 'input, textarea, select, [contenteditable="true"]';

/** The game a Shift + click in `area` lands on (never the Team Calendar's measuring probe). */
export function gameAt(area: Element, target: Element): HTMLElement | undefined {
  if (target.closest(FIELD)) return undefined;
  const item = target.closest<HTMLElement>(ITEM);
  return item && area.contains(item) && !item.closest('.ck-team-probe') ? item : undefined;
}

/**
 * CK-111: a Shift + click on a game adds it to the selection, or takes it out if it is in; its Team Calendar day goes
 * with it (as a box around it would touch that day).
 */
export function toggleGame(store: SelectionStore, item: HTMLElement) {
  const id = item.dataset.gameId!;
  const day = item.closest<HTMLElement>(DAY_CELL)?.dataset.date;
  const ids = new Set(store.get());
  const days = new Set(store.days());
  if (ids.has(id)) {
    ids.delete(id);
    if (day) days.delete(day);
  } else {
    ids.add(id);
    if (day) days.add(day);
  }
  store.set(ids);
  store.setDays(days);
}

/** The next click inside `area` does nothing (it would open the game or team under it); only that click. */
export function swallowNextClick(area: Element) {
  const swallow = (e: MouseEvent) => {
    if (!(e.target instanceof Node) || !area.contains(e.target)) return;
    e.preventDefault();
    e.stopPropagation();
  };
  window.addEventListener('click', swallow, { capture: true, once: true });
  setTimeout(() => window.removeEventListener('click', swallow, { capture: true }), 0);
}

/**
 * CK-82: the scrolling list a press in empty space beside it belongs to: one the pressed element holds (the press is
 * around it, not on another panel) whose rows span the press's height, the nearest one sideways. A drag from there
 * scrolls that list at its edges, and its start stays on the list's content.
 */
export function besideScroller(area: Element, pressed: Element, x: number, y: number): HTMLElement | undefined {
  let best: HTMLElement | undefined;
  let bestGap = Infinity;
  for (const el of area.querySelectorAll<HTMLElement>(SCROLLER)) {
    if (!pressed.contains(el)) continue;
    const b = el.getBoundingClientRect();
    if (!b.width || !b.height || y < b.top || y > b.bottom) continue;
    const gap = x < b.left ? b.left - x : x > b.right ? x - b.right : 0;
    if (gap < bestGap) [best, bestGap] = [el, gap];
  }
  return best;
}

/**
 * Returns the `onPointerDown` for the views' content area. `box` is the (fixed-position) marquee element. A press in
 * the page's empty space outside the area (CK-82: the window's margins) is handed in with the area as `onArea`.
 * `shiftOnly` (CK-181, the Grid): a plain drag is the page's own, so a box needs Shift; a plain press still clears.
 */
export function useMarqueeSelection(store: SelectionStore, box: RefObject<HTMLDivElement | null>) {
  return function handlePointerDown(event: MarqueePress & { currentTarget?: EventTarget | null }, onArea?: HTMLElement, shiftOnly = false) {
    const area = onArea ?? (event.currentTarget as HTMLElement);
    const boxEl = box.current;
    const target = event.target;
    if (!boxEl || event.button !== 0 || !event.isPrimary || event.pointerType !== 'mouse') return;
    if (!(target instanceof Element)) return;
    // inside the area, or the empty page around it (an element that holds the area)
    if (!area.contains(target) && !target.contains(area)) return;
    // CK-111: Shift on a game selects it (or starts a box from it), whatever part of the game is pressed
    const shiftGame = event.shiftKey ? gameAt(area, target) : undefined;
    // a game link (the matchup) may start a marquee; other controls don't
    const control = target.closest(INTERACTIVE);
    if (control && !control.matches(GAME_LINK) && !shiftGame) return;
    if (shiftOnly && !event.shiftKey) return control ? undefined : store.clear();
    const own = target.closest<HTMLElement>(SCROLLER) ?? undefined;
    const scroller = own ?? besideScroller(area, target, event.clientX, event.clientY);
    if (own) {
      // a press on the list's own scrollbar scrolls it
      const b = own.getBoundingClientRect();
      if (event.clientX - b.left >= own.clientWidth || event.clientY - b.top >= own.clientHeight) return;
    }
    const additive = event.shiftKey;
    const base = additive ? [...store.get()] : [];
    const baseDays = additive ? store.days() : [];
    const start = { x: event.clientX, y: event.clientY };
    // The start point stays on the content it was pressed on: it follows the pressed element (the League List's
    // virtualizer changes scrollTop by itself to keep its top day in place, so scrollTop alone can't tell how far
    // the content moved), and the scroll offset only once that element is gone (unmounted far off-screen).
    const pressed = target;
    const anchor = { y: start.y, offset: start.y - pressed.getBoundingClientRect().top, scroll: scroller?.scrollTop ?? 0 };
    // a press beside a list (not in it) follows the list's scroll offset
    const startY = () => {
      if (pressed.isConnected && (own || !scroller)) {
        anchor.y = pressed.getBoundingClientRect().top + anchor.offset;
        anchor.scroll = scroller?.scrollTop ?? 0;
        return anchor.y;
      }
      return anchor.y - ((scroller?.scrollTop ?? 0) - anchor.scroll);
    };
    const pointer = { x: start.x, y: start.y };
    const seen = new Map<string, Box>();
    const previousUserSelect = document.body.style.userSelect;
    let drawing = false;
    let frame = 0;
    // a Shift + press would extend the page's text selection (on mousedown, which comes next) and move the focus
    const noTextSelect = (e: MouseEvent) => e.preventDefault();
    if (shiftGame) window.addEventListener('mousedown', noTextSelect, { capture: true, once: true });

    // One update per frame: auto-scroll, hit-test (all reads), then draw the box (writes).
    function update() {
      frame = 0;
      let step = 0;
      if (scroller) {
        const b = scroller.getBoundingClientRect();
        if (pointer.y < b.top + SCROLL_EDGE) step = -Math.min(MAX_SCROLL_STEP, Math.ceil((b.top + SCROLL_EDGE - pointer.y) / 2));
        else if (pointer.y > b.bottom - SCROLL_EDGE) step = Math.min(MAX_SCROLL_STEP, Math.ceil((pointer.y - b.bottom + SCROLL_EDGE) / 2));
        const before = scroller.scrollTop;
        if (step) scroller.scrollTop = before + step;
        if (scroller.scrollTop === before) step = 0; // at the end: stop
      }
      const y0 = startY();
      const rect = { left: Math.min(start.x, pointer.x), right: Math.max(start.x, pointer.x), top: Math.min(y0, pointer.y), bottom: Math.max(y0, pointer.y) };
      const ids = gamesTouching(area, rect, scroller, seen);
      // drawn inside the list it started in (the part scrolled away isn't on screen)
      const clip = scroller?.getBoundingClientRect();
      const top = clip ? Math.max(rect.top, clip.top) : rect.top;
      const bottom = clip ? Math.min(rect.bottom, clip.bottom) : rect.bottom;
      boxEl!.style.transform = `translate(${rect.left}px, ${top}px)`;
      boxEl!.style.width = `${rect.right - rect.left}px`;
      boxEl!.style.height = `${Math.max(0, bottom - top)}px`;
      store.set(additive ? [...base, ...ids] : ids);
      const days = daysTouching(area, rect);
      store.setDays(additive ? [...baseDays, ...days] : days);
      if (step) schedule(); // keep scrolling while the pointer rests at the edge
    }
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    function handlePointerMove(e: PointerEvent) {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      if (!drawing) {
        if (Math.hypot(pointer.x - start.x, pointer.y - start.y) < MARQUEE_THRESHOLD) return;
        drawing = true;
        // captured only once it is a drag: a plain click on a game link must reach the link
        area.setPointerCapture(event.pointerId);
        document.body.style.userSelect = 'none'; // no text highlight under the box
        window.getSelection()?.removeAllRanges();
        boxEl!.style.display = 'block';
      }
      schedule();
    }
    // a press on a logo would start the browser's own image drag (and cancel this one)
    const noNativeDrag = (e: DragEvent) => e.preventDefault();
    // wheel-scrolling mid-drag: the content moved under the box
    const handleScroll = () => drawing && schedule();

    function finish() {
      window.removeEventListener('pointermove', handlePointerMove, true);
      window.removeEventListener('pointerup', handlePointerUp, true);
      window.removeEventListener('pointercancel', finish, true);
      window.removeEventListener('scroll', handleScroll, true);
      window.removeEventListener('dragstart', noNativeDrag, true);
      window.removeEventListener('mousedown', noTextSelect, true);
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      if (area.hasPointerCapture(event.pointerId)) area.releasePointerCapture(event.pointerId);
      document.body.style.userSelect = previousUserSelect;
      boxEl!.style.display = 'none';
    }
    function handlePointerUp() {
      if (drawing && frame) {
        cancelAnimationFrame(frame);
        update(); // the last position counts
      }
      finish();
      // the click that ends a drag started on a game link or a run tag must not open it, nor a Shift + click anything under it
      if ((drawing && pressed.closest(DRAG_THROUGH)) || shiftGame) swallowNextClick(area);
      if (!drawing && shiftGame) {
        window.getSelection()?.removeAllRanges();
        toggleGame(store, shiftGame);
      }
      if (!drawing && !additive) store.clear();
    }

    // on the window: a press in the page's margin is outside the area until the drag captures the pointer
    window.addEventListener('pointermove', handlePointerMove, true);
    window.addEventListener('pointerup', handlePointerUp, true);
    window.addEventListener('pointercancel', finish, true);
    window.addEventListener('scroll', handleScroll, true);
    window.addEventListener('dragstart', noNativeDrag, true);
  };
}
