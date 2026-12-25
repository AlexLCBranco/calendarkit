// @vitest-environment jsdom
// The Cup history — the stored editions are complete (6 groups of 5, 7 knockout games, every group
// game scored), the summary's counts come from the per-season data, venues come from the stored arenas, and the view
// shows the summary first, then the picked season (its URL value), with the shared square and the prize line.
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import CupHistory, { historyVenue, SEASONS, stageOf, summary } from '../src/components/CupHistory';
import { pastBracket, pastQualified, pastWinner, RULE_NOTES } from '../src/data/cupPast';
import { data } from './feed';

beforeAll(() => {
  // jsdom has no ResizeObserver (the bracket's lines are measured with one)
  (globalThis as { ResizeObserver?: unknown }).ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
});
afterEach(cleanup);

describe('the stored editions', () => {
  it('2023, 2024, 2025: 6 groups of 5, 6 group winners + 2 wild cards, 4 QF + 2 SF + 1 final, every game scored', () => {
    expect(SEASONS.map((s) => s.year)).toEqual([2023, 2024, 2025]);
    for (const s of SEASONS) {
      const groups = new Map<string, number>();
      for (const t of s.teams) groups.set(t.group, (groups.get(t.group) ?? 0) + 1);
      expect([...groups.values()], s.season).toEqual([5, 5, 5, 5, 5, 5]);
      expect(s.teams.filter((t) => t.groupWinner)).toHaveLength(6);
      expect(s.teams.filter((t) => t.wildCard)).toHaveLength(2);
      expect(s.knockout.map((k) => k.round).sort()).toEqual(['final', 'qf', 'qf', 'qf', 'qf', 'sf', 'sf']);
      for (const t of s.teams) {
        expect(t.games, `${s.season} ${t.tricode}`).toHaveLength(4);
        for (const g of t.games) expect(g.score != null && g.oppScore != null && g.win === g.score! > g.oppScore!).toBe(true);
        expect(t.w + t.l).toBe(4);
      }
      // every knockout team qualified (a group winner or a wild card)
      const qualified = new Set(s.teams.filter((t) => t.groupWinner || t.wildCard).map((t) => t.teamId));
      for (const k of s.knockout.filter((x) => x.round === 'qf')) for (const id of [k.home.teamId, k.away.teamId]) expect(qualified.has(id)).toBe(true);
      expect(s.sources.every((u) => u.startsWith('https://stats.nba.com/'))).toBe(true);
    }
  });
});

describe('summary', () => {
  const rows = summary();
  it('knockout appearances and totals = the per-season data', () => {
    for (const r of rows) {
      const per = SEASONS.map((s) => s.teams.find((t) => t.teamId === r.teamId)!);
      expect(r.apps).toBe(SEASONS.filter((s) => { const t = s.teams.find((x) => x.teamId === r.teamId)!; return t.groupWinner || t.wildCard; }).length);
      expect([r.w, r.l, r.diff]).toEqual([per.reduce((n, t) => n + t.w, 0), per.reduce((n, t) => n + t.l, 0), per.reduce((n, t) => n + t.diff, 0)]);
    }
    expect(rows.reduce((n, r) => n + r.apps, 0)).toBe(8 * SEASONS.length);
  });
  it('stages: one champion, one runner-up, two SF and four QF exits a season', () => {
    for (const s of SEASONS) {
      const st = s.teams.map((t) => stageOf(s, t.teamId));
      expect(['Champion', 'Final', 'SF', 'QF', 'Group'].map((x) => st.filter((y) => y === x).length)).toEqual([1, 1, 2, 4, 22]);
    }
    const lal = SEASONS.find((s) => s.year === 2023)!;
    expect(stageOf(lal, lal.knockout.find((k) => k.round === 'final')!.home.score > lal.knockout.find((k) => k.round === 'final')!.away.score ? lal.knockout.find((k) => k.round === 'final')!.home.teamId : lal.knockout.find((k) => k.round === 'final')!.away.teamId)).toBe('Champion');
  });
  it("venues from the stored arenas: a quarterfinal at the home team's arena hosted, the Las Vegas games neutral; the rules note (NBA.com) agrees", () => {
    for (const s of SEASONS) {
      for (const k of s.knockout.filter((x) => x.round === 'qf')) expect(historyVenue(data, k)).toEqual({ kind: 'host', teamId: k.home.teamId });
      for (const k of s.knockout.filter((x) => x.round !== 'qf')) expect(historyVenue(data, k)).toMatchObject({ kind: 'neutral', arena: k.arena });
      const f = s.knockout.find((k) => k.round === 'final')!;
      expect(RULE_NOTES[s.year]!.text).toContain(`${f.arena}, ${f.city}`);
      expect(RULE_NOTES[s.year]!.source).toMatch(/https:\/\/www\.nba\.com\//);
    }
  });
});

describe('a past bracket in this season’s order (CK-164)', () => {
  it('quarterfinal 1 is the 1 seed’s, the higher seed on top; each winner is in the next game, in its place', () => {
    for (const s of SEASONS) {
      const b = pastBracket(s);
      const seed = (id: number) => pastQualified(s, id)!.seed!;
      expect(new Set(Object.values(b).map((m) => m.ko.gameId)).size, s.season).toBe(7);
      for (const c of ['West', 'East'] as const) {
        const [q1, q2] = [b[`QF-${c}-1`], b[`QF-${c}-2`]];
        expect([q1.a, q1.b, q2.a, q2.b].map((t) => seed(t.teamId)), `${s.season} ${c}`).toEqual([1, 4, 2, 3]);
        const sf = b[`SF-${c}`];
        expect([sf.a.teamId, sf.b.teamId]).toEqual([pastWinner(q1.ko).teamId, pastWinner(q2.ko).teamId]);
      }
      expect([b.F.a.teamId, b.F.b.teamId]).toEqual([pastWinner(b['SF-West'].ko).teamId, pastWinner(b['SF-East'].ko).teamId]);
    }
  });
});

describe('the view', () => {
  it('no season: the summary (sorted by appearances, sortable), with the season tabs', () => {
    let year: number | undefined = 0;
    render(<CupHistory data={data} onSeason={(y) => (year = y)} />);
    // CK-163: a card per Cup, newest first; a click opens its season
    const cards = screen.getAllByTestId('hist-cup');
    expect(cards.map((c) => [c.dataset.year, c.dataset.team])).toEqual([['2025', 'NYK'], ['2024', 'MIL'], ['2023', 'LAL']]);
    expect(cards[0]!.textContent).toContain('Final: SAS 113 N NYK 124');
    fireEvent.click(cards[1]!);
    expect(year).toBe(2024);
    // a chip per year and team, the knockout ones as the data has them
    for (const r of summary()) {
      const chips = [...document.querySelectorAll<HTMLElement>(`.ck-hist-table tr[data-team="${r.tricode}"] [data-testid="hist-chip"]`)];
      const want = { Champion: 'W', Final: 'F', SF: 'SF', QF: 'QF', Group: '–' };
      expect(chips.map((c) => [Number(c.dataset.year), c.textContent]), r.tricode).toEqual([...r.stages].reverse().map((x) => [x.year, want[x.stage]]));
    }
    const apps = () => [...document.querySelectorAll('.ck-hist-table[data-conference="East"] [data-testid="hist-apps"]')].map((e) => Number(e.textContent!.split(' ')[0]));
    expect(apps()).toEqual([...apps()].sort((a, b) => b - a));
    fireEvent.click(within(document.querySelector('.ck-hist-table[data-conference="East"]')!).getByRole('button', { name: 'DIFF' }));
    expect(screen.queryByTestId('hist-season')).toBeNull();
    fireEvent.click(within(screen.getByRole('tablist', { name: 'History season' })).getByRole('tab', { name: '2023' }));
    expect(year).toBe(2023);
  });

  it('a season, Groups: laid out like Cup › Groups (6 cards of 5 pills, 4 squares each), the small bracket, the wild-card race', () => {
    let view = '';
    render(<CupHistory data={data} season={2024} onSeason={() => {}} onView={(v) => (view = v)} />);
    expect(screen.getByTestId('hist-season').dataset.view).toBe('groups');
    expect(screen.getByTestId('hist-season').textContent).toMatch(/2024-25 NBA Cup · Final group tables/);
    expect(screen.getAllByTestId('cup-group')).toHaveLength(6);
    expect(document.querySelectorAll('[data-testid="hist-season"] .ck-cup-pill')).toHaveLength(30);
    expect(document.querySelectorAll('[data-testid="hist-season"] .ck-cup-slot')).toHaveLength(120);
    // the NBA's final places: each group's winner first with the star; the two wild cards marked
    for (const card of screen.getAllByTestId('cup-group')) expect(card.querySelector('.ck-cup-pill')!.getAttribute('data-status')).toBe('leader');
    expect(document.querySelectorAll('[data-testid="hist-season"] .ck-cup-pill[data-status="wild-card"]')).toHaveLength(2);
    // the small bracket: all 8 teams, 7 games, the champion (2024: MIL)
    const mini = screen.getByTestId('hist-bracket');
    expect(mini.querySelectorAll('.ck-hb-mgame')).toHaveLength(7);
    expect(new Set([...mini.querySelectorAll('.ck-hb-mteam')].map((e) => e.getAttribute('data-team'))).size).toBe(8);
    expect(within(mini).getByTestId('hist-champion').textContent).toMatch(/MIL/);
    expect(within(mini).getByTestId('cup-prize').textContent).toMatch(/QF loss \$51,497 \/ player/);
    // the race: the wild card first in each conference (the NBA's order)
    for (const race of document.querySelectorAll('.ck-cup-race')) expect(race.querySelector('.ck-cup-holder')).toBe(race.querySelector('.ck-cup-race-row'));
    // a game link doesn't open the bracket; the panel's empty area and its title do
    fireEvent.click(within(mini).getAllByTestId('hist-game-link')[0]!);
    expect(view).toBe('');
    fireEvent.click(mini);
    expect(view).toBe('bracket');
    view = '';
    fireEvent.click(within(mini).getByTestId('hist-bracket-open'));
    expect(view).toBe('bracket');
  });

  it('a season, Bracket: 7 games, 8 teams, each with date, venue, how it got there, seed, record going in, rest', () => {
    render(<CupHistory data={data} season={2025} view="bracket" onSeason={() => {}} />);
    expect(screen.getByTestId('hist-season').dataset.view).toBe('bracket');
    const shown = screen.getAllByTestId('lb-match');
    expect(shown).toHaveLength(7);
    expect(new Set([...document.querySelectorAll('[data-testid="lb-team"]')].map((e) => e.getAttribute('data-team'))).size).toBe(8);
    for (const g of shown) {
      expect(g.querySelector('[data-testid="lb-when"]')!.textContent).toMatch(/^(Quarterfinal|Semifinal|Championship) · \w{3}, Dec \d+$/);
      expect(g.querySelector('[data-testid="lb-venue"]')!.textContent).toMatch(/\w/);
      expect(g.querySelector<HTMLAnchorElement>('a.ck-lb-ghead')!.href).toMatch(/^https:\/\//);
      for (const t of g.querySelectorAll('[data-testid="lb-team"]'))
        for (const id of ['lb-seed', 'hb-record', 'lb-group', 'ko-prep']) expect(t.querySelector(`[data-testid="${id}"]`)?.textContent, `${t.getAttribute('data-team')} ${id}`).toMatch(/\d/);
    }
    // the hosted quarterfinals carry HOST on the home team; the Las Vegas games the neutral badge
    expect(document.querySelectorAll('.ck-lb-game [data-testid="venue-host"]')).toHaveLength(4);
    expect(shown.filter((g) => g.querySelector('[data-testid="lb-venue"]')!.textContent!.startsWith('Neutral · '))).toHaveLength(3);
    expect(screen.getByTestId('lb-champion').dataset.team).toBe('NYK');
    // two wild cards in the quarterfinals
    expect(document.querySelectorAll('[data-key^="QF"] .ck-cup-wc')).toHaveLength(2);
    // OKC before the West semifinal: 24-1, 2 days off after its quarterfinal at home, then to Las Vegas
    const okc = [...document.querySelectorAll('[data-key="SF-West"] [data-testid="lb-team"]')].find((e) => e.getAttribute('data-team') === 'OKC')!;
    expect(okc.querySelector('[data-testid="hb-record"]')!.textContent).toBe('24-1');
    expect(okc.querySelector('[data-testid="ko-prep"]')!.textContent).toMatch(/^2d rest · ✈ \d{3} mi, CT→PT$/);
    expect(okc.querySelector('[data-testid="lb-seed"]')!.textContent).toBe('1');
  });
});
