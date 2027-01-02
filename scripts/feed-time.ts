// The time in the NBA's schedule feed (meta.time): New York's wall clock with a "Z" after it, although it is not UTC
// (read 2027-01-01: a download at 18:40 UTC said 13:35). And the rule of a morning's snapshot (CK-203): the night's last
// game ends around 06:30 UTC, so a snapshot from MORNING_FROM_UTC on has every result of the night.

/** Hour (UTC) from which a snapshot holds the whole night. The day's first timer is at 09:07. */
export const MORNING_FROM_UTC = 8;
/** Hour (UTC) by which the day's snapshot must be there; the last timer is at 12:07, the alarm's first look after it at 12:17. */
export const MORNING_BY_UTC = 12;

const NY = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' });

/** meta.time as the instant it means (ms UTC); NaN when it is not a time. */
export function feedInstant(time: string): number {
  const wall = /^\d{4}-\d\d-\d\dT/.test(time) ? Date.parse(time) : NaN;
  if (Number.isNaN(wall)) return NaN;
  // New York is 4 or 5 h behind UTC: read its clock 5 h later and take the difference
  const guess = wall + 5 * 3600_000;
  const p = Object.fromEntries(NY.formatToParts(guess).map((x) => [x.type, Number(x.value)]));
  const shown = Date.UTC(p.year!, p.month! - 1, p.day!, p.hour!, p.minute!, p.second!);
  return guess - (shown - Math.floor(wall / 1000) * 1000);
}

const atHour = (now: number, hour: number) => {
  const d = new Date(now);
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), hour);
};

/** Is this snapshot from the morning of `now`'s UTC day (or later that day). */
export const isThisMornings = (time: string, now: number) => feedInstant(time) >= atHour(now, MORNING_FROM_UTC);

/** Is it late enough in the day for its snapshot to be there. */
export const morningIsDue = (now: number) => now >= atHour(now, MORNING_BY_UTC);

/**
 * Should a new download replace the saved snapshot: when anything but its time changed, or when the saved one is not
 * this morning's. The feed's time is new in every download, so without this each of the day's three runs would commit and
 * start a deployment for nothing.
 */
export function worthSaving(before: string | undefined, after: string, now: number): boolean {
  if (!before) return true;
  const read = (text: string) => {
    const j = JSON.parse(text) as { meta?: { time?: string } };
    const time = String(j.meta?.time);
    return { time, rest: JSON.stringify({ ...j, meta: { ...j.meta, time: '' } }) };
  };
  try {
    const old = read(before);
    return old.rest !== read(after).rest || !isThisMornings(old.time, now);
  } catch {
    return true;
  }
}
