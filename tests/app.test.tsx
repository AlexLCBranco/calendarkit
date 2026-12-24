// @vitest-environment jsdom
// App shell: the "Rotations ↗" action is offered only once ROTATIONKIT_BASE_URL is a real URL.

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import raw from './fixtures/feed-2026-10-23.json';
import { isRotationkitConfigured, ROTATIONKIT_PLACEHOLDER } from '../src/private/rotationkit';
import { pickScope, scopeTeam } from './nav';

// The shell reads rotationkit (private, through src/gate.ts) through this mock so each test can pick the base URL.
const rk = vi.hoisted(() => ({ base: '' }));
vi.mock('../src/private/rotationkit', async (importOriginal) => {
  const real = await importOriginal<typeof import('../src/private/rotationkit')>();
  return {
    ...real,
    get ROTATIONKIT_BASE_URL() {
      return rk.base;
    },
    isRotationkitConfigured: (base?: string) => real.isRotationkitConfigured(base ?? rk.base),
    openGameHandler: () => (real.isRotationkitConfigured(rk.base) ? (id: string) => void window.open(real.rotationkitUrl(id, rk.base), '_blank', 'noopener') : undefined),
  };
});

const { App } = await import('../src/App');

// Oct 21 games are long over at this time; the app opens on that day through the e2e hook.
const NOW = Date.parse('2026-10-23T15:00:00Z');
const PAST_DAY_GAMES = (raw.leagueSchedule.gameDates as { games: { gameId: string; gameDateEst: string }[] }[])
  .flatMap((d) => d.games)
  .filter((g) => g.gameDateEst.startsWith('2026-10-21') && g.gameId.startsWith('002'));

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(NOW);
  vi.stubGlobal('fetch', async () => new Response(JSON.stringify(raw), { status: 200 }));
  window.history.replaceState(null, '', '/?view=league&date=2026-10-21');
});
afterEach(() => {
  delete (window as { __ckOpenDate?: string }).__ckOpenDate;
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

// The Oct 21 section (the only day the list shows).
const pastDay = () => document.querySelector<HTMLElement>('[data-day="2026-10-21"]')!;
const renderApp = async () => {
  (window as { __ckOpenDate?: string }).__ckOpenDate = '2026-10-21';
  render(<App />);
  await screen.findAllByRole('article');
  expect(within(pastDay()).getAllByRole('article')).toHaveLength(PAST_DAY_GAMES.length);
};

describe('isRotationkitConfigured', () => {
  it('false for the placeholder (or anything that is not an http(s) URL), true for a real URL', () => {
    expect(isRotationkitConfigured(ROTATIONKIT_PLACEHOLDER)).toBe(false);
    expect(isRotationkitConfigured('')).toBe(false);
    expect(isRotationkitConfigured('rotationkit.vercel.app')).toBe(false);
    expect(isRotationkitConfigured('https://rotationkit.vercel.app')).toBe(true);
    expect(isRotationkitConfigured('http://localhost:5173/')).toBe(true);
  });
});

describe('App: rotationkit action', () => {
  it('placeholder base URL: no Rotations action, even for finished games', async () => {
    rk.base = ROTATIONKIT_PLACEHOLDER;
    await renderApp();
    expect(screen.queryAllByTestId('open-game')).toHaveLength(0); // anywhere in the list
    expect(document.body.textContent).not.toMatch(/Rotations/);
  });

  it('real base URL: action on finished games, opens BASE/?game=<gameId> via onOpenGame', async () => {
    rk.base = 'https://rotationkit.example.app';
    const open = vi.spyOn(window, 'open').mockImplementation(() => null);
    await renderApp();
    const buttons = within(pastDay()).getAllByTestId('open-game');
    expect(buttons).toHaveLength(PAST_DAY_GAMES.length);
    const id = buttons[0]!.closest('article')!.getAttribute('data-game-id');
    fireEvent.click(buttons[0]!);
    expect(open).toHaveBeenCalledWith(`https://rotationkit.example.app/?game=${id}`, '_blank', 'noopener');
  });
});

describe('App: URL state for the List | Calendar switch', () => {
  const open = async (search: string) => {
    rk.base = ROTATIONKIT_PLACEHOLDER;
    window.history.replaceState(null, '', `/${search}`);
    render(<App />);
    await screen.findByRole('tablist', { name: 'Layout' });
  };
  const selected = (name: string) => screen.getByRole('tab', { name }).getAttribute('aria-selected') === 'true';

  it('old ?view=team links open Team → Calendar', async () => {
    await open('?view=team&team=BOS');
    expect(scopeTeam() !== undefined && selected('Calendar')).toBe(true);
    expect(screen.getByRole('region', { name: 'Celtics schedule' })).toBeTruthy();
  });

  it('old ?view=league links open League → List, on the date in the URL (CK-128); with none, on today', async () => {
    await open('?view=league&date=2026-11-14');
    expect(scopeTeam() === undefined && selected('List')).toBe(true);
    expect(screen.getByTestId('day-title').textContent).toMatch(/^Sat, Nov 14$/);
    cleanup();
    await open('?view=league');
    expect(screen.getByTestId('day-title').textContent).toMatch(/^Fri, Oct 23$/); // NOW
  });

  it('a bookmark with a date opens on that date (CK-128, the owner’s choice), in the List and in the week view; the rest of the URL counts', async () => {
    await open('?view=league&layout=list&date=2026-10-22');
    expect(screen.getByTestId('day-title').textContent).toMatch(/^Thu, Oct 22$/);
    cleanup();
    await open('?view=league&layout=calendar&date=2026-12-01');
    fireEvent.click(screen.getByRole('tab', { name: 'List' }));
    expect(window.location.search).toMatch(/view=league&layout=list/); // the rest of the URL counted
    expect(screen.getByTestId('day-title').textContent).toMatch(/^Tue, Dec 1$/); // the URL's Dec 1
    // The address names the day on show
    expect(new URLSearchParams(window.location.search).get('date')).toBe('2026-12-01');
  });

  it('new links: ?view=team&layout=list and ?view=league&layout=calendar', async () => {
    await open('?view=team&layout=list&team=MIA');
    expect(screen.getByRole('region', { name: 'Heat games' })).toBeTruthy();
    cleanup();
    await open('?view=league&layout=calendar&date=2026-11-02');
    expect(screen.getByRole('region', { name: /^(League week|Month navigator)$/ })).toBeTruthy(); // by width
  });

  it('CK-154: layout=grid is All teams’ alone; a team with it opens the Calendar, a matchup its List (CK-155)', async () => {
    const { readUrlState } = await import('../src/App');
    expect(readUrlState('?view=league&layout=grid').layout).toBe('grid');
    expect(readUrlState('?view=team&layout=grid&team=BOS').layout).toBe('calendar');
    expect(readUrlState('?view=matchup&layout=grid&game=0022600026').layout).toBe('list');
    expect(readUrlState('?view=matchup&game=0022600026').layout).toBe('list');
    expect(readUrlState('?view=matchup&layout=calendar&game=0022600026').layout).toBe('calendar');
  });

  it('a team link’s on= date is read (v1.35.0 bug: the check had no backslashes, so on= never matched)', async () => {
    const { readUrlState } = await import('../src/App');
    expect(readUrlState('?view=team&layout=list&team=MIA&on=2026-11-15').teamDate).toBe('2026-11-15');
    expect(readUrlState('?view=team&on=dddd-dd-dd').teamDate).toBeUndefined();
    expect(readUrlState('?view=team&on=2026-11-1').teamDate).toBeUndefined();
  });

  it('CK-58: an old link with weeks=2 opens the league calendar (one week, no error) and the address drops it', async () => {
    const { readUrlState } = await import('../src/App');
    const s = readUrlState('?view=league&layout=calendar&date=2026-11-15&weeks=2');
    expect(s).toMatchObject({ mode: 'league', layout: 'calendar', date: '2026-11-15' });
    expect('weeks' in s).toBe(false);
    await open('?view=league&layout=calendar&date=2026-11-15&weeks=2');
    expect(screen.queryByRole('tab', { name: '2 weeks' })).toBeNull();
    fireEvent.click(screen.getByRole('tab', { name: 'List' }));
    expect(window.location.search).not.toMatch(/weeks=/);
  });

  it('the layout and the TV filter are written to the URL and kept across League ↔ Team', async () => {
    await open('?view=league&date=2026-11-14');
    fireEvent.click(screen.getByRole('tab', { name: 'Calendar' }));
    expect(window.location.search).toMatch(/view=league&layout=calendar/);
    pickScope('Atlanta Hawks');
    expect(window.location.search).toMatch(/view=team&layout=calendar/);
    fireEvent.click(screen.getByLabelText('TV games only'));
    expect(window.location.search).toMatch(/tv=1/);
    fireEvent.click(screen.getByRole('tab', { name: 'List' }));
    expect(window.location.search).toMatch(/view=team&layout=list/);
    expect(window.location.search).toMatch(/tv=1/);
  });

  it('"Show rest days" is on at every load and never remembered: unchecking lasts until a reload (round 7, 2.2)', async () => {
    const { readUrlState } = await import('../src/App');
    // nothing in a link can force it either way (old links had rest=1; none had rest=0, but neither counts now)
    for (const q of ['', '&rest=1', '&rest=0']) expect(readUrlState(`?view=team&layout=list&team=BOS${q}`).showRest).toBeUndefined();
    // desktop width (jsdom has no layout: the shell would measure 0 px and use the phone layout, which has no toggle)
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(1200);
    const box = () => screen.getByLabelText('Show rest days') as HTMLInputElement;
    for (const q of ['', '&rest=1', '&rest=0']) {
      await open(`?view=team&layout=list&team=BOS${q}`);
      expect(box().checked, `opened with "${q}"`).toBe(true);
      expect(document.querySelectorAll('[data-rest]').length).toBeGreaterThan(3); // one month's
      cleanup();
    }
    localStorage.clear();
    sessionStorage.clear();
    await open('?view=team&layout=list&team=BOS');
    fireEvent.click(box());
    expect(box().checked).toBe(false);
    expect(document.querySelectorAll('[data-rest]')).toHaveLength(0);
    // stays off while the page is open (another team too), and nothing is saved anywhere
    pickScope('Miami Heat');
    expect(box().checked).toBe(false);
    expect(window.location.search).not.toMatch(/rest/);
    expect([localStorage.length, sessionStorage.length, document.cookie]).toEqual([0, 0, '']);
    // a reload (the same URL) brings it back on
    const url = window.location.search;
    cleanup();
    await open(url);
    expect(box().checked).toBe(true);
  });
});
