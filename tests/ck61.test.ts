// CK-61: a big day's count from today, and the next big day off screen within 14 days.
import { describe, expect, it } from 'vitest';
import { countdown, daysUntil, nextBigDay, NEXT_BIG_DAY_WITHIN } from '../src/data/holidays';
import { addDays } from '../src/data/model';
import { data } from './feed';

const week = (start: string) => Array.from({ length: 7 }, (_, i) => addDays(start, i));

describe('countdown', () => {
  it('today, tomorrow, in N days; nothing for a past day', () => {
    expect(countdown('2027-01-18', '2027-01-18')).toBe('today');
    expect(countdown('2027-01-17', '2027-01-18')).toBe('tomorrow');
    expect(countdown('2027-01-14', '2027-01-18')).toBe('in 4 days');
    expect(countdown('2027-01-19', '2027-01-18')).toBeUndefined();
    expect(daysUntil('2026-12-31', '2027-01-01')).toBe(1); // across a year
    expect(daysUntil('2027-03-13', '2027-03-15')).toBe(2); // across a clock change
  });
});

describe('nextBigDay', () => {
  it('the next big day not on screen, 14 days or fewer away (MLK Day 2027-01-18)', () => {
    expect(nextBigDay(data, '2027-01-06', week('2027-01-06'))).toEqual({ date: '2027-01-18', label: 'MLK Day', days: 12 });
    expect(nextBigDay(data, '2027-01-04', week('2027-01-04'))).toEqual({ date: '2027-01-18', label: 'MLK Day', days: 14 });
    expect(NEXT_BIG_DAY_WITHIN).toBe(14);
  });

  it('nothing when the next one is 15 days away or more', () => {
    expect(nextBigDay(data, '2027-01-03', week('2027-01-03'))).toBeUndefined();
  });

  it('skips the days on screen and takes the next one after them; only one', () => {
    // on screen Jan 12–18 (MLK Day in it): the next is Presidents' Day? 2027-02-15 is too far: nothing
    expect(nextBigDay(data, '2027-01-12', week('2027-01-12'))).toBeUndefined();
    // Dec 11 with Dec 11–17 on screen: Christmas, 14 days away
    expect(nextBigDay(data, '2026-12-11', week('2026-12-11'))).toEqual({ date: '2026-12-25', label: 'Christmas', days: 14 });
  });

  it('counts to Christmas, never to Christmas Eve (CK-118)', () => {
    // Dec 15 with Dec 15–21 on screen: both Dec 24 and 25 are ahead
    expect(nextBigDay(data, '2026-12-15', week('2026-12-15'))).toEqual({ date: '2026-12-25', label: 'Christmas', days: 10 });
    // Christmas Eve itself, on a week further on
    expect(nextBigDay(data, '2026-12-24', week('2026-12-26'))).toEqual({ date: '2026-12-25', label: 'Christmas', days: 1 });
  });

  it('a past big day is never announced', () => {
    expect(nextBigDay(data, '2026-12-26', week('2026-12-30'))?.date).not.toBe('2026-12-25');
  });
});
