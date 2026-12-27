// @vitest-environment jsdom
// The browser tab's title follows the page, most specific part first: every destination and view, a day or team
// change, and back / forward (pageTitle.ts; the app shell sets it on every navigation and popstate).
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CalendarView, type ViewSnapshot } from '../src/components/CalendarView';
import { pageTitle } from '../src/pageTitle';
import { data } from './feed';
import { goTo, pickScope } from './nav';
import raw from './fixtures/feed-2026-10-23.json';

afterEach(cleanup);

const NOW = Date.parse('2026-11-15T15:00:00Z');
const XL = { width: 1600, height: 1000 };
const tabs = (name: string) => within(screen.getByRole('tablist', { name }));
const click = (list: string, name: string) => fireEvent.click(tabs(list).getByRole('tab', { name }));

function open(initial = {}) {
  const snaps: ViewSnapshot[] = [];
  render(<CalendarView data={data} size={XL} now={NOW} timeZone="UTC" initial={{ date: '2026-11-13', ...initial }} onNavigate={(snap) => snaps.push(snap)} />);
  return () => pageTitle(snaps.at(-1)!);
}

describe('pageTitle: every view', () => {
  it('league, slate, team (month, weeks, list), Cup tabs, Standings', () => {
    const title = open();
    expect(title()).toBe('League · Nov 13 — CalendarKit');
    fireEvent.click(within(screen.getByTestId('date-block')).getByLabelText('Next day'));
    expect(title()).toBe('League · Nov 14 — CalendarKit');
    goTo('Slate');
    expect(title()).toBe('Slate · Nov 14 — CalendarKit');
    // CK-107: the Notes page has no day
    click('Slate page', 'Notes');
    expect(title()).toBe('Notes — CalendarKit');
    click('Slate page', 'Slate');
    expect(title()).toBe('Slate · Nov 14 — CalendarKit');
    goTo('Schedule');
    click('Layout', 'Calendar');
    expect(title()).toBe('League · Nov 14 – 20 — CalendarKit'); // the day shown is the first of the seven (CK-59)
    click('Layout', 'Grid');
    expect(title()).toBe('Grid · Nov 14 – 20 — CalendarKit'); // CK-154
    pickScope('Boston Celtics');
    expect(title()).toBe('BOS schedule · Today — CalendarKit'); // the month that holds today (CK-186)
    fireEvent.click(within(screen.getByTestId('date-block')).getByLabelText('Next month'));
    expect(title()).toBe('BOS schedule · Dec 2026 — CalendarKit');
    pickScope('Miami Heat');
    expect(title()).toBe('MIA schedule · Today — CalendarKit');
    click('Span', '1 week');
    expect(title()).toMatch(/^MIA schedule · (Today|\w{3} \d+ – (\d+|\w{3} \d+)) — CalendarKit$/);
    click('Layout', 'List');
    expect(title()).toBe('MIA schedule · Today — CalendarKit');
    goTo('Cup');
    expect(title()).toBe('Cup standings — CalendarKit');
    click('Cup view', 'Schedule');
    expect(title()).toBe('Cup schedule — CalendarKit');
    goTo('Standings');
    expect(title()).toBe('Standings — CalendarKit');
  });

  it('crossing a month or a year: "Nov 30 – Dec 6" (League from its date, CK-59), "Dec 2026 – Jan 2027"', () => {
    const base = { state: { mode: 'league', layout: 'calendar', teamId: 1610612738, date: '2026-11-30', tvOnly: false, showRest: true, teamSpan: 'month' }, leagueMonth: '2026-11', teamMonth: '2026-12', teamWeek: '2026-11-29', teamListMonth: '2026-12', teamListTo: '2027-01', cup: { tab: 'standings', list: 'league', by: 'group' }, at: '2026-11-30', label: '' } as ViewSnapshot;
    expect(pageTitle(base)).toBe('League · Nov 30 – Dec 6 — CalendarKit');
    expect(pageTitle({ ...base, state: { ...base.state, mode: 'team', layout: 'list' } })).toBe('BOS schedule · Dec 2026 – Jan 2027 — CalendarKit');
    expect(pageTitle({ ...base, state: { ...base.state, mode: 'team', teamSpan: 2 } })).toBe('BOS schedule · Nov 29 – Dec 12 — CalendarKit');
    expect(pageTitle({ ...base, state: { ...base.state, mode: 'cup' }, cup: { ...base.cup, tab: 'history', hs: 2024 } })).toBe('Cup history · 2024 — CalendarKit');
  });
});

describe('the app sets document.title on every navigation, back and forward included', () => {
  beforeEach(() => {
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(1600);
    vi.stubGlobal('fetch', async () => new Response(JSON.stringify(raw), { status: 200 }));
    (window as { __ckOpenDate?: string }).__ckOpenDate = '2026-11-13';
    window.history.replaceState(null, '', '/calendar/?view=league&layout=list');
    document.title = 'CalendarKit — NBA schedule';
  });
  afterEach(() => {
    delete (window as { __ckOpenDate?: string }).__ckOpenDate;
    vi.unstubAllGlobals();
  });

  it('load, a day step, a team, back, forward', async () => {
    const { App } = await import('../src/App');
    render(<App />);
    await screen.findByRole('tablist', { name: 'Layout' });
    expect(document.title).toBe('League · Nov 13 — CalendarKit');
    fireEvent.click(within(screen.getByTestId('date-block')).getByLabelText('Next day'));
    expect(document.title).toBe('League · Nov 14 — CalendarKit');
    pickScope('Boston Celtics');
    expect(document.title).toMatch(/^BOS schedule · \w{3} 202\d — CalendarKit$/);
    await act(async () => {
      window.history.back();
      await new Promise((r) => window.addEventListener('popstate', r, { once: true }));
    });
    expect(document.title).toBe('League · Nov 14 — CalendarKit');
    await act(async () => {
      window.history.forward();
      await new Promise((r) => window.addEventListener('popstate', r, { once: true }));
    });
    expect(document.title).toMatch(/^BOS schedule · /);
  });
});
