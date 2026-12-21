// The shell's own part of the top bar: the page history's ← →. The destinations' controls are not here: each destination
// renders its own into the bar's slots (destination.tsx).

import type { PageHistory } from './calendarState';
import { useValue } from './valueStore';

/**
 * The page history's ← →, at the far left of the top bar — long arrows in one joined pill, unlike the
 * date block's round ‹ › (a day); greyed out when there is nothing there; the tooltip names the page.
 */
export function PageArrows({ h: { labels, onBack, onForward } }: { h: PageHistory }) {
  const h = { ...useValue(labels), onBack, onForward };
  return (
    <span className="ck-hist" role="group" aria-label="Page history" data-testid="page-history">
      <button type="button" className="ck-hist-btn" aria-label={h.back ? `Back to ${h.back}` : 'Back'} title={h.back ? `Back to ${h.back}` : 'Nothing to go back to'} disabled={!h.back} onClick={h.onBack} data-testid="page-back">
        ←
      </button>
      <button type="button" className="ck-hist-btn" aria-label={h.forward ? `Forward to ${h.forward}` : 'Forward'} title={h.forward ? `Forward to ${h.forward}` : 'Nothing to go forward to'} disabled={!h.forward} onClick={h.onForward} data-testid="page-forward">
        →
      </button>
    </span>
  );
}
