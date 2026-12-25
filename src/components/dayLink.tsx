// A team calendar's day number is the way to that day's games of every team: All teams › List on that date (CK-166).
// A link only under a `DayListContext` provider (CalendarView, which handles every number with its one capture-phase
// click handler, `dayLinkTarget`); elsewhere (images, tests without a host) the plain text it always was.

import { createContext, useContext, type ReactNode } from 'react';
import { fmtDate } from './widget';

/** The League List's URL for a day. */
export const DayListContext = createContext<((date: string) => string) | undefined>(undefined);

export const DAY_LINK_SELECTOR = '[data-day-link]';

/** The day of the number an event happened on, or undefined. */
export function dayLinkTarget(target: EventTarget | null): string | undefined {
  const el = target instanceof Element ? target.closest<HTMLElement>(DAY_LINK_SELECTOR) : null;
  return el?.dataset.dayLink || undefined;
}

/** A day's number (or date) in a team calendar: only its own letters are the link, never the box around them. */
export function DayLink({ date, children }: { date: string; children: ReactNode }) {
  const href = useContext(DayListContext);
  if (!href) return <>{children}</>;
  return (
    <a className="ck-day-link" href={href(date)} data-day-link={date} data-testid="day-link" draggable={false} tabIndex={-1} title={`All games on ${fmtDate(date, { weekday: 'short', month: 'short', day: 'numeric' })}`}>
      {children}
    </a>
  );
}
