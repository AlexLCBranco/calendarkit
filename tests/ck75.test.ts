// CK-75: "today" turns over at 06:00 local, not at midnight, so the day doesn't jump while NBA games are still on.
import { describe, expect, it } from 'vitest';
import { DAY_TURNS_AT, nbaToday } from '../src/data/model';
import { nbaToday as kitToday } from '../src/slate';
import { nextMidnight } from '../src/components/clock';

describe('nbaToday', () => {
  it('05:59 is still yesterday, 06:00 is today, across a month end and a year end', () => {
    expect(DAY_TURNS_AT).toBe(6);
    const cases: [string, string, string][] = [
      // [instant, zone, today]
      ['2026-12-01T05:59:00Z', 'UTC', '2026-11-30'],
      ['2026-12-01T06:00:00Z', 'UTC', '2026-12-01'],
      ['2026-12-01T00:00:00Z', 'UTC', '2026-11-30'],
      ['2026-11-30T23:59:00Z', 'UTC', '2026-11-30'],
      ['2027-01-01T05:59:59Z', 'UTC', '2026-12-31'],
      ['2027-01-01T06:00:00Z', 'UTC', '2027-01-01'],
      // the owner's case: 00:20 on 13 Dec in São Paulo (UTC-3) while CLE – GSW of the 12th is live
      ['2026-12-13T03:20:00Z', 'America/Sao_Paulo', '2026-12-12'],
      ['2026-12-13T08:59:00Z', 'America/Sao_Paulo', '2026-12-12'], // 05:59
      ['2026-12-13T09:00:00Z', 'America/Sao_Paulo', '2026-12-13'], // 06:00
      ['2026-12-13T08:59:00Z', 'America/New_York', '2026-12-12'], // 03:59 in New York
      ['2026-12-13T11:00:00Z', 'America/New_York', '2026-12-13'],
    ];
    for (const [at, tz, want] of cases) expect(nbaToday(Date.parse(at), tz), `${at} ${tz}`).toBe(want);
  });

  it('the same function in the Slate kit (the gauntlet widget\'s today)', () => {
    expect(kitToday).toBe(nbaToday);
  });

  it('the clock\'s timer fires at the next 06:00, also on a DST day', () => {
    expect(new Date(nextMidnight(Date.parse('2026-11-15T22:00:00Z'), 'UTC', nbaToday)).toISOString()).toBe('2026-11-16T06:00:00.000Z');
    // 2027-03-14: New York springs forward at 02:00; 06:00 EDT is 10:00 UTC
    expect(new Date(nextMidnight(Date.parse('2027-03-14T05:00:00Z'), 'America/New_York', nbaToday)).toISOString()).toBe('2027-03-14T10:00:00.000Z');
  });
});
