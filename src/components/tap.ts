// CK-202: a finger on the public site. What a mouse shows on hover, a tap shows first (the pop-up stays, pinned, until a
// tap elsewhere); the next tap on the same thing does what a click does (follows its link). And a mark is small: a tap
// beside one, on nothing of its own, goes to the nearest within reach, so each has a finger's width around it.

import type { MouseEvent as ReactMouseEvent } from 'react';

/** What opens a pop-up on hover: the pop-up hooks' attributes (tooltip, series, streak, Cup). */
const MARKS = '[data-tip], [data-series-game], [data-streak], [data-cup-pop]';
/** What a tap does something with by itself. */
const OWN = 'a[href], button, input, select, textarea, label, summary, [role="button"], [role="tab"], [role="option"], [role="dialog"], [role="tooltip"]';
/** Half of the 40 px a finger gets. */
const REACH = 20;

/** The mark a tap at (x, y) is meant for: its middle at most REACH away each way, or its box under the finger; the nearest. One that takes no click (inside a day that is one tap) does not count. */
export function nearestMark(marks: Iterable<Element>, x: number, y: number): Element | undefined {
  let best: Element | undefined;
  let least = Infinity;
  for (const el of marks) {
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height || getComputedStyle(el).pointerEvents === 'none') continue;
    const [cx, cy] = [(r.left + r.right) / 2, (r.top + r.bottom) / 2];
    if (Math.abs(x - cx) > Math.max(REACH, r.width / 2) || Math.abs(y - cy) > Math.max(REACH, r.height / 2)) continue;
    const d = Math.hypot(Math.max(r.left - x, 0, x - r.right), Math.max(r.top - y, 0, y - r.bottom));
    if (d < least) [best, least] = [el, d];
  }
  return best;
}

const byFinger = (e: ReactMouseEvent) => (e.nativeEvent as PointerEvent).pointerType === 'touch';

/** A click in `root`: true when it was a tap that opened a pop-up instead of doing what the click does. */
export function tapShows(e: ReactMouseEvent, root: Element | null, pops: { tap(t: Element): boolean }[]): boolean {
  if (!root || !byFinger(e)) return false;
  const t = e.target as Element;
  const own = t.closest(OWN);
  let mark = t.closest(MARKS) ?? undefined;
  // a link or a button inside a row that has a tip: the row's tip is for the rest of the row
  if (own && mark !== own && mark?.contains(own)) return false;
  // beside a mark: on the row around it, or on nothing at all
  if (!own && (!mark || mark.clientHeight > 2 * REACH)) mark = nearestMark([...root.querySelectorAll(MARKS)].filter((m) => m !== mark && (!mark || mark.contains(m))), e.clientX, e.clientY) ?? mark;
  // a button does its own thing at once: its tip only names it
  if (!mark || mark.closest('button, label') || !pops.some((p) => p.tap(mark))) return false;
  e.stopPropagation();
  e.preventDefault();
  return true;
}
