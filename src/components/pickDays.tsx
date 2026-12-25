// "Pick days" (CK-152): a first and a last day clicked on a team's month open that stretch. The hint line under the
// month and the picked days' look, kept out of the grid's render: the day under the pointer lives in a store, so moving
// over the month re-renders one <style>, never a game card.

import { addDays } from '../data/model';
import { spanLength, spanOf, zoomDayHead, zoomRange, ZOOM_MAX_DAYS } from '../data/zoom';
import { useValue, type ValueStore } from './valueStore';

export interface DayPick {
  /** The first day clicked (none yet: undefined). */
  first?: string;
  onDay: (date: string) => void;
}

/** What a click on `date` does: the first day, the first day taken back, a stretch (either order), or too far away. */
export function pickDay(first: string | undefined, date: string): { first?: string } | { span: { from: string; to: string } } | { tooFar: number } {
  if (!first) return { first: date };
  const span = spanOf([first, date]);
  if (!span) return { first: undefined };
  const n = spanLength(span);
  return n > ZOOM_MAX_DAYS ? { tooFar: n } : { span };
}

/** The line under the month: how to zoom in or, while picking, which click is next. */
export function MonthHint({ pick, over }: { pick?: DayPick; over: ValueStore<string> }) {
  return (
    <p className={`ck-month-hint${pick ? ' ck-month-hint-on' : ''}`} data-testid="month-hint" role={pick ? 'status' : undefined}>
      {pick ? pick.first ? <LastDay first={pick.first} over={over} /> : 'Click the first day' : 'Drag over days to zoom in'}
    </p>
  );
}

function LastDay({ first, over }: { first: string; over: ValueStore<string> }) {
  const date = useValue(over);
  const next = date ? pickDay(first, date) : undefined;
  if (next && 'tooFar' in next) return <>{`${next.tooFar} days: ${ZOOM_MAX_DAYS} at most`}</>;
  if (next && 'span' in next) return <>{`${zoomRange(next.span)} · ${spanLength(next.span)} days`}</>;
  return <>{`From ${zoomDayHead(first)}: click the last day`}</>;
}

/** The first day outlined, the days up to the pointer tinted, the days too far away dimmed. */
export function PickStyle({ first, over }: { first: string; over: ValueStore<string> }) {
  const date = useValue(over);
  const cell = (d: string) => `.ck-picking .ck-day-cell[data-date="${d}"]`;
  const next = date ? pickDay(first, date) : undefined;
  const span = next && 'span' in next ? next.span : { from: first, to: first };
  const tint = Array.from({ length: spanLength(span) }, (_, i) => cell(addDays(span.from, i))).join(',');
  const near = Array.from({ length: 2 * ZOOM_MAX_DAYS - 1 }, (_, i) => `[data-date="${addDays(first, i + 1 - ZOOM_MAX_DAYS)}"]`).join(',');
  return (
    <style>
      {`${tint} { background-image: linear-gradient(rgb(78 161 255 / 0.2), rgb(78 161 255 / 0.2)); }
${cell(first)} { outline: 2px solid var(--ck-accent); outline-offset: -2px; }
.ck-picking .ck-day-cell:not(${near}) { opacity: 0.35; cursor: not-allowed; }`}
    </style>
  );
}
