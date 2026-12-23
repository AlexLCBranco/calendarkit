// @vitest-environment jsdom
// CK-146: the League map fills the list's height (frameOf, mapSize) and its key shows only what is on the map.
// CK-147: a travel map's labels keep off its lines and markers; under it only the key numbers are bold; a leg says
// "clock +1h" when the clock moves and nothing when it doesn't.
import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createValueStore } from '../src/components/valueStore';
import { clockText } from '../src/data/tz';
import { arcPoint } from '../src/map/draw';
import LeagueMap, { mapGames, mapSize } from '../src/map/LeagueMap';
import { dayLayout, focusLayout, frameOf, PANEL_H, placed, type FocusLayout } from '../src/map/TravelMap';
import { gameTravel } from '../src/map/travel';
import { natural, toPx, WHOLE, type Rect } from '../src/map/view';
import { data } from './feed';

afterEach(cleanup);
const game = (away: string, home: string, date: string) => data.games.find((g) => g.awayTeam.teamTricode === away && g.homeTeam.teamTricode === home && g.dateEt === date)!;
const layoutOf = (g: ReturnType<typeof game>, w: number, h?: number) => focusLayout(gameTravel(data, g), (id) => (id === g.awayTeam.teamId ? 'a' : 'b'), w, { h });

/** The labels standing on a travel line or a marker, a distance on its own line left out. */
function covered(lay: FocusLayout, w: number): string[] {
  const px = (p: { x: number; y: number }) => toPx(lay.view, w, p, lay.mid);
  const on = (r: Rect, p: { x: number; y: number }) => p.x > r.x && p.x < r.x + r.w && p.y > r.y && p.y < r.y + r.h;
  return [...lay.labels]
    .filter(([k, r]) => {
      const lines = lay.lines.filter((l) => `d:${l.key}` !== k);
      return lay.points.some((p) => on(r, px(p.loc))) || lines.some((l) => Array.from({ length: 201 }, (_, i) => px(arcPoint(l.from, l.to, l.color === 'a' ? 'away' : 'home', i / 200))).some((p) => on(r, p)));
    })
    .map(([k]) => k);
}

describe('labels off the lines and markers', () => {
  it.each([['POR', 'BOS', '2026-12-23'], ['OKC', 'NOP', '2026-12-23']])('%s @ %s: every label stands clear (one sat on a line before)', (a, h, d) => {
    expect(covered(layoutOf(game(a, h, d), 706), 706)).toEqual([]);
  });
  it('the whole season, both maps: clear on more than 9 games in 10 (it was 1 in 20)', () => {
    for (const [w, h] of [[706, undefined], [613, 544]] as const) {
      const games = data.games.filter((g) => placed(gameTravel(data, g).loc));
      const bad = games.filter((g) => covered(layoutOf(g, w, h), w).some((k) => k.startsWith('pt:')));
      expect(bad.length / games.length, `${w} px: ${bad.length} of ${games.length}`).toBeLessThan(0.1);
    }
  });
});

describe('the frame as tall as the list', () => {
  it("the owner's window: the map and its key fill the room; the whole country stays above a game's panel", () => {
    for (const room of [{ width: 613, height: 756 }, { width: 613, height: 966 }, { width: 284, height: 786 }, { width: 613, height: 526 }]) {
      const { width, tall, keys } = mapSize(room);
      expect(4 + tall + 6 + keys).toBeLessThanOrEqual(room.height);
      const f = frameOf(width, tall);
      expect(f.mid - natural(width) / 2).toBeGreaterThanOrEqual(-1);
      expect(f.mid + natural(width) / 2).toBeLessThanOrEqual(tall - PANEL_H);
    }
    const { width, tall, keys } = mapSize({ width: 613, height: 756 });
    expect([width, 4 + tall + 6 + keys]).toEqual([613, 756]);
  });
  it('a dot hovered on the map (no zoom) stays where it was', () => {
    const g = game('POR', 'BOS', '2026-12-23');
    const f = frameOf(613, 702);
    const lay = focusLayout(gameTravel(data, g), () => 'a', 613, { zoom: false, h: f.h, mid: f.mid });
    expect([lay.view, lay.mid]).toEqual([WHOLE, f.mid]);
  });
  it('a busy night (15 games): every game named with both teams but one at most; a line back to the dot from a label standing off', () => {
    const dots = mapGames(data, data.byDate.get('2026-12-23')!);
    const lay = [...dayLayout(dots, 613, frameOf(613, 702)).values()];
    expect(lay).toHaveLength(dots.length);
    expect(lay.filter((r) => r.variant === 2).length).toBeLessThanOrEqual(1);
    expect(lay.some((r) => r.leader)).toBe(true);
  });
});

describe('the key and the lines under the map', () => {
  const G = game('OKC', 'NOP', '2026-12-23');
  const show = (pinned = '') => render(<LeagueMap data={data} games={data.byDate.get(G.dateEt)!} room={{ width: 613, height: 756 }} hover={createValueStore('')} pin={createValueStore(pinned)} timeZone="America/New_York" />);
  beforeEach(() => localStorage.clear());
  it('nothing hovered: the hint, the two dots and the underline, no line keys', () => {
    show();
    const key = screen.getByTestId('map-legend');
    expect(key.textContent).toMatch(/^Hover a game .*B2B.*no B2B/);
    expect(key.textContent).not.toMatch(/away|home|last game|next game|straight-line/);
    expect(screen.getByTestId('map-key-stretch').textContent).toContain('3 games in 4 days, 4 in 6, 6 in 9 or 7 in 11');
    expect(screen.queryByTestId('map-panel')).toBeNull();
  });
  it('a pinned game adds the line keys; the legs: bold numbers only, "clock +1h" only where the clock moves', () => {
    show(G.gameId);
    expect(screen.getByTestId('map-legend').textContent).toMatch(/away.*home.*since last game.*to next game.*straight-line miles.*B2B/);
    const panel = screen.getByTestId('map-panel');
    expect(panel.textContent).not.toContain('TZ');
    const rows = [...panel.querySelectorAll<HTMLElement>('.ck-tv-row')];
    // OKC from Oklahoma City to New Orleans: one zone; NOP on to Brooklyn: an hour later
    expect(rows[0]!.textContent).not.toContain('clock');
    expect(within(panel).getByText(/clock \+1h/).closest('[data-team]')!.getAttribute('data-team')).toBe('NOP');
    for (const b of panel.querySelectorAll('.ck-tv-row b')) expect(b.textContent).toMatch(/^[\d,]+( mi)?$/);
  });
  it('clockText', () => {
    expect([1, -2, 0, undefined].map(clockText)).toEqual(['clock +1h', 'clock −2h', '', '']);
  });
});
