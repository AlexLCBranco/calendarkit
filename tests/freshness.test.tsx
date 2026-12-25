// @vitest-environment jsdom
// Data freshness: "Data updated <date, time>" beside the time zone on the bottom line (viewer's zone, from the feed's
// meta.time), orange with a tooltip and an orange strip once older than 36 h; the loader keeps meta.time; the app's "Try again" after a failed load.

import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import raw from './fixtures/feed-2026-10-23.json';
import { PageFacts } from '../src/PageFacts';
import { loadCalendarData } from '../src/data/load';

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const UPDATED = '2026-10-23T11:29:41.2941Z';
const T = Date.parse(UPDATED);
const H = 3_600_000;
const stamp = () => screen.getByTestId('data-updated');
const view = (now: number, timeZone: string, updatedAt: string | null = UPDATED) =>
  render(<PageFacts now={now} timeZone={timeZone} updatedAt={updatedAt ?? undefined} />);

describe('"Data updated" stamp', () => {
  it('shows the feed time in the viewer\'s zone, muted, after the time zone', () => {
    view(T + H, 'America/Sao_Paulo');
    expect(stamp().textContent).toBe('Data updated Oct 23, 08:29');
    expect(stamp().classList).not.toContain('app-stale');
    expect(stamp().title).toBe('');
    expect(stamp().parentElement!.textContent).toBe('Times in your time zone (America/Sao_Paulo) · Data updated Oct 23, 08:29');
    cleanup();
    view(T + H, 'America/New_York');
    expect(stamp().textContent).toBe('Data updated Oct 23, 07:29');
    cleanup();
    view(T + H, 'Asia/Tokyo');
    expect(stamp().textContent).toBe('Data updated Oct 23, 20:29');
  });

  it('turns orange with a tooltip once the data is older than 36 hours', () => {
    const { rerender } = view(T + 36 * H - 60_000, 'UTC');
    expect(stamp().classList).not.toContain('app-stale');
    rerender(<PageFacts now={T + 36 * H + 60_000} timeZone="UTC" updatedAt={UPDATED} />);
    expect(stamp().classList).toContain('app-stale');
    expect(stamp().title).toMatch(/more than 36 hours old.*daily update may have failed/);
  });

  it('no stamp without a feed time: the time zone alone', () => {
    view(T + H, 'UTC', null);
    expect(screen.queryByTestId('data-updated')).toBeNull();
    expect(screen.getByTestId('tz-note')).toBeTruthy();
  });

  it('a feed time that turns unreadable (or readable) between renders: the stamp goes (or comes), the rest stays', () => {
    const props = { now: T + H, timeZone: 'UTC' };
    const r = render(<PageFacts {...props} updatedAt={UPDATED} />);
    expect(stamp()).toBeTruthy();
    r.rerender(<PageFacts {...props} updatedAt="not a date" />);
    expect(screen.queryByTestId('data-updated')).toBeNull();
    expect(screen.getByTestId('tz-note')).toBeTruthy();
    r.rerender(<PageFacts {...props} updatedAt={UPDATED} />);
    expect(stamp().textContent).toBe('Data updated Oct 23, 11:29');
  });
});

describe('loader', () => {
  it('keeps the feed\'s own timestamp (meta.time)', async () => {
    const d = await loadCalendarData('/x.json', (async () => new Response(JSON.stringify(raw))) as unknown as typeof fetch);
    expect(d.updatedAt).toBe(raw.meta.time);
  });
});

describe('app: Try again after a failed load', () => {
  it('shows the error with a "Try again" button; clicking it loads the schedule', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(Date.parse('2026-10-23T15:00:00Z'));
    let calls = 0;
    vi.stubGlobal('fetch', async () => (++calls === 1 ? new Response('down', { status: 503 }) : new Response(JSON.stringify(raw), { status: 200 })));
    vi.resetModules(); // a fresh loader: its in-memory cache holds the earlier test's data
    const { App } = await import('../src/App');
    render(<App />);
    expect((await screen.findByRole('alert')).textContent).toMatch(/HTTP 503/);
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByTestId('top-bar')).toBeTruthy();
    expect(screen.queryByRole('alert')).toBeNull();
    expect(calls).toBe(2);
  });
});

describe('stale-data strip', () => {
  const banner = () => screen.queryByTestId('stale-banner');
  it('none while the data is under 36 hours old', () => {
    view(T + 36 * H - 60_000, 'UTC');
    expect(banner()).toBeNull();
  });
  it('past 36 hours: a strip with the age and the update time, all of it in its tooltip where it is cut short', () => {
    view(T + 37 * H, 'UTC');
    expect(banner()!.textContent).toMatch(/Data is 37 hours old \(updated Oct 23, 11:29\): the daily update may have failed/);
    expect(banner()!.title).toBe(banner()!.textContent);
    cleanup();
    view(T + 3 * 24 * H + H, 'UTC');
    expect(banner()!.textContent).toMatch(/Data is 3 days old/);
  });
  it('none without a feed time', () => {
    view(T + 5 * 24 * H, 'UTC', null);
    expect(banner()).toBeNull();
  });
});
