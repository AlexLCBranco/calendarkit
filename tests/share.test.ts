// CK-103: Share's links (shareUrlOf → readUrlState round trip), the picture's file name and the site's address.

import { describe, expect, it } from 'vitest';
import { readUrlState, shareUrlOf, SHARE_GAMES_MAX } from '../src/App';
import { CUP_START, type ViewSnapshot } from '../src/components/calendarState';
import { pictureName, siteAddress } from '../src/components/share';

const ORIGIN = 'https://gauntlet-home.vercel.app';
const PATH = '/calendar/';

const snap = (over: Omit<Partial<ViewSnapshot>, 'state'> & { state?: Partial<ViewSnapshot['state']> } = {}): ViewSnapshot => ({
  leagueMonth: '2027-02',
  teamMonth: '2027-02',
  teamWeek: '2027-02-07',
  teamListMonth: '2027-02',
  cup: CUP_START,
  at: '2027-02-10',
  label: 'x',
  ...over,
  state: { mode: 'league', layout: 'list', teamId: 1610612738, date: '2027-02-10', tvOnly: false, showRest: true, teamSpan: 'month', ...over.state },
});
const link = (s: ViewSnapshot, games?: string[]) => shareUrlOf(s, games, ORIGIN, PATH);
const back = (url: string) => readUrlState(new URL(url).search);

describe('shareUrlOf', () => {
  it('a league day: on= (read back at load), never date=', () => {
    const url = link(snap({ state: { layout: 'slate', date: '2027-03-30' } }));
    expect(url.startsWith(`${ORIGIN}${PATH}?`)).toBe(true);
    const p = new URL(url).searchParams;
    expect([p.get('view'), p.get('layout'), p.get('on'), p.has('date')]).toEqual(['league', 'slate', '2027-03-30', false]);
    expect(back(url)).toMatchObject({ mode: 'league', layout: 'slate', teamDate: '2027-03-30' });
  });

  it('a team month, a team week span, a team list row and a zoomed stretch open there', () => {
    const team = { mode: 'team' as const, teamId: 1610612747 };
    expect(new URL(link(snap({ teamMonth: '2027-04', state: { ...team, layout: 'calendar' } }))).searchParams.get('on')).toBe('2027-04-01');
    const week = new URL(link(snap({ teamWeek: '2027-01-03', state: { ...team, layout: 'calendar', teamSpan: 2 } }))).searchParams;
    expect([week.get('on'), week.get('span'), week.get('team')]).toEqual(['2027-01-03', '2w', 'LAL']);
    expect(new URL(link(snap({ top: '2026-11-20', state: { ...team, layout: 'list' } }))).searchParams.get('on')).toBe('2026-11-20');
    const zoom = link(snap({ zm: { from: '2026-12-01', to: '2026-12-05' }, state: { ...team, layout: 'calendar' } }));
    expect(back(zoom)).toMatchObject({ mode: 'team', teamId: 1610612747, layout: 'calendar', teamDate: '2026-12-01', zm: { from: '2026-12-01', to: '2026-12-05' } });
  });

  it('Spots and its filter; the matchup page and its first day; the TV filter', () => {
    const spots = link(snap({ sf: 'b2b2', state: { layout: 'spots', tvOnly: true } }));
    expect(back(spots)).toMatchObject({ mode: 'league', layout: 'spots', sf: 'b2b2', tvOnly: true });
    // a filter on another page is not carried, and an unknown one is not read
    expect(new URL(link(snap({ sf: 'b2b2', state: { layout: 'slate' } }))).searchParams.has('sf')).toBe(false);
    expect(back(`${ORIGIN}${PATH}?view=league&layout=spots&sf=nope`).sf).toBeUndefined();
    // CK-107: the Notes page's link is the page alone: no day, no note, no filter
    const notes = new URL(link(snap({ state: { layout: 'notes' } }))).searchParams;
    expect([...notes.keys()].sort()).toEqual(['layout', 'view']);
    expect(back(link(snap({ state: { layout: 'notes' } })))).toMatchObject({ mode: 'league', layout: 'notes' });
    const mu = link(snap({ mu: { game: '0022600123', from: '2027-01-05' }, state: { mode: 'matchup', layout: 'list' } }));
    expect(back(mu)).toMatchObject({ mode: 'matchup', layout: 'list', mu: { game: '0022600123', from: '2027-01-05' } });
  });

  it('Cup and Standings pages keep their own parameters and get no day', () => {
    const cup = new URL(link(snap({ cup: { ...CUP_START, tab: 'history', hs: 2024 }, state: { mode: 'cup' } }))).searchParams;
    expect([cup.get('cup'), cup.get('hs'), cup.has('on')]).toEqual(['history', '2024', false]);
    const st = new URL(link(snap({ sy: 2016, state: { mode: 'standings' } }))).searchParams;
    expect([st.get('season'), st.has('on')]).toEqual(['2016', false]);
  });

  it('the outlined games: in games=, at most SHARE_GAMES_MAX, junk ids dropped when read', () => {
    const url = link(snap(), ['0022600001', '0022600002']);
    expect(back(url).games).toEqual(['0022600001', '0022600002']);
    const many = Array.from({ length: SHARE_GAMES_MAX + 5 }, (_, i) => `00226${String(i).padStart(5, '0')}`);
    expect(new URL(link(snap(), many)).searchParams.get('games')!.split(',')).toHaveLength(SHARE_GAMES_MAX);
    expect(back(`${ORIGIN}${PATH}?view=league&games=0022600001,<script>,`).games).toEqual(['0022600001']);
    expect(back(`${ORIGIN}${PATH}?view=league`).games).toBeUndefined();
  });

  it('nothing personal: only the view\'s own parameters are in a link', () => {
    const p = new URL(link(snap({ state: { layout: 'slate' } }), ['0022600001'])).searchParams;
    expect([...p.keys()].sort()).toEqual(['games', 'layout', 'on', 'view']);
  });
});

describe('pictures', () => {
  it('a picture\'s file name and the strip\'s address', () => {
    expect(pictureName('All teams, Slate · Wed 18 Nov', new Date(2026, 11, 16))).toBe('calendarkit-all-teams-slate-wed-18-nov-2026-12-16.png');
    expect(siteAddress({ host: 'gauntlet-home.vercel.app', pathname: '/calendar/' })).toBe('gauntlet-home.vercel.app/calendar');
    expect(siteAddress({ host: 'localhost:4180', pathname: '/index.html' })).toBe('localhost:4180');
  });
});
