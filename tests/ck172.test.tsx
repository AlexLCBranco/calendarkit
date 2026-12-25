// @vitest-environment jsdom
// CK-172: under the travel map one plain line per team (how far, how big a trip, when), and two teams' legs over the same
// stretch drawn as one line in both colours with a label each.
import { describe, expect, it } from 'vitest';
import { teamLabel } from '../src/data/model';
import { bendOf, focusLayout, placed } from '../src/map/TravelMap';
import { gameTravel, type TeamTravel } from '../src/map/travel';
import { flightText, sizeWord, travelLine } from '../src/map/travelLine';
import { overlap } from '../src/map/view';
import { data } from './feed';

const game = (away: string, home: string, date: string) => data.games.find((g) => g.awayTeam.teamTricode === away && g.homeTeam.teamTricode === home && g.dateEt === date)!;
const timeZone = 'America/Sao_Paulo';
const line = (g: ReturnType<typeof game>, team: string, today?: string, unit?: 'mi' | 'km') => {
  const tv = gameTravel(data, g);
  return travelLine(tv, tv.teams.find((t) => t.team === team)!, { timeZone, today, unit });
};
const layoutOf = (g: ReturnType<typeof game>, w = 706) => focusLayout(gameTravel(data, g), (id) => (id === g.awayTeam.teamId ? 'a' : 'b'), w);

describe('the line per team', () => {
  it('a back-to-back with travel (DET @ OKC, Dec 22): on the day, from another day, in km', () => {
    const g = game('DET', 'OKC', '2026-12-22');
    expect(line(g, 'DET', '2026-12-22')).toBe('came 1,493 mi (long) from Boston (2 days ago) · after the game flies 755 mi (medium) to Atlanta, about 2 h, plays there tomorrow 21:00 (B2B), clock +1 h');
    expect(line(g, 'DET', '2026-12-20')).toBe('came 1,493 mi (long) from Boston (2 days before) · after the game flies 755 mi (medium) to Atlanta, about 2 h, plays there the next day 21:00 (B2B), clock +1 h');
    expect(line(g, 'DET', '2026-12-22', 'km')).toContain('flies 1,215 km (medium) to Atlanta, about 2 h');
  });
  it('a team at home since its last game', () => {
    const g = data.games.find((x) => {
      const h = gameTravel(data, x).teams.find((t) => t.side === 'home');
      return h?.prev?.stays && !x.isNeutral && h.next && !h.next.stays;
    })!;
    expect(line(g, teamLabel(g.homeTeam))).toMatch(/^already here: at home since [A-Z][a-z]{2}, [A-Z][a-z]{2} \d+ · after the game (flies|goes) /);
  });
  it('the same place before and after: no distance at all', () => {
    const tv = data.games.map((g) => gameTravel(data, g)).find((v) => v.teams.some((t) => t.prev?.stays && t.next?.stays))!;
    expect(travelLine(tv, tv.teams.find((t) => t.prev?.stays && t.next?.stays)!, { timeZone })).toMatch(/^already here: .* since .* · after the game stays, plays here again [^·]*$/);
  });
  it('a short trip: said so, no flight and no flight time', () => {
    const tv = data.games.map((g) => gameTravel(data, g)).find((v) => v.teams.some((t) => t.next && !t.next.stays && t.next.miles! < 150))!;
    const t = tv.teams.find((x) => x.next && !x.next.stays && x.next.miles! < 150)!;
    const after = travelLine(tv, t, { timeZone }).split(' · ')[1]!;
    expect(after).toMatch(/^after the game goes \d+ mi \(short trip\) to /);
    expect(after).not.toMatch(/flies|about/);
  });
});

it('the word for the size, at each limit', () => {
  expect([149, 150, 499, 500, 1200, 1201, 2000, 2001].map((m) => sizeWord(m))).toEqual(['short trip', 'short', 'short', 'medium', 'medium', 'long', 'long', 'coast to coast']);
  expect(sizeWord(5000, true)).toBe('long');
  expect([150, 755, 1493, 2600].map(flightText)).toEqual(['about 1 h', 'about 2 h', 'about 3½ h', 'about 5½ h']);
});

describe('two teams over the same stretch', () => {
  it('DET @ OKC: DET to Atlanta and OKC from Atlanta are one line in both colours, a label each, apart', () => {
    const lay = layoutOf(game('DET', 'OKC', '2026-12-22'));
    const [a, b] = [lay.lines.find((l) => l.key === 'DET:next')!, lay.lines.find((l) => l.key === 'OKC:prev')!];
    expect([a.pair!.key, b.pair!.key]).toEqual([b.key, a.key]);
    // either side of the same middle, 4 px lines touching
    expect(Math.hypot(a.pair!.dx - b.pair!.dx, a.pair!.dy - b.pair!.dy)).toBeCloseTo(4.8, 1);
    expect(overlap(lay.labels.get(`d:${a.key}`)!, lay.labels.get(`d:${b.key}`)!)).toBe(0);
    expect(lay.lines.filter((l) => l.pair)).toHaveLength(2);
  });
  it('every game of the season: two such legs are always paired on one arc and their labels never overlap', () => {
    let n = 0;
    const others = (t: TeamTravel) => [t.prev, t.next].flatMap((l) => (l && !l.stays && placed(l.loc) ? [l.loc.arena] : []));
    for (const g of data.games) {
      const { loc, teams } = gameTravel(data, g);
      if (!placed(loc) || teams.length < 2 || !others(teams[0]!).some((a) => others(teams[1]!).includes(a))) continue;
      const lay = layoutOf(g);
      const dist = [...lay.labels].filter(([k]) => k.startsWith('d:'));
      dist.forEach(([, a], i) => dist.slice(i + 1).forEach(([, b]) => expect(overlap(a, b), g.gameId).toBe(0)));
      for (const a of lay.lines.filter((l) => l.color === 'a' && l.pair)) {
        n++;
        const b = lay.lines.find((l) => l.key === a.pair!.key)!;
        const same = a.from.arena === b.from.arena;
        expect(same ? a.to.arena : a.from.arena).toBe(b.to.arena);
        // the other way round, the other bend is the same arc
        expect(bendOf(a) === bendOf(b), g.gameId).toBe(same);
      }
    }
    expect(n).toBeGreaterThan(10);
  });
});
