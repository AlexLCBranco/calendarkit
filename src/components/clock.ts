// The widget's clock: a ValueStore with the time, read by what depends on today's date (the day strip's today, the
// Today buttons, the views that follow midnight) and the stale-data stamp, so a change re-renders those only.
// No minute tick any more — the countdowns it fed are gone. It moves when "today" next turns over (nbaToday: 06:00
// local; one timeout, worked out in the widget's zone, so DST days are right), when the page comes back from sleep, a background
// tab or the back/forward cache, and when a test asks (CLOCK_TICK_EVENT). Nothing runs between those moments.

import { createContext, createElement, useContext, useEffect, useState, useSyncExternalStore, type ReactNode } from 'react';
import { createValueStore, type ValueStore } from './valueStore';

/** A test can make the clock read the time now: `window.dispatchEvent(new Event(CLOCK_TICK_EVENT))`. */
export const CLOCK_TICK_EVENT = 'ck-clock-tick';

/**
 * The first moment after `now` whose date (`localDate`, in `timeZone`: the app passes nbaToday) differs from now's:
 * the next turn of the day, found by bisection (to the millisecond) so it is right on 23- and 25-hour days.
 */
export function nextMidnight(now: number, timeZone: string | undefined, localDate: (ms: number, tz?: string) => string): number {
  const today = localDate(now, timeZone);
  let lo = now;
  let hi = now + 26 * 3_600_000; // past any next midnight
  while (hi - lo > 1) {
    const mid = lo + Math.floor((hi - lo) / 2);
    if (localDate(mid, timeZone) === today) lo = mid;
    else hi = mid;
  }
  return hi;
}

/** The clock: `fixed` (tests, replays) never moves; otherwise Date.now() at load, at each turn of the day and on waking. */
export function useClock(fixed: number | undefined, timeZone: string | undefined, localDate: (ms: number, tz?: string) => string): ValueStore<number> {
  const [store] = useState(() => createValueStore(fixed ?? Date.now()));
  useEffect(() => {
    if (fixed !== undefined) {
      store.set(fixed);
      return;
    }
    let timer: ReturnType<typeof setTimeout>;
    const read = () => {
      const now = Date.now();
      store.set(now);
      clearTimeout(timer);
      // one timeout to the next turn of the day (+50 ms, so the date has changed when it fires)
      timer = setTimeout(read, nextMidnight(now, timeZone, localDate) - now + 50);
    };
    // back from sleep, a background tab or the back/forward cache: timers may have been held back
    const wake = () => document.visibilityState === 'visible' && read();
    read();
    window.addEventListener(CLOCK_TICK_EVENT, read);
    document.addEventListener('visibilitychange', wake);
    window.addEventListener('pageshow', wake);
    return () => {
      clearTimeout(timer);
      window.removeEventListener(CLOCK_TICK_EVENT, read);
      document.removeEventListener('visibilitychange', wake);
      window.removeEventListener('pageshow', wake);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- localDate is a pure helper; a new function identity must not restart the clock
  }, [fixed, store, timeZone]);
  return store;
}

const ClockContext = createContext<ValueStore<number> | undefined>(undefined);
export const ClockProvider = ({ clock, children }: { clock: ValueStore<number>; children: ReactNode }) => createElement(ClockContext.Provider, { value: clock }, children);
export const useClockStore = () => useContext(ClockContext);

/** A value derived from the clock: the component re-renders only when it changes (e.g. today's date). */
export function useClockValue<T>(derive: (now: number) => T, fallback: number): T {
  const clock = useClockStore();
  return useSyncExternalStore(clock?.subscribe ?? noSubscribe, () => derive(clock?.get() ?? fallback));
}
const noSubscribe = () => () => {};

/**
 * A minute tick for a countdown on show (the Slate page's "First tip-off in 2h 14m"): Date.now(), re-read at each
 * minute boundary while `active`; nothing runs when it isn't (the clock above still has no minute tick of its own).
 */
export function useMinuteTick(active: boolean): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return;
    let timer: ReturnType<typeof setTimeout>;
    const read = () => {
      const t = Date.now();
      setNow(t);
      timer = setTimeout(read, 60_000 - (t % 60_000) + 20);
    };
    read();
    return () => clearTimeout(timer);
  }, [active]);
  return now;
}

/** "First tip-off in 2h 14m" (or "in 14m", "in 1d 3h") until `first` (ms); undefined once it has started. */
export function firstTipText(first: number | undefined, now: number): string | undefined {
  if (first === undefined || now >= first) return undefined;
  const mins = Math.ceil((first - now) / 60_000);
  const d = Math.floor(mins / 1440);
  const h = Math.floor((mins % 1440) / 60);
  const m = mins % 60;
  return `First tip-off in ${d ? `${d}d ${h}h` : h ? `${h}h ${m}m` : `${m}m`}`;
}
