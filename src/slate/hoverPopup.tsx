// The widget's hover popup, from the season-series popup: opens over an element carrying
// `attr`, below it (above when there is no room), stays open while the pointer is on the element or on the popup — so
// its rows can be clicked —, closes POPUP_GRACE_MS after the pointer leaves (the trip into the popup), and on Escape;
// never in a copied image (data-capture-exclude). It starts no timer at rest. The series popup and the streak popup
// both use it. Whether it is open is kept in a ref as well as in state: a fast sweep fires the next mouseover before
// React re-renders, and a handler reading only the state saw "closed" and never scheduled the close (a stuck popup).
// One popup at a time across every hook (popupGate).

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode, type SyntheticEvent } from 'react';
import { claimPopup, POPUP_GRACE_MS, releasePopup } from './popupGate';
import { clampX } from './tooltip';
import { drawScaled, popScale } from './popScale';

export const POPUP_CLOSE_MS = POPUP_GRACE_MS;

/**
 * `box.pin`: a click on the element pins the popup (`box.pinInside`: a click inside the popup does) — it stays when the pointer leaves, until Escape, a click outside it
 * or another click on the element (the Standings cells' game lists, CK-18).
 */
export function useHoverPopup(attr: string, render: (value: string, close: () => void) => ReactNode, box: { className: string; label: string; testId: string; pin?: boolean; /** a click inside the popup pins it (its element's own click does something else) */ pinInside?: boolean }) {
  const [open, setOpen] = useState<{ value: string; x: number; top: number; bottom: number; /** --slate-pop-scale (CK-66) */ s: number }>();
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
  const over = (e: SyntheticEvent) => {
    const t = e.target as Element;
    if (ref.current?.contains(t)) return keep();
    const el = t.closest?.(`[${attr}]`);
    if (!el) return later();
    // pinned: another element's popup waits for the pin to end
    if (pinned.current && el.getAttribute(attr) !== open?.value) return;
    keep();
    claimPopup(close);
    isOpen.current = true;
    const r = el.getBoundingClientRect();
    const value = el.getAttribute(attr)!;
    const s = popScale(el);
    setOpen((o) => (o && o.value === value && o.top === r.top && o.x === r.left + r.width / 2 && o.s === s ? o : { value, x: r.left + r.width / 2, top: r.top, bottom: r.bottom, s }));
  };
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || !open) return;
    // placed by its drawn size (CK-66: --slate-pop-scale)
    const { w, h } = drawScaled(el, open.s);
    el.style.left = `${clampX(open.x - w / 2, w)}px`;
    const below = open.bottom + 6;
    el.style.top = `${below + h <= window.innerHeight - 4 ? below : Math.max(4, open.top - h - 6)}px`;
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
  const click = (e: SyntheticEvent) => {
    if (!box.pin) return;
    const el = (e.target as Element).closest?.(`[${attr}]`);
    if (!el || ref.current?.contains(e.target as Node)) return;
    if (pinned.current && open?.value === el.getAttribute(attr)) return close();
    pinned.current = false;
    over(e);
    pinned.current = true;
    setPinned(true);
  };
  const pinHere = () => {
    keep();
    pinned.current = true;
    setPinned(true);
  };
  useEffect(() => close, [close]);
  const content = open ? render(open.value, close) : null;
  return {
    close,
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
