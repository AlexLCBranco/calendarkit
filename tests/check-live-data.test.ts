// The live data freshness alarm (scripts/check-live-data.ts) and the data cache header that bounds how long
// the gauntlet's edge may keep serving an old snapshot after a deploy.

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { freshnessProblems, liveMetaTime } from '../scripts/check-live-data';
import { feedInstant, worthSaving } from '../scripts/feed-time';

const NOW = Date.parse('2026-11-05T19:00:00Z');
// meta.time is New York's clock with a "Z": 13:23 there is 18:23 UTC

describe('freshnessProblems', () => {
  it('passes when the live site serves the latest snapshot, or one less than a day older', () => {
    expect(freshnessProblems({ live: '2026-11-05T13:23:25.2325Z', latest: '2026-11-05T13:23:25.2325Z', now: NOW })).toEqual([]);
    expect(freshnessProblems({ live: '2026-11-04T13:30:00Z', latest: '2026-11-05T13:23:25Z', now: NOW })).toEqual([]);
  });
  it('fails when the live data is more than 1 day behind the latest snapshot', () => {
    const p = freshnessProblems({ live: '2026-11-03T13:00:00Z', latest: '2026-11-05T13:23:25Z', now: NOW });
    expect(p).toHaveLength(1);
    expect(p[0]).toMatch(/48\.4 h behind the latest snapshot.*didn't reach production/);
  });
  it('fails when the live file can\'t be read', () => {
    expect(freshnessProblems({ live: 'HTTP 404', latest: '2026-11-05T13:23:25Z', now: NOW })[0]).toMatch(/can't be read \(HTTP 404\)/);
  });
  it('fails when the latest snapshot itself is more than 2 days old (the daily job stopped)', () => {
    const p = freshnessProblems({ live: '2026-11-03T11:00:00Z', latest: '2026-11-03T11:00:00Z', now: NOW });
    expect(p).toEqual([expect.stringMatching(/56\.0 h old: the daily schedule update has stopped/)]);
  });
});

// CK-203
describe('the snapshot of this morning', () => {
  const at = (now: string, latest: string) => freshnessProblems({ live: latest, latest, now: Date.parse(now) });
  it('reads the feed time as New York, winter and summer', () => {
    expect(new Date(feedInstant('2027-01-01T13:35:57.3557Z')).toISOString()).toBe('2027-01-01T18:35:57.355Z');
    expect(new Date(feedInstant('2026-10-22T07:00:00Z')).toISOString()).toBe('2026-10-22T11:00:00.000Z');
    expect(feedInstant('undefined')).toBeNaN();
  });
  it('is red from 12:00 UTC when the newest snapshot is from before this morning', () => {
    const yesterday = '2026-12-31T13:17:26Z'; // 18:17 UTC
    expect(at('2027-01-01T11:59:00Z', yesterday)).toEqual([]);
    expect(at('2027-01-01T12:17:00Z', yesterday)).toEqual([expect.stringMatching(/no snapshot of this morning by 12:00 UTC: the latest is from 2026-12-31T18:17:26/)]);
    // taken at 03:10 UTC, with games still on
    expect(at('2027-01-01T12:17:00Z', '2026-12-31T22:10:00Z')).toHaveLength(1);
  });
  it('is green with the snapshot of any of the three timers', () => {
    for (const t of ['2027-01-01T04:07:30Z', '2027-01-01T05:37:30Z', '2027-01-01T07:07:30Z']) expect(at('2027-01-01T12:17:00Z', t), t).toEqual([]);
  });
});

describe('what a run saves', () => {
  const snap = (time: string, score = 0) => JSON.stringify({ meta: { time }, leagueSchedule: { score } });
  const now = Date.parse('2027-01-01T12:09:00Z');
  it('a second run of the morning with only a new time saves nothing; a changed game does', () => {
    expect(worthSaving(snap('2027-01-01T04:05:00Z'), snap('2027-01-01T07:05:00Z'), now)).toBe(false);
    expect(worthSaving(snap('2027-01-01T04:05:00Z'), snap('2027-01-01T07:05:00Z', 1), now)).toBe(true);
  });
  it('the first run of the morning always saves, so the data never looks old on a day without games', () => {
    expect(worthSaving(snap('2026-12-31T13:17:00Z'), snap('2027-01-01T04:05:00Z'), now)).toBe(true);
    expect(worthSaving(undefined, snap('2027-01-01T04:05:00Z'), now)).toBe(true);
    expect(worthSaving('not json', snap('2027-01-01T04:05:00Z'), now)).toBe(true);
  });
});

describe('liveMetaTime', () => {
  it('reads meta.time with a fresh query and no-cache; reports HTTP and network errors as text', async () => {
    const urls: string[] = [];
    const ok = (async (u: string, init?: RequestInit) => {
      urls.push(u);
      expect((init?.headers as Record<string, string>)['cache-control']).toBe('no-cache');
      return new Response(JSON.stringify({ meta: { time: 'T' } }));
    }) as unknown as typeof fetch;
    expect(await liveMetaTime('https://x.test/s.json', ok)).toBe('T');
    expect(urls[0]).toMatch(/^https:\/\/x\.test\/s\.json\?fresh=\d+$/);
    expect(await liveMetaTime('https://x.test/s.json', (async () => new Response('', { status: 503 })) as unknown as typeof fetch)).toBe('HTTP 503');
    expect(await liveMetaTime('https://x.test/s.json', (async () => Promise.reject(new Error('ENOTFOUND'))) as unknown as typeof fetch)).toBe('error: ENOTFOUND');
  });
});

describe('wiring', () => {
  it('the daily job has three timers, none on the full hour, all before the alarm of 12:17 UTC (CK-203)', () => {
    const crons = [...readFileSync('.github/workflows/schedule-update.yml', 'utf8').matchAll(/cron: '(\d+) (\d+) \* \* \*'/g)].map((m) => `${m[2]}:${m[1]}`);
    expect(crons).toEqual(['9:7', '10:37', '12:7']);
  });
  it('runs every 4 hours on its own schedule, not in CI\'s live job (Vercel requests are a budget)', () => {
    expect(readFileSync('.github/workflows/data-freshness.yml', 'utf8')).toMatch(/cron: '17 \*\/4 \* \* \*'[\s\S]*npx tsx scripts\/check-live-data\.ts/);
    expect(readFileSync('.github/workflows/ci.yml', 'utf8')).not.toContain('check-live-data');
  });
  it('the snapshot may be served stale for minutes, not a day, after a deploy', () => {
    // was stale-while-revalidate=86400: through the gauntlet's rewrite, the first visitor after a quiet spell got the
    // previous day's snapshot (X-Vercel-Cache: STALE) while the edge refetched
    const v = JSON.parse(readFileSync('vercel.json', 'utf8')) as { headers: { source: string; headers: { key: string; value: string }[] }[] };
    const data = v.headers.filter((h) => h.source.includes('/data/'));
    expect(data).toHaveLength(2);
    for (const h of data) {
      const cc = h.headers.find((x) => x.key === 'Cache-Control')!.value;
      // (`\\d` in a template string: a plain `\d` is just "d", and the check then read 0 + 0 and always passed)
      const n = (k: string) => Number(new RegExp(`${k}=(\\d+)`).exec(cc)?.[1] ?? NaN);
      expect(n('max-age'), cc).toBeGreaterThan(0);
      expect(n('max-age') + n('stale-while-revalidate')).toBeLessThanOrEqual(600);
    }
  });
});
