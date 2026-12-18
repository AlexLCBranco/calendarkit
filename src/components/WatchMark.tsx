// CK-91: a game's watch mark (set on the Slate: will watch / watched, live or recorded) shown read-only where the game
// is listed — the team calendar's cells (month, 2 weeks, 1 week, zoom), the Team List's rows and the League List's rows.
// Small eyes in their CK-80 look, absolutely placed in the card's corner (no row or cell grows); the hover says which.
// Stay away and the one bet are not shown here. Reads the page's notes store (localNotesStore) and follows its own game.

import { useCallback, useLayoutEffect, useRef, useSyncExternalStore } from 'react';
import { localNotesStore } from '../slate/notes';
import { markDef, normalizeMarks } from '../slate/marks';
import { Eyes, eyesState } from '../slate/MarksSpot';

/** The game's watch mark, with the part (a half / a quarter) in words, or undefined when none is set. */
export function watchMark(marks: readonly string[] | undefined) {
  const set = normalizeMarks(marks).map((id) => markDef(id)!);
  const w = set.find((m) => m.group === 'watch');
  if (!w) return undefined;
  const part = set.find((m) => m.group === 'part');
  return { watched: !!w.watched, recorded: !!w.recorded, ...(w.highlights ? { highlights: true } : {}), label: (part ? `${w.label} · ${part.label}` : w.label) + (w.tip ? `\n${w.tip}` : '') };
}

/** Calendar cells: the spots tried in order (CSS data-place); the first over nothing wins. None (a phone's tiny cell
    full of text): not shown there, rather than over the game's text. */
const PLACES = ['corner', 'below', 'below-left', 'top'] as const;
/** Over no text of the cell and inside it. */
function fits(m: HTMLElement, card: HTMLElement) {
  const r = m.getBoundingClientRect();
  const box = (card.closest('[role="gridcell"]') ?? card).getBoundingClientRect();
  if (r.left < box.left - 0.5 || r.right > box.right + 0.5 || r.top < box.top - 0.5 || r.bottom > box.bottom + 0.5) return false;
  const cell = card.closest('[role="gridcell"]') ?? card;
  for (const e of cell.querySelectorAll('*')) {
    if (m.contains(e) || e.children.length || e.closest('.ck-copy-hover, .ck-note-mark')) continue;
    const q = e.getBoundingClientRect();
    if (q.width > 0 && q.left < r.right - 0.5 && q.right > r.left + 0.5 && q.top < r.bottom - 0.5 && q.bottom > r.top + 0.5) return false;
  }
  return true;
}

export function WatchMark({ gameId }: { gameId: string }) {
  const store = localNotesStore();
  const marks = useSyncExternalStore(
    useCallback((fn: () => void) => store.subscribe(gameId, fn), [store, gameId]),
    () => store.get(gameId).marks,
  );
  const w = watchMark(marks);
  const el = useRef<HTMLSpanElement>(null);
  const on = !!w;
  useLayoutEffect(() => {
    const m = el.current;
    // calendar cells only (the month cell's card, or a phone's compact card in its day cell); list rows keep their CSS place
    const card = m?.closest<HTMLElement>('.ck-card');
    if (!m || !card || !(card.classList.contains('ck-mcell') || card.closest('[role="gridcell"]'))) return;
    const place = () => {
      for (const p of PLACES) {
        m.dataset.place = p;
        if (fits(m, card)) return;
      }
      m.dataset.place = 'none';
    };
    place();
    const ro = new ResizeObserver(place);
    ro.observe(card);
    return () => ro.disconnect();
  }, [on]);
  if (!w) return null;
  return (
    <span ref={el} className="ck-watch-mark" data-testid="watch-mark" data-state={eyesState(w.watched, w.recorded, false, w.highlights)} data-tip={w.label} aria-label={w.label} role="img">
      <Eyes watched={w.watched} recorded={w.recorded} highlights={w.highlights} />
    </span>
  );
}
