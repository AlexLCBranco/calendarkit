// @vitest-environment jsdom
// CK-102: the travel map easier to read — the frame fits the trip and its labels, one "already here" line, the time
// zones' names and the other NBA cities, miles / km, and a leg's distance never covers a city label.
import { beforeEach, describe, expect, it } from 'vitest';
import { distanceText, distanceUnit, setDistanceUnit } from '../src/components/distance';
import { MAP_H, MAP_W } from '../src/map/basemap';
import { cityDots, zoneLabels } from '../src/map/orient';
import { alreadyHereText, focusLayout, placed } from '../src/map/TravelMap';
import { gameTravel } from '../src/map/travel';
import { boxOf, toPx, WHOLE, type Rect } from '../src/map/view';
import { data } from './feed';

const W = 613; // the League map at 1920 × 1080
const H = (W * MAP_H) / MAP_W;
const colors = (awayId: number) => (id: number) => (id === awayId ? 'a' : 'b') as 'a' | 'b';
const game = (away: string, home: string, date: string) => data.games.find((g) => g.awayTeam.teamTricode === away && g.homeTeam.teamTricode === home && g.dateEt === date)!;
const overlaps = (a: Rect, b: Rect) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

/** The share of the frame (on its fuller axis) the places, their dots and labels take, and whether all is inside. */
function fill(g: ReturnType<typeof game>) {
  const lay = focusLayout(gameTravel(data, g), colors(g.awayTeam.teamId), W);
  const dots = lay.points.map((p) => {
    const q = toPx(lay.view, W, p.loc);
    return { x: q.x - 9, y: q.y - 9, w: 18, h: 18 };
  });
  const box = boxOf([...dots, ...lay.labels.values()])!;
  return { lay, share: Math.max(box.w / W, box.h / H), inside: box.x >= 0 && box.y >= 0 && box.x + box.w <= W && box.y + box.h <= H };
}

describe('the frame', () => {
  it('a short trip (WAS @ BOS, 2026-12-16: Boston → Washington, 394 mi) fills the frame, zoomed in further than before (4)', () => {
    const f = fill(game('WAS', 'BOS', '2026-12-16'));
    expect(f.lay.view.k).toBeGreaterThan(4.5);
    expect(f.share).toBeGreaterThan(0.85);
    expect(f.inside).toBe(true);
  });
  it('a coast-to-coast leg: every place and label inside the frame, filling most of it', () => {
    const g = data.games.find((x) => {
      const tv = gameTravel(data, x);
      return placed(tv.loc) && tv.loc.kind === 'map' && tv.teams.some((t) => (t.prev?.miles ?? 0) > 2300 && t.prev?.loc.kind === 'map' && (!t.next || t.next.loc.kind === 'map'));
    })!;
    expect(g).toBeTruthy();
    const f = fill(g);
    expect(f.inside).toBe(true);
    expect(f.share).toBeGreaterThan(0.75);
  });
  it('every game of the season: places, dots and labels inside the frame; on most games they fill it', () => {
    let n = 0;
    let full = 0;
    for (const g of data.games) {
      const tv = gameTravel(data, g);
      if (!placed(tv.loc) || tv.teams.some((t) => [t.prev, t.next].some((l) => l && l.loc.kind !== 'map')) || tv.loc.kind !== 'map') continue;
      n++;
      const f = fill(g);
      expect(f.inside, g.gameId).toBe(true);
      if (f.share > 0.8) full++;
    }
    expect(full / n).toBeGreaterThan(0.9);
  });
});

describe('"already here": one line instead of a "stayed · 0 mi" per team and leg', () => {
  it('WAS @ BOS on 2026-12-16 (both there since the 14th): one merged line at the arena', () => {
    const g = game('WAS', 'BOS', '2026-12-16');
    const tv = gameTravel(data, g);
    expect(alreadyHereText(tv)).toBe('WAS and BOS already here since Mon, Dec 14');
    const lay = focusLayout(tv, colors(g.awayTeam.teamId), W);
    const texts = lay.points.flatMap((p) => p.lines.map((l) => l.text));
    expect(texts.filter((t) => t.includes('already here'))).toHaveLength(1);
    expect(texts.some((t) => /stay|0 mi/.test(t))).toBe(false);
  });
  it('on a narrow map (the League map at 1280: 284 px) the line wraps in two, so it stays inside the map', () => {
    const g = game('WAS', 'BOS', '2026-12-16');
    const lay = focusLayout(gameTravel(data, g), colors(g.awayTeam.teamId), 284);
    const self = lay.points.find((p) => p.isThis)!;
    expect(self.lines.map((l) => l.text).slice(-2)).toEqual(['WAS and BOS already here', 'since Mon, Dec 14']);
    const r = lay.labels.get(`pt:${self.key}`)!;
    expect(r.x).toBeGreaterThanOrEqual(0);
    expect(r.x + r.w).toBeLessThanOrEqual(284);
  });
  it('a home stand: the home team only, since the first game of the stand', () => {
    const g = game('UTA', 'BOS', '2026-12-18');
    expect(alreadyHereText(gameTravel(data, g))).toBe('BOS already here since Mon, Dec 14');
  });
  it('both teams travelled (WAS @ BOS on the 14th: WAS from Washington, BOS from Brooklyn): no line', () => {
    expect(alreadyHereText(gameTravel(data, game('WAS', 'BOS', '2026-12-14')))).toBeUndefined();
  });
});

describe('miles / km', () => {
  beforeEach(() => setDistanceUnit('mi'));
  it('converts and writes both', () => {
    expect(distanceText(394, 'mi')).toBe('394 mi');
    expect(distanceText(394, 'km')).toBe('634 km');
    expect(distanceText(2445, 'km')).toBe('3,935 km');
    expect(distanceText(0, 'km')).toBe('0 km');
  });
  it('miles by default; the choice is remembered', () => {
    expect(distanceUnit.get()).toBe('mi');
    setDistanceUnit('km');
    expect(distanceUnit.get()).toBe('km');
    expect(localStorage.getItem('ck:distance:v1')).toBe('km');
    setDistanceUnit('mi');
    expect(localStorage.getItem('ck:distance:v1')).toBeNull();
  });
});

describe('orientation', () => {
  it('the whole map: the four zones named along the top, west to east', () => {
    const z = zoneLabels(WHOLE, 900);
    expect(z.map((x) => x.zone)).toEqual(['PT', 'MT', 'CT', 'ET']);
    for (let i = 1; i < z.length; i++) expect(z[i]!.x).toBeGreaterThan(z[i - 1]!.x + 40);
  });
  it('zoomed on the Northeast: only ET', () => {
    const lay = focusLayout(gameTravel(data, game('WAS', 'BOS', '2026-12-16')), colors(0), W);
    expect(zoneLabels(lay.view, W).map((x) => x.zone)).toEqual(['ET']);
  });
  it('every NBA city once, teams of one city on one dot', () => {
    const c = cityDots(data);
    expect(c.flatMap((d) => d.label.split(' '))).toHaveLength(30);
    expect(c.map((d) => d.label)).toEqual(expect.arrayContaining(['BKN NYK', 'LAC LAL']));
    expect(c).toHaveLength(28);
  });
});

describe('a distance label never covers a city label', () => {
  it('every game of the season at 613 and 900 px', () => {
    for (const w of [613, 900]) {
      for (const g of data.games) {
        const tv = gameTravel(data, g);
        if (!placed(tv.loc)) continue;
        const lay = focusLayout(tv, colors(g.awayTeam.teamId), w, { cities: cityDots(data) });
        const pts = [...lay.labels].filter(([k]) => k.startsWith('pt:')).map(([, r]) => r);
        const dist = [...lay.labels].filter(([k]) => k.startsWith('d:')).map(([, r]) => r);
        for (const d of dist) for (const p of pts) expect(overlaps(d, p), `${g.gameId} at ${w}`).toBe(false);
        // the faint cities never cover anything of the game's
        for (const c of lay.cityLabels.values()) for (const r of [...pts, ...dist]) expect(overlaps(c, r), g.gameId).toBe(false);
      }
    }
  });
});

describe('Spots in km', () => {
  it('the miles chip and a row phrase', async () => {
    const { milesFlag, flagPhrase } = await import('../src/data/spots');
    expect(milesFlag('mi').label).toBe('1,000+ miles since last game');
    expect(milesFlag('km').label).toBe('1,609+ km since last game');
    const r = { miles: 1234 } as Parameters<typeof flagPhrase>[0];
    expect(flagPhrase(r, 'miles')).toBe('1,234 mi');
    expect(flagPhrase(r, 'miles', 'km')).toBe('1,986 km');
  });
});
