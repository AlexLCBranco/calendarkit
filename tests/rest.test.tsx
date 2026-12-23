// @vitest-environment jsdom
// Team List "Show rest days": one quiet line per stretch of days without a game of the team (CK-148), between its first
// and last game.
// Expected rest days are worked out here from the feed's own game dates with Date arithmetic (not model.ts helpers).

import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { CalendarView } from '../src/components/CalendarView';
import { hasNationalTv, teamGames, teamRestDays } from '../src/data/model';
import { data } from './feed';
import { dataOf, game, TEAM } from './synthetic';
import { foldRest, TeamListView } from '../src/components/TeamListView';
import { TEAM_BY_ID } from '../src/data/teams';
import { acrossMonths, rowDays, shownMonth } from './teamMonths';
import { clearScope, pickScope } from './nav';

afterEach(cleanup);

const WIDE = { width: 1000, height: 800 };
const PHONE = { width: 360, height: 700 };
const NOW = Date.parse('2026-10-23T15:00:00Z');
const TEAMS = [TEAM.LAL, TEAM.BOS, TEAM.NYK, TEAM.DEN, TEAM.MIA];

/** Every calendar day from the team's first to last game (ET dates) with no game of the team, independently. */
function expectedRest(teamId: number): string[] {
  const dates = new Set(data.games.filter((g) => g.homeTeam.teamId === teamId || g.awayTeam.teamId === teamId).map((g) => g.dateEt));
  const sorted = [...dates].sort();
  const out: string[] = [];
  const end = new Date(`${sorted.at(-1)}T00:00:00Z`);
  for (const d = new Date(`${sorted[0]}T00:00:00Z`); d <= end; d.setUTCDate(d.getUTCDate() + 1)) {
    const iso = d.toISOString().slice(0, 10);
    if (!dates.has(iso)) out.push(iso);
  }
  return out;
}

/** Rows in order: a game id, or "rest:<date>" for each day of a rest line. */
const rows = () =>
  [...screen.getByTestId('team-list').querySelectorAll<HTMLElement>('[data-game-id], [data-rest]')].flatMap((e) => (e.dataset.rest ? rowDays(e).map((d) => `rest:${d}`) : [e.dataset.gameId!]));
const restRows = () => rows().filter((r) => r.startsWith('rest:')).map((r) => r.slice(5));
/** The Team List shows a month; these walk every month of the team's season. */
const allRows = (teamId: number, tvOnly = false) => acrossMonths(data, teamId, rows, tvOnly);
const allRest = (teamId: number, tvOnly = false) => acrossMonths(data, teamId, restRows, tvOnly);

describe('teamRestDays', () => {
  it('matches the independently worked-out gap days for 5 teams; none on a game day, none outside the season', () => {
    for (const teamId of TEAMS) {
      const rest = teamRestDays(data, teamId);
      const games = teamGames(data, teamId);
      expect(rest).toEqual(expectedRest(teamId));
      expect(rest.length).toBeGreaterThan(60); // ~170 days, 82+ games
      const gameDays = new Set(games.map((g) => g.dateEt));
      for (const d of rest) expect(gameDays.has(d)).toBe(false);
      expect(rest[0]! > games[0]!.dateEt).toBe(true);
      expect(rest.at(-1)! < games.at(-1)!.dateEt).toBe(true);
    }
  });
});

describe('Team List rest rows', () => {
  it('on by default (round 7, 2.2): toggle checked, rest rows shown', () => {
    render(<CalendarView data={data} size={WIDE} now={NOW} timeZone="UTC" initial={{ mode: 'team', layout: 'list', teamId: TEAM.BOS }} />);
    expect((screen.getByLabelText('Show rest days') as HTMLInputElement).checked).toBe(true);
    expect(allRest(TEAM.BOS)).toEqual(expectedRest(TEAM.BOS));
  });

  // One test per team (was one for all 5: ~5 s under a busy full suite, past Vitest's 5 s)
  it.each(TEAMS.map((t) => [TEAM_BY_ID.get(t)!.tricode, t] as const))('on: every gap day in date order among the game rows, days in a row on one line ("Wed 21 – Thu 22 · 2 days off"), %s', (_, teamId) => {
    {
      render(<CalendarView data={data} size={WIDE} now={NOW} timeZone="UTC" initial={{ mode: 'team', layout: 'list', teamId, showRest: true }} />);
      const games = teamGames(data, teamId);
      const expected = [...games.map((g) => ({ key: g.gameId, date: g.dateEt })), ...expectedRest(teamId).map((d) => ({ key: `rest:${d}`, date: d }))]
        .sort((a, b) => a.date.localeCompare(b.date))
        .map((x) => x.key);
      expect(allRows(teamId)).toEqual(expected);
      const day = (d: string) => `${new Date(`${d}T12:00:00Z`).toLocaleDateString('en-US', { weekday: 'short', timeZone: 'UTC' })} ${Number(d.slice(8))}`;
      const lines = [...document.querySelectorAll<HTMLElement>('[data-rest]')];
      for (const line of lines) {
        const days = rowDays(line);
        const n = days.length;
        const label = [...line.querySelectorAll('[data-testid="big-day"]')].map((e) => e.textContent).join('');
        expect(line.textContent).toBe(`${n > 1 ? `${day(days[0]!)} – ${day(days.at(-1)!)}` : day(days[0]!)} · ${n} day${n > 1 ? 's' : ''} off${label}`);
        // days in a row are one line: the row before is a game's
        expect(line.previousElementSibling?.hasAttribute('data-rest') ?? false).toBe(false);
        // nothing else in a rest row: no logos, tags, season line, copy button
        expect(line.querySelectorAll('img, .ck-tag, .ck-season, button')).toHaveLength(0);
      }
      cleanup();
    }
  });

  it('a holiday on a rest day keeps its label on the line, in the middle of a stretch too', () => {
    const games = [game({ date: '2026-11-23', utc: '2026-11-24T00:00:00Z', home: TEAM.BOS }), game({ date: '2026-11-28', utc: '2026-11-29T00:00:00Z', home: TEAM.BOS })]; // Thanksgiving: Thu, Nov 26
    render(<TeamListView data={dataOf(games)} teamId={TEAM.BOS} tvOnly={false} showRest month="2026-11" size={WIDE} now={NOW} timeZone="UTC" />);
    expect([...document.querySelectorAll('[data-rest]')].map((e) => e.textContent)).toEqual(['Tue 24 – Fri 27 · 4 days offThanksgiving']);
  });

  it('a stretch stops at the month’s edge and at a game day hidden by the TV filter', () => {
    const g = teamGames(data, TEAM.BOS)[0]!;
    const { rows: folded, off } = foldRest(['2026-11-28', '2026-11-29', '2026-11-30', '2026-12-01', '2026-12-03', g, '2026-12-04', '2026-12-05']);
    expect(folded).toEqual(['2026-11-28', '2026-12-01', '2026-12-03', g, '2026-12-04']);
    expect(Object.fromEntries(off)).toEqual({ '2026-11-28': { to: '2026-11-30', days: 3 }, '2026-12-01': { to: '2026-12-01', days: 1 }, '2026-12-03': { to: '2026-12-03', days: 1 }, '2026-12-04': { to: '2026-12-05', days: 2 } });
  });

  it('TV filter: the same rest rows (no fake rest days); a day with a non-TV game shows nothing', () => {
    render(<CalendarView data={data} size={WIDE} now={NOW} timeZone="UTC" initial={{ mode: 'team', layout: 'list', teamId: TEAM.LAL, showRest: true, tvOnly: true }} />);
    const games = teamGames(data, TEAM.LAL);
    expect(allRest(TEAM.LAL, true)).toEqual(expectedRest(TEAM.LAL));
    const nonTv = games.filter((g) => !hasNationalTv(g));
    expect(nonTv.length).toBeGreaterThan(10);
    const shown = new Set(allRows(TEAM.LAL, true));
    for (const g of nonTv) {
      expect(shown.has(g.gameId)).toBe(false);
      expect(shown.has(`rest:${g.dateEt}`)).toBe(false);
    }
    for (const g of games.filter(hasNationalTv)) expect(shown.has(g.gameId)).toBe(true);
  });

  it('the toggle turns the rows on and off; kept across team changes; only in Team List and not on phones', () => {
    render(<CalendarView data={data} size={WIDE} now={NOW} timeZone="UTC" initial={{ mode: 'team', layout: 'list', teamId: TEAM.BOS, showRest: false }} />);
    fireEvent.click(screen.getByLabelText('Show rest days'));
    expect(allRest(TEAM.BOS)).toEqual(expectedRest(TEAM.BOS));
    pickScope('Miami Heat');
    expect(allRest(TEAM.MIA)).toEqual(expectedRest(TEAM.MIA));
    fireEvent.click(screen.getByLabelText('Show rest days'));
    expect(restRows()).toEqual([]);
    fireEvent.click(screen.getByRole('tab', { name: 'Calendar' }));
    expect(screen.queryByLabelText('Show rest days')).toBeNull();
    clearScope();
    expect(screen.queryByLabelText('Show rest days')).toBeNull();
    cleanup();
    render(<CalendarView data={data} size={PHONE} now={NOW} timeZone="UTC" initial={{ mode: 'team', layout: 'list', teamId: TEAM.BOS, showRest: true }} />);
    expect(screen.queryByLabelText('Show rest days')).toBeNull();
    expect(restRows()).toEqual([]);
  });

  it('next game, B2B brackets and game numbers unchanged with rest rows on', () => {
    const off = render(<CalendarView data={data} size={WIDE} now={NOW} timeZone="UTC" initial={{ mode: 'team', layout: 'list', teamId: TEAM.DEN, showRest: false }} />);
    const snap = () =>
      [...document.querySelectorAll('[data-game-id]')].map((e) => [e.getAttribute('data-game-id'), e.getAttribute('data-next'), e.getAttribute('data-b2b'), e.querySelector('.ck-season')?.textContent ?? ''].join('|'));
    const before = snap();
    off.unmount();
    render(<CalendarView data={data} size={WIDE} now={NOW} timeZone="UTC" initial={{ mode: 'team', layout: 'list', teamId: TEAM.DEN, showRest: true }} />);
    expect(snap()).toEqual(before);
    expect(restRows().length).toBeGreaterThan(0);
  });

  it('whole-view copy renders the rest rows too', async () => {
    render(<CalendarView data={data} size={WIDE} now={NOW} timeZone="UTC" initial={{ mode: 'team', layout: 'list', teamId: TEAM.BOS, showRest: true }} />);
    // the capture stage mounts while copying; jsdom can't rasterize, so check what it renders and stop the copy
    // there: jsdom has no img.decode, so the stub never resolves and the copy waits (it outlives the test; this jsdom
    // is this file's alone)
    Object.defineProperty(HTMLImageElement.prototype, 'decode', { value: () => new Promise(() => {}), configurable: true });
    const month = shownMonth();
    const title = screen.getByTestId('team-month').textContent;
    fireEvent.click(screen.getByTestId('share-button'));
    fireEvent.click(screen.getByTestId('copy-view'));
    const stage = await waitFor(() => document.querySelector<HTMLElement>('.ck-capture')!);
    // The shown month, every row of it (games and rest days), not only what's on screen
    expect([...stage.querySelectorAll<HTMLElement>('[data-rest]')].flatMap(rowDays)).toEqual(expectedRest(TEAM.BOS).filter((d) => d.startsWith(month)));
    const want = [...teamGames(data, TEAM.BOS).map((g) => g.dateEt), ...expectedRest(TEAM.BOS)].filter((d) => d.startsWith(month)).length;
    expect([...stage.querySelectorAll<HTMLElement>('.ck-team-rows > [data-row-date]')].flatMap(rowDays)).toHaveLength(want);
    expect(stage.querySelector('[data-testid="team-month"]')!.textContent).toBe(title);
  });
});
