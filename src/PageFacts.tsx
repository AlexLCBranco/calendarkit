// The bottom line's facts (CK-132): the time zone every time is in and when the data was updated, at its left; and, once
// the data is older than 36 h, an orange strip in its middle. Part of the app shell (SiteFooter draws the line), so it
// is on every page and in no picture.

import { useEffect, useState } from 'react';
import { STALE_AFTER_MS } from './components/calendarState';
import { CLOCK_TICK_EVENT, ClockProvider, useClock, useClockValue } from './components/clock';
import { dateFormat, nbaToday } from './data/model';

const whenOf = (t: number, timeZone?: string) => dateFormat('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone }).format(t);

/** The data's age (ms) once it is past 36 h, else 0. One timeout makes the clock read the time as it crosses (it has no minute tick). */
function useStaleAge(t: number, now: number): number {
  const valid = !Number.isNaN(t);
  const age = useClockValue((n) => (valid && n - t > STALE_AFTER_MS ? n - t : 0), now);
  useEffect(() => {
    const left = t + STALE_AFTER_MS - Date.now();
    if (!valid || age || left <= 0 || left > 2 ** 31 - 1) return;
    const id = setTimeout(() => window.dispatchEvent(new Event(CLOCK_TICK_EVENT)), left + 50);
    return () => clearTimeout(id);
  }, [t, valid, age]);
  return age;
}

function Facts({ timeZone, updatedAt, now }: { timeZone: string; updatedAt?: string; now: number }) {
  const t = updatedAt ? Date.parse(updatedAt) : NaN;
  const age = useStaleAge(t, now);
  const when = Number.isNaN(t) ? undefined : whenOf(t, timeZone);
  const days = Math.floor(age / 86_400_000);
  const old = days >= 2 ? `${days} days` : `${Math.floor(age / 3_600_000)} hours`;
  const strip = `⚠ Data is ${old} old (updated ${when}): the daily update may have failed — recent scores and games may be missing`;
  return (
    <>
      <span className="app-facts">
        <span data-testid="tz-note">Times in your time zone ({timeZone})</span>
        {when && (
          <>
            {' · '}
            <span className={age ? 'app-stale' : undefined} data-testid="data-updated" title={age ? 'Data is more than 36 hours old: the daily update may have failed.' : undefined}>
              Data updated {when}
            </span>
          </>
        )}
      </span>
      {/* so a stopped daily update can't go unnoticed: it takes the line's free middle, and covers nothing */}
      {!!age && (
        <span className="app-stale-strip" role="status" data-testid="stale-banner" title={strip}>
          {strip}
        </span>
      )}
    </>
  );
}

/** `now`: a fixed clock for tests; default: live. */
export function PageFacts({ now, ...p }: { timeZone: string; updatedAt?: string; now?: number }) {
  const clock = useClock(now, p.timeZone, nbaToday);
  const [openedAt] = useState(() => clock.get());
  return (
    <ClockProvider clock={clock}>
      <Facts {...p} now={now ?? openedAt} />
    </ClockProvider>
  );
}
