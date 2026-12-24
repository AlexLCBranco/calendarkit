// One hover popup open at a time, across every popup hook (tooltip, streak, series) and every widget on the page:
// a hook that opens claims the gate, which closes the one open before it at once — moving from one element to another
// swaps popups in the same render, never two open, never a stuck one.
// CK-88: a click pins a popup. A pinned popup holds the gate against hovers (a hover elsewhere opens nothing until the
// pin ends); a click that pins another popup takes the gate by force, closing the pinned one (the pin moves).

/** The grace after the pointer leaves an element with a clickable popup, to travel into it; it closes after that. */
export const POPUP_GRACE_MS = 80;

let active: (() => void) | undefined;
let activePinned = false;
/** The holder's own word that the pointer is over it now (`holdPopup`). */
let activeHold: (() => boolean) | undefined;

/**
 * `close` (a hook's own, stable) asks for the gate; the previous holder closes. A hover (`force` false) is refused while
 * another hook's popup is pinned or under the pointer (`holdPopup`): returns false, and the caller opens nothing.
 */
export function claimPopup(close: () => void, force = false): boolean {
  if (active && active !== close) {
    if ((activePinned || activeHold?.()) && !force) return false;
    const prev = active;
    active = undefined;
    activePinned = false;
    activeHold = undefined;
    prev();
  }
  active = close;
  return true;
}

/** The holder `close` marks its popup pinned (or not). */
export function pinPopup(close: () => void, pinned: boolean) {
  if (active === close) activePinned = pinned;
}

/**
 * A popup that lets the pointer through to the page (the tooltip) says when the pointer is over it: what lies under it
 * then opens nothing by hover.
 */
export function holdPopup(close: () => void, held: (() => boolean) | undefined) {
  if (active === close) activeHold = held;
}

/** `close` gives the gate up (its popup closed). */
export function releasePopup(close: () => void) {
  if (active === close) {
    active = undefined;
    activePinned = false;
    activeHold = undefined;
  }
}

/** A click on a link (or inside one) follows it: the click pins nothing (CK-88: "the link keeps winning"). */
export const onLink = (t: Element) => !!t.closest?.('a[href]');
