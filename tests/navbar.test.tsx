// @vitest-environment jsdom
// The header's and page rows' controls and what they do: the main sections (CK-48) and each section's parts; Schedule's
// date block (‹ date › · calendar · Today, in every view), List · Calendar and the team box; the Cup's pages; the
// Standings' column sets; Go anywhere, Options, the Key and Share. Which controls exist and what they do is
// tested, never where they sit (the layout's own checks are e2e/nav.spec.ts).
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { CalendarView } from '../src/components/CalendarView';
import { cupNights, cupStageLabel } from '../src/data/cupSchedule';
import { data } from './feed';
import { clearScope, goTo, pickScope, scopeTeam } from './nav';
import { TEAM } from './synthetic';
import { setHideCupTab } from '../src/components/cupTab';
import { SEARCH_EXAMPLES } from '../src/components/nav';

afterEach(cleanup);

const NOW = Date.parse('2026-11-15T15:00:00Z');
const XL = { width: 1600, height: 1000 };
const open = (initial = {}) => render(<CalendarView data={data} size={XL} now={NOW} timeZone="UTC" initial={initial} />);
const tabs = (name: string) => within(screen.getByRole('tablist', { name }));
const selected = (list: string, name: string) => tabs(list).getByRole('tab', { name }).getAttribute('aria-selected') === 'true';
const block = () => screen.getByTestId('date-block');
/** The date block's controls, in any order: ‹, title, ›, calendar, Today. */
const blockParts = () => [...block().querySelectorAll('.ck-period > :not(.ck-date-box), .ck-period > .ck-date-box > *')].map((e) => (e.classList.contains('ck-nav-title') ? 'title' : e.getAttribute('data-testid') ?? e.getAttribute('aria-label')?.split(' ')[0])).sort();
/** The shell's controls every destination has: the destinations, the Key, Share (CK-89: no Quick standings button). */
const globals = () => [screen.queryAllByTestId('where-tabs').length, ...['go-anywhere', 'key-button', 'standings-button', 'share-button'].map((id) => screen.queryAllByTestId(id).length)];
const ALL = [1, 1, 1, 0, 1];
const where = () => within(screen.getByTestId('where-tabs')).getAllByRole('button');
const placeOn = (name: string) => within(screen.getByTestId('where-tabs')).getByRole('button', { name }).getAttribute('aria-current') === 'page';
/** Inside the pinned header (the two rows). */
const inHeader = (el: Element) => screen.getByTestId('top-bar').contains(el);

describe('top bar, global controls', () => {
  it('in Slate, Schedule, Cup and Standings: the four sections; Options, Key and Share in words, no Quick standings', async () => {
    open();
    expect(globals()).toEqual(ALL);
    expect(where().map((t) => t.textContent)).toEqual(['Slate', 'Schedule', 'Cup', 'Standings']);
    expect(screen.getByTestId('app-name').textContent).toBe('CalendarKit');
    expect(screen.queryByTestId('breadcrumb')).toBeNull(); // CK-48: the lit section and part say where you are
    expect(screen.queryByLabelText('Quick standings')).toBeNull();
    // CK-103: Share, a labelled button opening a menu
    const share = screen.getByTestId('share-button');
    expect([share.textContent, share.getAttribute('title'), share.getAttribute('aria-label'), share.getAttribute('aria-haspopup')]).toEqual(['Share', 'Share', 'Share', 'menu']);
    // CK-132: Options and Key say what they are; the Key's marks are on the page only while it is open
    const key = screen.getByTestId('key-button');
    expect([screen.getByTestId('options-button').textContent, key.textContent]).toEqual(['Options', 'Key']);
    expect(screen.queryByTestId('tz-note')).toBeNull(); // on the bottom line (PageFacts)
    const pop = () => screen.queryByTestId('key-button-pop');
    expect(pop()?.querySelector('dt') ?? null).toBeNull();
    fireEvent.click(key);
    expect(pop()!.hidden).toBe(false);
    expect(pop()!.textContent).toContain('a game on a big day, such as Christmas');
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(pop()?.querySelector('dt') ?? null).toBeNull();
    // "Standings" is a destination only
    expect(screen.getAllByText('Standings')).toHaveLength(1);
    goTo('Cup');
    await screen.findByTestId('cup');
    expect(globals()).toEqual(ALL);
    goTo('Standings');
    expect(globals()).toEqual(ALL);
    goTo('Slate');
    expect(globals()).toEqual(ALL);
    goTo('Schedule');
    pickScope('Boston Celtics');
    expect(globals()).toEqual(ALL);
  });

  it('Options: one popover with TV games only (and Rest days in the Team List); the button shows a filter that is on; on every page', async () => {
    open();
    const button = () => screen.getByTestId('options-button');
    const pop = () => within(screen.getByTestId('options-button-pop'));
    expect(button().classList.contains('ck-opt-on')).toBe(false);
    fireEvent.click(button());
    expect(pop().queryByLabelText('Show rest days')).toBeNull();
    fireEvent.click(pop().getByLabelText('TV games only'));
    expect(button().classList.contains('ck-opt-on')).toBe(true);
    expect(button().getAttribute('title')).toBe(null); // open: no title over the popover
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(button().getAttribute('title')).toBe('Options — TV games only is on');
    fireEvent.click(tabs('Layout').getByRole('tab', { name: 'List' }));
    pickScope('Boston Celtics');
    expect((pop().getByLabelText('Show rest days') as HTMLInputElement).checked).toBe(true);
    goTo('Cup');
    await screen.findByTestId('cup');
    // CK-90: Options is on every page; where the page has no switch of its own, it holds the shell's own: "Note marks"
    // (CK-106) and "Hide the Cup tab"
    expect(button().classList.contains('ck-opt-on')).toBe(false);
    expect(pop().queryByLabelText('TV games only')).toBeNull();
    expect(pop().getAllByRole('checkbox', { hidden: true }).map((c) => c.getAttribute('aria-label'))).toEqual(['Note marks', 'Hide the Cup tab']);
    goTo('Standings');
    expect(pop().getAllByRole('checkbox', { hidden: true }).map((c) => c.getAttribute('aria-label'))).toEqual(['Note marks', 'Hide the Cup tab']);
  });

  it('CK-90: "Hide the Cup tab" takes the Cup out of the main tabs, except while a Cup page is open; remembered', async () => {
    try {
      open();
      const sw = () => within(screen.getByTestId('options-button-pop')).getByLabelText('Hide the Cup tab') as HTMLInputElement;
      expect(sw().checked).toBe(false);
      fireEvent.click(sw());
      expect(where().map((t) => t.textContent)).toEqual(['Slate', 'Schedule', 'Standings']);
      expect(localStorage.getItem('ck:hidecup:v1')).toBe('on');
      // Go anywhere still has the Cup, and opening it shows its tab, lit, until you go elsewhere
      fireEvent.click(screen.getByTestId('go-anywhere'));
      fireEvent.change(screen.getByTestId('go-input'), { target: { value: 'cup' } });
      expect(screen.getAllByTestId('go-item').map((i) => i.firstChild!.textContent)).toContain('Cup');
      fireEvent.click(screen.getAllByTestId('go-item').find((i) => i.firstChild!.textContent === 'Cup')!);
      await screen.findByTestId('cup');
      expect(where().map((t) => t.textContent)).toEqual(['Slate', 'Schedule', 'Cup', 'Standings']);
      expect(placeOn('Cup')).toBe(true);
      goTo('Standings');
      expect(where().map((t) => t.textContent)).toEqual(['Slate', 'Schedule', 'Standings']);
      fireEvent.click(sw());
      expect(where().map((t) => t.textContent)).toEqual(['Slate', 'Schedule', 'Cup', 'Standings']);
      expect(localStorage.getItem('ck:hidecup:v1')).toBeNull();
    } finally {
      setHideCupTab(false);
    }
  });

  it('League and Team are one destination: Schedule comes back to the scope used last', () => {
    open();
    pickScope('Boston Celtics');
    expect(placeOn('Schedule')).toBe(true);
    goTo('Standings');
    goTo('Schedule');
    expect(scopeTeam()).toBe(TEAM.BOS);
    clearScope();
    expect(scopeTeam()).toBeUndefined();
    goTo('Standings');
    goTo('Schedule');
    expect(scopeTeam()).toBeUndefined();
  });
});

describe('Schedule controls', () => {
  const views: [string, () => void][] = [
    ['League List', () => {}],
    ['Slate', () => goTo('Slate')],
    ['League Calendar', () => (goTo('Schedule'), fireEvent.click(tabs('Layout').getByRole('tab', { name: 'Calendar' })))],
    ['Team Calendar', () => pickScope('Boston Celtics')],
    ['Team Calendar 1 week', () => fireEvent.click(tabs('Span').getByRole('tab', { name: '1 week' }))],
    ['Team List', () => fireEvent.click(tabs('Layout').getByRole('tab', { name: 'List' }))],
  ];

  it('every view: ‹ date › · calendar · Today; List · Calendar, and Grid for All teams (no Slate: CK-48); the team box with its All teams button (the Slate: the box alone), no team chips', () => {
    open();
    for (const [name, go] of views) {
      go();
      const slate = name === 'Slate';
      expect(placeOn(slate ? 'Slate' : 'Schedule'), name).toBe(true);
      expect(screen.getAllByTestId('date-block'), name).toHaveLength(1);
      expect(screen.getAllByTestId('team-picker'), name).toHaveLength(1);
      expect(screen.queryAllByTestId('all-teams'), name).toHaveLength(slate ? 0 : 1);
      expect(screen.queryAllByTestId('team-chip'), name).toHaveLength(0);
      expect(screen.queryByTestId('team-header'), name).toBeNull(); // no title row under the header
      expect(globals(), name).toEqual(ALL);
      expect(blockParts(), name).toEqual(['Next', 'Previous', 'date-pick', 'title', 'today']);
      if (slate) expect(screen.queryByRole('tablist', { name: 'Layout' }), name).toBeNull();
      else expect(tabs('Layout').getAllByRole('tab').map((t) => t.textContent), name).toEqual(['List', 'Calendar', ...(/^Team/.test(name) ? [] : ['Grid'])]);
    }
  });

  it('Today is always there and disabled (not removed) when already on today', () => {
    open({ date: '2026-11-15' });
    const today = () => within(block()).getByTestId('today') as HTMLButtonElement;
    expect(today().disabled).toBe(true);
    fireEvent.click(within(block()).getByLabelText('Next day'));
    expect(today().disabled).toBe(false);
    fireEvent.click(today());
    expect(today().disabled).toBe(true);
  });

  it('the Team Calendar has the calendar picker too: a date shows its month (or its week)', () => {
    open({ mode: 'team', layout: 'calendar', teamId: TEAM.BOS });
    fireEvent.click(within(block()).getByTestId('date-pick'));
    const popup = screen.getByRole('dialog');
    fireEvent.click(within(popup).getByLabelText('Next month'));
    fireEvent.click(popup.querySelector<HTMLElement>('[data-date="2026-12-16"]')!);
    expect(within(block()).getByTestId('period-title').textContent).toBe('December 2026');
    fireEvent.click(tabs('Span').getByRole('tab', { name: '1 week' }));
    fireEvent.click(within(block()).getByTestId('date-pick'));
    const week = screen.getByRole('dialog');
    if (!week.querySelector('[data-date="2026-12-23"]')) fireEvent.click(within(week).getByLabelText('Next month')); // opens on the shown week's month
    fireEvent.click(week.querySelector<HTMLElement>('[data-date="2026-12-23"]')!);
    expect(within(block()).getByTestId('period-title').textContent).toBe('Dec 20 – 26, 2026');
  });

  it('the team box: its list has every team by division and no "All teams" entry; picking a team keeps the view; the "All teams" button is lit on the league view and goes back to it', () => {
    open({ layout: 'calendar' });
    const all = () => screen.getByTestId('all-teams');
    expect(all().getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByTestId('team-picker').textContent).toContain('Pick a team');
    expect(screen.queryByTestId('team-picker-list')).toBeNull();
    fireEvent.click(screen.getByTestId('team-picker'));
    const list = screen.getByTestId('team-picker-list');
    expect([...list.querySelectorAll('.ck-picker-head')].map((h) => h.textContent)).toEqual(['East · Atlantic', 'East · Central', 'East · Southeast', 'West · Northwest', 'West · Pacific', 'West · Southwest']);
    expect(within(list).getAllByRole('option')).toHaveLength(30);
    expect(within(list).getAllByRole('option').slice(0, 5).map((o) => o.textContent)).toEqual(['Boston Celtics', 'Brooklyn Nets', 'New York Knicks', 'Philadelphia 76ers', 'Toronto Raptors']);
    expect(within(list).queryByText('All teams')).toBeNull();
    fireEvent.keyDown(list, { key: 'Escape' });
    expect(screen.queryByTestId('team-picker-list')).toBeNull();
    expect(placeOn('Schedule')).toBe(true);
    pickScope('Boston Celtics');
    expect(scopeTeam()).toBe(TEAM.BOS);
    expect(all().getAttribute('aria-pressed')).toBe('false');
    expect(screen.getByTestId('team-picker').textContent).toContain('Boston Celtics');
    expect(selected('Layout', 'Calendar')).toBe(true);
    // the open team is the one highlighted in the list
    fireEvent.click(screen.getByTestId('team-picker'));
    expect(within(screen.getByTestId('team-picker-list')).getByRole('option', { selected: true }).textContent).toBe('Boston Celtics');
    fireEvent.keyDown(screen.getByTestId('team-picker-list'), { key: 'Escape' });
    expect(screen.getByTestId('team-injuries').getAttribute('href')).toMatch(/espn\.com\/nba\/team\/injuries/);
    pickScope('All teams');
    expect(scopeTeam()).toBeUndefined();
    expect(all().getAttribute('aria-pressed')).toBe('true');
    expect(screen.queryByTestId('team-injuries')).toBeNull(); // team pages only
    pickScope('Miami Heat');
    clearScope();
    expect(scopeTeam()).toBeUndefined();
  });

  it('the Slate section from a team: All teams on the date looked at, the team’s game highlighted; gone on another day', () => {
    // BOS's next game (the row its list opens at)
    open({ mode: 'team', layout: 'list', teamId: TEAM.BOS });
    const month = screen.getByTestId('team-day-title').textContent!; // the month at the top (CK-96)
    goTo('Slate');
    expect(scopeTeam()).toBeUndefined();
    expect(placeOn('Slate')).toBe(true);
    expect(screen.getByTestId('day-title').textContent).toMatch(new RegExp(` ${month.slice(0, 3)} \\d{1,2}$`));
    const day = screen.getByTestId('slate').closest('[data-day]')!.getAttribute('data-day')!;
    const game = data.byDate.get(day)!.find((g) => g.homeTeam.teamId === TEAM.BOS || g.awayTeam.teamId === TEAM.BOS)!;
    expect(document.querySelector('.ck-slate-focus')!.getAttribute('data-game-id')).toBe(game.gameId);
    expect(screen.queryByTestId('slate-no-team')).toBeNull();
    fireEvent.click(within(block()).getByLabelText('Next day'));
    expect(document.querySelector('.ck-slate-focus')).toBeNull();
  });

  // "XXX doesn't play today" needs the Team List's row at the top, which only a real layout gives: e2e/navbar.spec.ts
});

describe('Cup and Standings controls', () => {
  it('Cup: Groups · Bracket · Schedule · Simulator · History and the stage label; Standings: the column sets', async () => {
    open({ mode: 'cup' });
    await screen.findByTestId('cup');
    expect(tabs('Cup view').getAllByRole('tab').map((t) => t.textContent)).toEqual(['Groups', 'Bracket', 'Schedule', 'Simulator', 'History']);
    // the Cup's pages are its parts: the second row's left (CK-48)
    expect(screen.getByTestId('what-row').contains(screen.getByRole('tablist', { name: 'Cup view' }))).toBe(true);
    fireEvent.click(screen.getByTestId('key-button')); // the stage label is the Key's last line
    expect(screen.getByTestId('cup-stage').textContent).toBe(cupStageLabel(cupNights(data), '2026-11-15'));
    expect(screen.queryByTestId('date-block')).toBeNull();
    goTo('Standings');
    expect(screen.getByRole('tablist', { name: 'Standings columns' })).toBeTruthy();
  });
});

describe('cupStageLabel', () => {
  const nights = cupNights(data);
  const group = nights.filter((n) => n.round === 'group');
  it('before, on and between group nights; knockout; after', () => {
    expect(cupStageLabel(nights, '2026-10-20')).toBe('Group play starts Fri, Oct 30');
    expect(cupStageLabel(nights, group[1]!.date)).toBe(`Group play · night 2 of ${group.length}`);
    expect(cupStageLabel(nights, '2026-11-07')).toBe(`Group play · next night Fri, Nov 13 (3 of ${group.length})`);
    expect(cupStageLabel(nights, '2026-12-04')).toBe('Quarterfinals · tonight');
    expect(cupStageLabel(nights, '2026-12-06')).toBe('Semifinals · Tue, Dec 8');
    expect(cupStageLabel(nights, '2026-12-11')).toBe('Final · tonight');
    expect(cupStageLabel(nights, '2026-12-12')).toBe('Cup complete');
    expect(cupStageLabel([], '2026-12-12')).toBe('');
  });
});

describe('the pinned header: the two rows and Go anywhere', () => {
  const click = (list: string, name: string) => fireEvent.click(tabs(list).getByRole('tab', { name }));

  it('every jump the old "you are here" trail gave is in the two rows (CK-48)', async () => {
    open();
    // Schedule: the team (the box), All teams, the view
    pickScope('Miami Heat');
    expect(scopeTeam()).toBe(TEAM.MIA);
    click('Layout', 'Calendar');
    expect(selected('Layout', 'Calendar')).toBe(true);
    expect(inHeader(screen.getByTestId('team-picker')) && inHeader(screen.getByRole('tablist', { name: 'Layout' }))).toBe(true);
    clearScope();
    expect(scopeTeam()).toBeUndefined();
    // the Cup: its pages, the schedule's lists and team, the History's seasons and views
    goTo('Cup');
    await screen.findByTestId('cup');
    expect(placeOn('Cup') && selected('Cup view', 'Groups')).toBe(true);
    click('Cup view', 'History');
    fireEvent.click(await screen.findByRole('tab', { name: '2023' }));
    expect((await screen.findByTestId('hist-season')).getAttribute('data-year')).toBe('2023');
    click('History view', 'Bracket');
    expect(screen.getByTestId('hist-season').getAttribute('data-view')).toBe('bracket');
    click('Cup view', 'Schedule');
    click('Cup list', 'Team');
    pickScope('Boston Celtics');
    expect(inHeader(screen.getByTestId('team-picker'))).toBe(true);
    expect(screen.getByTestId('team-picker').getAttribute('data-team-id')).toBe(String(TEAM.BOS));
    // Standings: the column sets and the seasons
    goTo('Standings');
    click('Standings columns', 'Splits');
    expect(selected('Standings columns', 'Splits')).toBe(true);
    fireEvent.click(screen.getByTestId('season-menu'));
    fireEvent.click(within(screen.getByTestId('season-list')).getByText('2015-16'));
    expect(screen.getByTestId('season-menu').textContent).toBe('Season: 2015-16 ▾');
    expect(screen.queryByTestId('season-list')).toBeNull();
    expect(inHeader(screen.getByTestId('season-menu'))).toBe(true);
  });

  it('Go anywhere: Ctrl+K opens it; typing finds teams, views, Cup seasons and column sets; Enter goes there', async () => {
    open();
    const search = (q: string) => {
      fireEvent.keyDown(window, { key: 'k', ctrlKey: true });
      fireEvent.change(screen.getByTestId('go-input'), { target: { value: q } });
      return screen.queryAllByTestId('go-item').map((i) => i.firstChild!.textContent);
    };
    const enter = () => fireEvent.keyDown(screen.getByTestId('go-input'), { key: 'Enter' });
    // nothing typed: one line of examples, no entries; Enter goes nowhere; every example finds something
    fireEvent.click(screen.getByTestId('go-anywhere'));
    expect(screen.getByTestId('go-examples').textContent).toBe('Try: celtics, standings, cup bracket, notes');
    expect(screen.queryAllByTestId('go-item')).toEqual([]);
    expect(screen.getByTestId('go-dialog').textContent).not.toContain('Nothing matches');
    enter();
    expect(screen.queryByTestId('go-dialog')).not.toBeNull();
    expect(SEARCH_EXAMPLES.map((x) => search(x)[0])).toEqual(['Boston Celtics · Calendar', 'Standings', 'NBA Cup · Bracket', 'Notes']);
    expect(screen.queryByTestId('go-examples')).toBeNull();
    fireEvent.keyDown(screen.getByTestId('go-input'), { key: 'Escape' });
    expect(screen.queryByTestId('go-dialog')).toBeNull();
    expect(search('mia')[0]).toBe('Miami Heat · Calendar');
    enter();
    expect(screen.queryByTestId('go-dialog')).toBeNull();
    expect(scopeTeam()).toBe(TEAM.MIA);
    expect(selected('Layout', 'Calendar')).toBe(true);
    expect(search('celtics list')[0]).toBe('Boston Celtics · List');
    enter();
    expect([scopeTeam(), selected('Layout', 'List')]).toEqual([TEAM.BOS, true]);
    expect(search('slate')[0]).toBe('Slate');
    enter();
    expect([scopeTeam(), placeOn('Slate')]).toEqual([undefined, true]);
    expect(search('cup 2024')[0]).toBe('NBA Cup 2024');
    enter();
    expect((await screen.findByTestId('hist-season')).getAttribute('data-year')).toBe('2024');
    expect(search('standings ratings')[0]).toBe('Standings · Ratings');
    enter();
    expect(selected('Standings columns', 'Ratings')).toBe(true);
    expect(search('zzz')).toEqual([]);
    expect(screen.getByTestId('go-list').textContent).toBe('Nothing matches "zzz"');
  });
});
