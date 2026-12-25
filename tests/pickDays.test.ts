// CK-152: what each click of "Pick days" does, and every run of the season fits the longest stretch a page can hold.
import { describe, expect, it } from 'vitest';
import { pickDay } from '../src/components/pickDays';
import { daysBetween } from '../src/data/model';
import { teamRuns } from '../src/data/runs';
import { TEAMS } from '../src/data/teams';
import { STRETCH_MAX_DAYS, ZOOM_MAX_DAYS } from '../src/data/zoom';
import { data } from './feed';

describe('pickDay', () => {
  it('first, then last, in either order', () => {
    expect(pickDay(undefined, '2026-12-10')).toEqual({ first: '2026-12-10' });
    expect(pickDay('2026-12-10', '2026-12-19')).toEqual({ span: { from: '2026-12-10', to: '2026-12-19' } });
    expect(pickDay('2026-12-19', '2026-12-10')).toEqual({ span: { from: '2026-12-10', to: '2026-12-19' } });
  });
  it('the same day again takes it back; too many days pick nothing', () => {
    expect(pickDay('2026-12-10', '2026-12-10')).toEqual({ first: undefined });
    expect(pickDay('2026-12-10', '2026-12-23')).toHaveProperty('span');
    expect(pickDay('2026-12-10', '2026-12-24')).toEqual({ tooFar: ZOOM_MAX_DAYS + 1 });
  });
});

it('every road trip and homestand can be opened whole', () => {
  const longest = Math.max(...TEAMS.flatMap((t) => teamRuns(data, t.id).runs.map((r) => daysBetween(r.from, r.to) + 1)));
  expect(longest).toBeGreaterThan(ZOOM_MAX_DAYS);
  expect(longest).toBeLessThanOrEqual(STRETCH_MAX_DAYS);
});
