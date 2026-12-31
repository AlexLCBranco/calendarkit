// @vitest-environment jsdom
// Schedule-fatigue columns in the Team List (desktop) and the 3-in-4 chip in Team Calendar cells. Every expected
// label is worked out here from the parsed feed with plain date arithmetic (not the app's helpers).

import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { CalendarView } from '../src/components/CalendarView';
import { seasonMonths } from '../src/data/model';
import { TEAM_BY_ID } from '../src/data/teams';
import type { ScheduleGame } from '../src/shared/nba-schedule/parse';
import { data, feed } from './feed';
import { TEAM } from './synthetic';
import { acrossMonths, eachTeamMonth } from './teamMonths';

afterEach(cleanup);

const DESKTOP = { width: 1200, height: 800 };
const NARROW = { width: 1000, height: 800 }; // tablet-ish: below the 1080 px Team List column
const NOW = Date.parse('2026-10-23T15:00:00Z');
const day = (d: string) => Date.parse(`${d}T00:00:00Z`) / 86_400_000;

/** A team's shown games straight from the parsed feed (game types by ID prefix), by ET date. */
const gamesOf = (teamId: number) =>
  feed.games.filter((g) => /^00[2456]/.test(g.gameId) && (g.homeTeam.teamId === teamId || g.awayTeam.teamId === teamId)).sort((a, b) => a.dateEt.localeCompare(b.dateEt));

/** gameId → [highest 3-in-4 position, number of sets], independently. */
function tifOf(teamId: number) {
  const games = gamesOf(teamId);
  const out = new Map<string, [number, number]>();
  for (let i = 0; i + 2 < games.length; i++) {
    if (day(games[i + 2]!.dateEt) - day(games[i]!.dateEt) > 3) continue;
    for (let k = 0; k < 3; k++) {
      const id = games[i + k]!.gameId;
      const [p, n] = out.get(id) ?? [0, 0];
      out.set(id, [Math.max(p, k + 1), n + 1]);
    }
  }
  return out;
}
/**
 * gameId → [games in its merged 3-in-4 stretch, days from its first to its last game inclusive, the game's place]
 *, independently: from a set's first game, the stretch grows while another set starts inside it (and so
 * shares a game with it).
 */
function stretchOf(teamId: number) {
  const games = gamesOf(teamId);
  const isSet = (i: number) => i + 2 < games.length && day(games[i + 2]!.dateEt) - day(games[i]!.dateEt) <= 3;
  const out = new Map<string, [number, number, number]>();
  for (let i = 0; i < games.length; i++) {
    if (!isSet(i)) continue;
    let end = i + 2;
    for (let k = i + 1; k <= end; k++) if (isSet(k)) end = k + 2;
    const s = games.slice(i, end + 1);
    s.forEach((g, k) => out.set(g.gameId, [s.length, day(s.at(-1)!.dateEt) - day(s[0]!.dateEt) + 1, k + 1]));
    i = end;
  }
  return out;
}
const ord = (k: number) => ['', '1st', '2nd', '3rd'][k] ?? `${k}th`;
const shift = (d: string, n: number) => new Date((day(d) + n) * 86_400_000).toISOString().slice(0, 10);
const opponentOf = (g: ScheduleGame, teamId: number) => (g.homeTeam.teamId === teamId ? g.awayTeam : g.homeTeam);

/** The Fatigue component a team should show in game g, worked out from the feed: back-to-back nights by calendar day
 * (night 2 = played the day before, night 1 = plays the day after), each night's home/away, the 3-in-4 position. */
function expected(teamId: number, g: ScheduleGame) {
  const on = (d: string) => gamesOf(teamId).find((x) => x.dateEt === d);
  const home = (x: ScheduleGame) => (x.homeTeam.teamId === teamId ? 'home' : 'away');
  const prev = on(shift(g.dateEt, -1));
  const next = on(shift(g.dateEt, 1));
  const icons = prev ? [[home(prev), false], [home(g), true]] : next ? [[home(g), true], [home(next), false]] : [];
  const [pos] = tifOf(teamId).get(g.gameId) ?? [0, 0];
  const st = stretchOf(teamId).get(g.gameId);
  // The break chip — days to the team's previous / next game by date, 2+ flagged (filled: after), the gap after shown
  // instead when only it is 3+
  const all = gamesOf(teamId).map((x) => x.dateEt).sort();
  const i = all.indexOf(g.dateEt);
  const gap = (a?: string, b?: string) => (a && b ? Math.round((Date.parse(b) - Date.parse(a)) / 86_400_000) : 0);
  const gin = gap(all[i - 1], g.dateEt);
  const gout = gap(g.dateEt, all[i + 1]);
  const rest = gin >= 2 && (gin >= 3 || gout < 3) ? `after ${gin}d` : gout >= 2 ? `before ${gout}d` : '';
  return { night: prev ? '2' : next ? '1' : null, icons, pos, chip: st ? `${st[0]}in${st[1]} · ${ord(st[2])}` : '', place: st?.[2] ?? 0, rest };
}

/** What a rendered Fatigue component shows: badge text, icons in DOM order (= left to right), chip, mirrored. */
function shown(fx: Element) {
  return {
    badge: fx.querySelector('.ck-fx-b2b')?.textContent ?? '',
    // the leg dot: before the first B (1) or after the second B (2), in DOM order = left to right
    leg: (() => {
      const b = fx.querySelector('.ck-fx-b2b');
      const dot = b?.querySelector('.ck-fx-leg');
      return !dot ? null : b!.firstChild === dot ? '1' : b!.lastChild === dot ? '2' : '?';
    })(),
    icons: [...fx.querySelectorAll('.ck-fx-icon')].map((i) => [i.getAttribute('data-kind'), i.classList.contains('ck-fx-tonight')]),
    chip: fx.querySelector('.ck-fx-chip')?.textContent ?? '',
    chipPos: fx.querySelector('.ck-fx-chip')?.className.match(/ck-tif-pos-(\d)/)?.[1],
    night: fx.getAttribute('data-night'),
    empty: fx.classList.contains('ck-fx-empty'),
    rest: (() => {
      const r = fx.querySelector<HTMLElement>('.ck-fx-rest');
      return r ? `${r.dataset.break} ${r.textContent}` : '';
    })(),
    mirror: fx.classList.contains('ck-fx-mirror'),
  };
}

/** Checks one Fatigue component against the independent rule; returns what it showed. */
function checkFatigue(fx: Element, teamId: number, g: ScheduleGame, label: string) {
  const want = expected(teamId, g);
  const got = shown(fx);
  expect(got.night, `${label} night`).toBe(want.night);
  expect(got.badge, `${label} badge`).toBe(want.night ? 'B2B' : '');
  expect(got.leg, `${label} leg dot`).toBe(want.night);
  expect(got.icons, `${label} icons in time order, tonight solid`).toEqual(want.icons);
  expect(!!want.pos, `${label} in a 3-in-4 set iff in a stretch`).toBe(!!want.chip);
  expect(got.chip, `${label} merged 3in4 chip`).toBe(want.chip);
  if (want.chip) expect(got.chipPos).toBe(String(Math.min(3, want.place)));
  // no room beside a back-to-back and a stretch: the break is only in the pop-up's days there (CK-199)
  expect(got.rest, `${label} break chip`).toBe(want.night && want.chip ? '' : want.rest);
  expect(got.empty, `${label} empty slot`).toBe(!want.night && !want.pos && !want.rest);
  return want;
}

describe('Team List fatigue columns (desktop, round 5: the Fatigue component)', () => {
  for (const [name, teamId] of [['LAL', TEAM.LAL], ['BOS', TEAM.BOS], ['NYK', TEAM.NYK]] as const) {
    it(`${name}: the team's and the opponent's Fatigue component on every row, worked out from the feed`, () => {
      const el = render(<CalendarView data={data} size={DESKTOP} now={NOW} timeZone="UTC" initial={{ mode: 'team', layout: 'list', teamId }} />);
      const counts = { n1: 0, n2: 0, tif: 0, empty: 0, oppN1: 0, oppN2: 0, oppTif: 0, oppEmpty: 0 };
      let checked = 0;
      // Month by month (the full-season values on every month's rows)
      eachTeamMonth(data, teamId, (m) => {
      for (const g of gamesOf(teamId).filter((x) => x.dateEt.startsWith(m))) {
        checked++;
        const row = el.container.querySelector(`[data-game-id="${g.gameId}"]`)!;
        const label = `${name} ${g.dateEt}`;
        // columns in order: the rail (date, time), game number, run chip, away team's column, matchup, home team's column, series and "↗", tags
        const order = [...row.children].map((c) => c.className.split(' ')[0]);
        expect(order.slice(order.indexOf('ck-rail')), label).toEqual(['ck-rail', 'ck-gnum', 'ck-row-run', 'ck-fat', 'ck-matchup', 'ck-fat', 'ck-row-links', 'ck-tags', ...order.slice(order.indexOf('ck-tags') + 1)]);
        const team = row.querySelectorAll('[data-testid="fatigue-team"] [data-testid="fatigue"]');
        const opp = row.querySelectorAll('[data-testid="fatigue-opp"] [data-testid="fatigue"]');
        expect([team.length, opp.length], label).toEqual([1, 1]);
        // each team's column is on its own side of away @ home (CK-135): the away team's badge on the right, next to its logo
        const [left, right] = g.awayTeam.teamId === teamId ? [team[0]!, opp[0]!] : [opp[0]!, team[0]!];
        expect(!!(left.compareDocumentPosition(right) & Node.DOCUMENT_POSITION_FOLLOWING), label).toBe(true);
        expect(shown(left).mirror || shown(left).empty, label).toBe(true);
        expect(shown(right).mirror).toBe(false);
        const t = checkFatigue(team[0]!, teamId, g, label);
        const o = checkFatigue(opp[0]!, opponentOf(g, teamId).teamId, g, `${label} opp`);
        // the old labels and chips are gone from the row (not among the tags either)
        expect(row.querySelectorAll('.ck-b2b-label, .ck-tif, .ck-b2b-opp'), label).toHaveLength(0);
        // No dot on the opponent's tricode (its component says it), also on its 2nd night
        expect(row.querySelector('.ck-opp .ck-b2b-mark'), `${label} dot`).toBeNull();
        counts.n1 += +(t.night === '1'); counts.n2 += +(t.night === '2'); counts.tif += +!!t.pos; counts.empty += +(!t.night && !t.pos);
        counts.oppN1 += +(o.night === '1'); counts.oppN2 += +(o.night === '2'); counts.oppTif += +!!o.pos; counts.oppEmpty += +(!o.night && !o.pos);
      }
      });
      expect(checked).toBe(gamesOf(teamId).length);
      // every kind occurs for each team
      for (const [k, v] of Object.entries(counts)) expect(v, `${name} ${k}`).toBeGreaterThan(1);
    });
  }

  it('tooltips on hover and focus: the details (leg, the other night, the merged 3-in-4 stretch) for that team', () => {
    render(<CalendarView data={data} size={DESKTOP} now={NOW} timeZone="UTC" initial={{ mode: 'team', layout: 'list', teamId: TEAM.BOS }} />);
    const own = document.querySelector('[data-testid="fatigue-team"] [data-night="2"]')!;
    fireEvent.mouseOver(own);
    expect(screen.getByTestId('tooltip').firstChild!.textContent).toBe(own.getAttribute('data-tip'));
    expect(screen.getAllByTestId('tip-day').filter((d) => d.hasAttribute('data-b2b')).length).toBeGreaterThanOrEqual(2);
    expect(own.getAttribute('data-tip')).toMatch(/^BOS — 2\/2 · [HA]{2} \(2nd night of a back-to-back\)(\n|$)/);
    fireEvent.keyDown(own, { key: 'Escape' });
    const opp = document.querySelector('[data-testid="fatigue-opp"] [data-tif]')!;
    expect(opp.getAttribute('tabindex')).toBe('0');
    fireEvent.focus(opp);
    expect(screen.getByTestId('tooltip').textContent).toMatch(/\d+in\d+ · \d+(st|nd|rd|th): \d+ games in \d+ days \(/);
    expect(screen.getByTestId('tip-days')).toBeTruthy();
  });

  it('rest rows have no fatigue columns; the TV filter never changes the labels', () => {
    render(<CalendarView data={data} size={DESKTOP} now={NOW} timeZone="UTC" initial={{ mode: 'team', layout: 'list', teamId: TEAM.LAL, showRest: true }} />);
    // One walk of the season reads both the rest rows and the labels (was a walk each: this test and the next
    // walked 9 seasons between them and went past Vitest's 5 s under load)
    const rest: number[] = [];
    const rows = () => [...document.querySelectorAll('[data-game-id]')].map((r) => [r.getAttribute('data-game-id'), [...r.querySelectorAll('.ck-fat')].map((c) => c.textContent).join('|')] as const);
    const all = new Map(
      acrossMonths(data, TEAM.LAL, () => {
        for (const r of document.querySelectorAll('[data-rest]')) rest.push(r.querySelectorAll('.ck-fat, .ck-fx, .ck-b2b-label, .ck-tif, .ck-b2b-opp').length);
        return rows();
      }),
    );
    expect(rest.length).toBeGreaterThan(60);
    for (const n of rest) expect(n).toBe(0);
    const labels = (tvOnly: boolean) => new Map(acrossMonths(data, TEAM.LAL, rows, tvOnly));
    fireEvent.click(screen.getByLabelText('TV games only'));
    const tv = labels(true);
    expect(tv.size).toBeLessThan(all.size);
    for (const [id, text] of tv) expect(text).toBe(all.get(id));
  });

  it('narrower than the 1080 px column (tablet, phone): no columns, B2B labels among the tags as before, no chips', () => {
    for (const size of [NARROW, { width: 390, height: 800 }]) {
      render(<CalendarView data={data} size={size} now={NOW} timeZone="UTC" initial={{ mode: 'team', layout: 'list', teamId: TEAM.BOS }} />);
      // one walk of the season per size, counting all three (was three walks per size)
      const count = (sel: string) => document.querySelectorAll(sel).length;
      const sum = acrossMonths(data, TEAM.BOS, () => [[count('.ck-fat, .ck-fx, .ck-tif, .ck-b2b-opp'), count('.ck-tags .ck-b2b-label'), count('.ck-opp .ck-b2b-mark')]]).reduce((a, b) => a.map((x, i) => x + b[i]!), [0, 0, 0]);
      expect(sum[0]).toBe(0);
      expect(sum[1]).toBeGreaterThan(5);
      // no opponent component here, so the opponent's 2nd night keeps its dot
      expect(sum[2]).toBeGreaterThan(5);
      cleanup();
    }
  });
});

describe('Team Calendar: 3-in-4 chip next to the B2B label', () => {
  it('every month of LAL: chip on exactly the right cells, after the B2B label; not on phones', () => {
    render(<CalendarView data={data} size={DESKTOP} now={NOW} timeZone="UTC" initial={{ mode: 'team', layout: 'calendar', teamId: TEAM.LAL }} />);
    const own = tifOf(TEAM.LAL);
    const byDate = new Map(gamesOf(TEAM.LAL).map((g) => [g.dateEt, g]));
    const months = seasonMonths(data);
    // go to the first month
    for (let i = 0; i < months.length; i++) fireEvent.click(screen.getByRole('button', { name: /previous month/i }));
    let seen = 0;
    for (const m of months) {
      for (const cell of document.querySelectorAll<HTMLElement>('.ck-team-grid [data-date]')) {
        const g = byDate.get(cell.dataset.date!);
        const want = g ? expected(TEAM.LAL, g).chip : '';
        const chip = cell.querySelector('[data-testid="tif"]');
        // The merged chip "4in6 · 2nd", as in the Fatigue component (was the short "3in4·2nd")
        expect(chip?.textContent ?? '', `${cell.dataset.date}`).toBe(want);
        if (chip) {
          expect(chip.getAttribute('data-tip')).toMatch(new RegExp(`^${want}: \\d+ games in \\d+ days \\(.+\\), tonight the \\d+(st|nd|rd|th)$`));
          expect(chip.getAttribute('data-tip-days')).toMatch(/^(\d{4}-\d\d-\d\d:[grt] ?)+$/);
          expect(chip.getAttribute('aria-label')).toBe(chip.getAttribute('data-tip'));
          if (!cell.dataset.outside) seen++; // CK-77: a dimmed box next door is counted in its own month
          // on the team's own line: its logo, its streak, then the B2B label(s), then the chip
          const line = chip.parentElement!;
          expect(line.getAttribute('data-testid')).toBe('team-line');
          const before = [...line.children].slice(0, [...line.children].indexOf(chip)).filter((t) => !t.classList.contains('ck-logo-backing') && !t.classList.contains('ck-streak'));
          expect(before.every((t) => t.classList.contains('ck-b2b-label'))).toBe(true);
          expect(before).toHaveLength(line.querySelectorAll('.ck-b2b-label').length);
        }
      }
      if (m !== months.at(-1)) fireEvent.click(screen.getByRole('button', { name: /next month/i }));
    }
    expect(seen).toBe([...own.keys()].length);
    cleanup();
    render(<CalendarView data={data} size={{ width: 390, height: 800 }} now={NOW} timeZone="UTC" initial={{ mode: 'team', layout: 'calendar', teamId: TEAM.LAL }} />);
    expect(document.querySelectorAll('.ck-tif')).toHaveLength(0);
  });

  it('the scale probe holds the widest merged chip of the season ("7in11 · 2nd")', () => {
    // the probe renders only while measuring; jsdom measures 0-size boxes, so check what it renders on first layout
    const seen: string[] = [];
    const orig = Element.prototype.getBoundingClientRect;
    Element.prototype.getBoundingClientRect = function (this: Element) {
      if (this.closest?.('.ck-team-probe')) seen.push(...[...this.closest('.ck-team-probe')!.querySelectorAll('.ck-tif')].map((c) => c.textContent!));
      return orig.call(this);
    };
    try {
      render(<CalendarView data={data} size={DESKTOP} now={NOW} timeZone="UTC" initial={{ mode: 'team', layout: 'calendar', teamId: TEAM.LAL }} />);
    } finally {
      Element.prototype.getBoundingClientRect = orig;
    }
    expect(new Set(seen)).toEqual(new Set(['7in11 · 2nd']));
    // and that is the longest chip of the season (every stretch of all 30 teams)
    const all = [...TEAM_BY_ID.keys()].flatMap((t) => [...stretchOf(t).values()].map(([n, d, k]) => `${n}in${d} · ${ord(k)}`));
    expect(Math.max(...all.map((c) => c.length))).toBe('7in11 · 2nd'.length);
    expect(TEAM_BY_ID.size).toBe(30);
  });
});
