// CK-186: an address made while looking at today has no date=, so a bookmark opens on today every day; another day keeps
// it, a team's month or weeks that hold today have none; Share's link names the day; the title says "Today".
import { describe, expect, it } from 'vitest';
import { shareUrlOf, urlOf } from '../src/App';
import { CUP_START, type ViewSnapshot } from '../src/components/calendarState';
import { pageTitle } from '../src/pageTitle';

const TODAY = '2026-12-26';
type Over = Omit<Partial<ViewSnapshot>, 'state'> & { state?: Partial<ViewSnapshot['state']> };
const snap = (over: Over = {}): ViewSnapshot => ({
  leagueMonth: '2026-12', teamMonth: '2026-12', teamWeek: '2026-12-20', teamListMonth: '2026-12', cup: CUP_START, at: TODAY, now: { today: TODAY, home: TODAY }, label: 'x',
  ...over,
  state: { mode: 'league', layout: 'list', teamId: 1610612738, date: TODAY, tvOnly: false, showRest: true, teamSpan: 'month', ...over.state },
});
const date = (s: ViewSnapshot) => new URLSearchParams(urlOf(s, '/calendar/').split('?')[1]).get('date');
const title = (s: ViewSnapshot) => pageTitle(s).split(' — ')[0];
const league = (layout: ViewSnapshot['state']['layout'], day: string, at = day) => snap({ at, week: layout === 'calendar' || layout === 'grid' || undefined, state: { layout, date: day } });
const team = (over: Over = {}) => snap({ ...over, state: { mode: 'team', layout: 'calendar', ...over.state } });

describe('the address', () => {
  it('All teams: today has no date, another day has', () => {
    for (const l of ['list', 'slate', 'spots', 'calendar', 'grid'] as const) {
      expect(date(league(l, TODAY)), l).toBeNull();
      expect(date(league(l, '2026-12-25')), l).toBe('2026-12-25');
      expect(date(league(l, '2026-12-28')), l).toBe('2026-12-28');
    }
    expect(urlOf(league('list', TODAY), '/calendar/')).toBe('/calendar/?view=league&layout=list');
  });
  it('seven days that hold today but start before it name their first day', () => {
    for (const l of ['calendar', 'grid'] as const) expect(date(league(l, '2026-12-23', TODAY)), l).toBe('2026-12-23');
  });
  it('a team: the month or weeks that hold today have none, others have', () => {
    expect(date(team())).toBeNull();
    expect(date(team({ teamMonth: '2027-01', at: '2027-01-01' }))).toBe('2027-01-01');
    expect(date(team({ state: { teamSpan: 1 } }))).toBeNull();
    expect(date(team({ teamWeek: '2026-12-13', at: '2026-12-13', state: { teamSpan: 1 } }))).toBe('2026-12-13');
    expect(date(team({ teamWeek: '2026-12-13', state: { teamSpan: 2 } }))).toBeNull();
    expect(date(team({ teamListMonth: '2026-11', teamListTo: '2026-12', at: '2026-12-02', state: { layout: 'list' } }))).toBeNull();
    expect(date(team({ teamListMonth: '2026-11', at: '2026-11-02', state: { layout: 'list' } }))).toBe('2026-11-02');
  });
  it('the season over: the last day, where such a visit opens, has none', () => {
    const s = { ...league('list', '2027-06-13'), now: { today: '2027-07-20', home: '2027-06-13' } };
    expect(date(s)).toBeNull();
    expect(title(s)).toBe('League · Jun 13');
  });
  it('Share still names the day', () => {
    const on = (s: ViewSnapshot) => new URL(shareUrlOf(s, [], 'https://x.test', '/calendar/')).searchParams.get('on');
    expect(on(league('list', TODAY))).toBe(TODAY);
    expect(on(league('slate', TODAY))).toBe(TODAY);
    expect(on(team())).toBe('2026-12-01');
  });
});

it('the title says "Today" on today, the date on another day', () => {
  expect([league('list', TODAY), league('slate', TODAY), league('spots', TODAY), league('calendar', TODAY), league('grid', TODAY), team(), team({ state: { layout: 'list' } }), team({ state: { teamSpan: 1 } })].map(title)).toEqual(['League · Today', 'Slate · Today', 'Spots · Today', 'League · Today', 'Grid · Today', 'BOS schedule · Today', 'BOS schedule · Today', 'BOS schedule · Today']);
  expect([league('list', '2026-12-25'), league('calendar', '2026-12-23', TODAY), team({ teamMonth: '2027-01', at: '2027-01-01' }), team({ zm: { from: '2026-12-24', to: '2026-12-28' } })].map(title)).toEqual(['League · Dec 25', 'League · Dec 23 – 29', 'BOS schedule · Jan 2027', 'BOS schedule · Dec 24 – 28']);
});
