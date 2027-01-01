// The widget's hover popup, from the season-series popup: opens over an element carrying
// `attr`, below it (above when there is no room), stays open while the pointer is on the element or on the popup — so
// its rows can be clicked —, closes POPUP_GRACE_MS after the pointer leaves (the trip into the popup), and on Escape;
// never in a copied image (data-capture-exclude). It starts no timer at rest. The series popup and the streak popup
// both use it. Whether it is open is kept in a ref as well as in state: a fast sweep fires the next mouseover before
// React re-renders, and a handler reading only the state saw "closed" and never scheduled the close (a stuck popup).
// One popup at a time across every hook (popupGate).

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode, type SyntheticEvent } from 'react';
import { claimPopup, onLink, pinPopup, POPUP_GRACE_MS, releasePopup } from './popupGate';
import { clampX } from './tooltip';
import { drawScaled, popScale } from './popScale';

export const POPUP_CLOSE_MS = POPUP_GRACE_MS;

/**
 * A click on the element pins the popup (CK-88, every popup; it was the Standings cells' game lists only, CK-18) — it
 * stays when the pointer leaves, until Escape, a click outside it or another click on the element; a click on another
 * element moves the pin. A click on a link pins nothing (the link is followed). `box.pin: false` turns the click pin
 * off; `box.pinInside`: the element's own click does something else (it is a link), and a click inside the popup pins.
 */
export function useHoverPopup(attr: string, render: (value: string, close: () => void) => ReactNode, box: { className: string; label: string; testId: string; pin?: boolean; /** a click inside the popup pins it (its element's own click does something else) */ pinInside?: boolean; /** where it sits: by `anchor` (default: the element itself), over it first when `above` (CK-170; default: under it first) */ place?: (el: Element) => { anchor: Element; above: boolean } }) {
  const [open, setOpen] = useState<{ value: string; x: number; top: number; bottom: number; above?: boolean; /** --slate-pop-scale (CK-66) */ s: number }>();
  const ref = useRef<HTMLDivElement>(null);
  const closer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const isOpen = useRef(false);
  const pinned = useRef(false);
  const [isPinned, setPinned] = useState(false);
  const [close] = useState(() => {
    const c = () => {
      clearTimeout(closer.current);
      if (!isOpen.current) return;
      isOpen.current = false;
      pinned.current = false;
      setPinned(false);
      releasePopup(c);
      setOpen(undefined);
    };
    return c;
  });
  const keep = () => clearTimeout(closer.current);
  const later = () => {
    keep();
    if (pinned.current) return;
    if (isOpen.current) closer.current = setTimeout(close, POPUP_GRACE_MS);
  };
  const over = (e: { target: EventTarget }) => {
    const t = e.target as Element;
    if (ref.current?.contains(t)) return keep();
    const el = t.closest?.(`[${attr}]`);
    if (!el) return later();
    // pinned: another element's popup waits for the pin to end
    if (pinned.current && el.getAttribute(attr) !== open?.value) return;
    // another hook's pinned popup: the same
    if (!claimPopup(close)) return;
    keep();
    isOpen.current = true;
    const at = box.place?.(el);
    const r = (at?.anchor ?? el).getBoundingClientRect();
    const above = at?.above;
    const value = el.getAttribute(attr)!;
    const s = popScale(el);
    setOpen((o) => (o && o.value === value && o.top === r.top && o.x === r.left + r.width / 2 && o.s === s ? o : { value, above, x: r.left + r.width / 2, top: r.top, bottom: r.bottom, s }));
  };
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || !open) return;
    // placed by its drawn size (CK-66: --slate-pop-scale)
    const { w, h } = drawScaled(el, open.s);
    el.style.left = `${clampX(open.x - w / 2, w)}px`;
    const below = open.bottom + 6;
    const over = open.top - h - 6;
    // over its element only where it covers nothing of the top bar
    if (open.above && over >= (document.querySelector('[data-testid="top-bar"]')?.getBoundingClientRect().bottom ?? 0) + 4) el.style.top = `${over}px`;
    else el.style.top = `${below + h <= window.innerHeight - 4 ? below : Math.max(4, over)}px`;
  });
  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && close();
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [open, close]);
  // a pinned popup closes on a press outside it and its element
  useEffect(() => {
    if (!isPinned) return;
    const outside = (e: PointerEvent) => {
      const t = e.target as Element;
      if (!ref.current?.contains(t) && !t.closest?.(`[${attr}]`)) close();
    };
    window.addEventListener('pointerdown', outside, true);
    return () => window.removeEventListener('pointerdown', outside, true);
  }, [isPinned, attr, close]);
  const pinOn = box.pin ?? !box.pinInside;
  const click = (e: SyntheticEvent) => {
    if (!pinOn) return;
    const t = e.target as Element;
    const el = t.closest?.(`[${attr}]`);
    if (!el || ref.current?.contains(t) || onLink(t)) return;
    if (pinned.current && open?.value === el.getAttribute(attr)) return close();
    pin(el);
  };
  const pin = (el: Element) => {
    pinned.current = false;
    // the pin takes the gate from any other popup, pinned or not
    claimPopup(close, true);
    over({ target: el });
    pinned.current = true;
    setPinned(true);
    pinPopup(close, true);
  };
  /** CK-202: a finger has no hover: pins the popup of what was tapped, a link's too; false when there is none, or it is open already. */
  const tap = (t: Element) => {
    const el = ref.current?.contains(t) ? null : t.closest(`[${attr}]`);
    if (!el || (pinned.current && open?.value === el.getAttribute(attr))) return false;
    pin(el);
    return true;
  };
  const pinHere = () => {
    keep();
    pinned.current = true;
    setPinned(true);
    pinPopup(close, true);
  };
  useEffect(() => close, [close]);
  const content = open ? render(open.value, close) : null;
  return {
    close,
    tap,
    handlers: {
      onMouseOver: over,
      onFocus: (e: SyntheticEvent) => ((e.target as Element).closest?.(`[${attr}]`) || ref.current?.contains(e.target as Node) ? over(e) : undefined),
      onMouseLeave: later,
      onClick: click,
    },
    node: content && (
      <div ref={ref} className={box.className} role="dialog" aria-label={box.label} data-testid={box.testId} data-pinned={isPinned || undefined} data-capture-exclude="true" onMouseEnter={keep} onMouseLeave={later} onClick={box.pinInside ? pinHere : undefined}>
        {content}
      </div>
    ),
  };
}
