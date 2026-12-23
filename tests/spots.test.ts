// Spots (CK-100, data/spots.ts): each team's rest, back-to-back night, stretch, road trip, miles and rest edge on a
// night, and the six counts of the top line. A synthetic night (Dec 10) where each count has a known team.
import { describe, expect, it } from 'vitest';
import { edgeText, spotCounts, spotLine, spotRows } from '../src/data/spots';
import { sortSpots } from '../src/components/SpotsView';
import { dataOf, game, TEAM } from './synthetic';

const { BOS, NYK, LAL, DEN, MIA } = TEAM;
const GSW = 1610612744;
const PHX = 1610612756;
const ARENA: Record<number, [string, string, string]> = {
  [BOS]: ['TD Garden', 'Boston', 'MA'],
  [NYK]: ['Madison Square Garden', 'New York', 'NY'],
  [LAL]: ['Crypto.com Arena', 'Los Angeles', 'CA'],
  [DEN]: ['Ball Arena', 'Denver', 'CO'],
  [MIA]: ['Kaseya Center', 'Miami', 'FL'],
};
/** `away` at `home` on `date`, in the home team's arena (GSW / PHX: Denver's, they only visit it here). */
const g = (date: string, away: number, home: number, hour = 0) => {
  const [arenaName, arenaCity, arenaState] = ARENA[home]!;
  return game({ date, utc: `${date.slice(0, 8)}${String(Number(date.slice(8)) + 1).padStart(2, '0')}T0${hour}:00:00Z`, home, away, raw: { arenaName, arenaCity, arenaState } });
};

// LAL: at DEN, at MIA, at NYK (Dec 9), at BOS (Dec 10): the 4th game of a road trip, the 2nd night of a back-to-back,
// ~190 miles from New York. BOS: last played Dec 6 → 4 days, +3 over LAL. MIA: home on Dec 8, at DEN on Dec 10: 2 days,
// ~1,700 miles. DEN: home Dec 3, 4, 6, 7, 9, 10: a 6in8 stretch and the 2nd night of a back-to-back.
const data = dataOf([
  g('2026-12-03', GSW, DEN),
  g('2026-12-04', LAL, DEN),
  g('2026-12-06', LAL, MIA),
  g('2026-12-06', NYK, BOS),
  g('2026-12-06', PHX, DEN),
  g('2026-12-07', GSW, DEN),
  g('2026-12-08', NYK, MIA),
  g('2026-12-09', LAL, NYK),
  g('2026-12-09', PHX, DEN),
  g('2026-12-10', LAL, BOS, 0),
  g('2026-12-10', MIA, DEN, 2),
]);
const night = data.games.filter((x) => x.dateEt === '2026-12-10');
const rows = spotRows(data, night);
const row = (tri: string) => rows.find((r) => r.tricode === tri)!;

describe('spotRows', () => {
  it('one row per team, a game’s away team then its home team', () => {
    expect(rows.map((r) => r.tricode)).toEqual(['LAL', 'BOS', 'MIA', 'DEN']);
  });

  it('the six counts on the night', () => {
    expect(spotCounts(rows)).toEqual({ b2b2: 2, rest: 1, edge: 1, road: 1, stretch: 1, miles: 1 });
    expect([...row('LAL').flags].sort()).toEqual(['b2b2', 'road']);
    expect([...row('BOS').flags].sort()).toEqual(['edge', 'rest']);
    expect([...row('MIA').flags]).toEqual(['miles']);
    expect([...row('DEN').flags].sort()).toEqual(['b2b2', 'stretch']);
  });

  it('rest, back-to-back, stretch, run and miles per team', () => {
    expect(row('LAL')).toMatchObject({ rest: 1, b2b: { night: 2, code: 'AA' }, run: { index: 3 } });
    expect(row('LAL').run!.run.kind).toBe('road');
    expect(row('LAL').miles).toBeGreaterThan(150);
    expect(row('LAL').miles).toBeLessThan(250);
    expect(row('BOS')).toMatchObject({ rest: 4, miles: 0 });
    expect(row('BOS').b2b).toBeUndefined();
    expect(row('MIA').miles).toBeGreaterThan(1000);
    expect(row('MIA').tz).toBe(-2);
    expect(row('DEN').stretch).toEqual({ games: 6, days: 8, position: 6 });
    expect(row('DEN').run!.run.kind).toBe('home');
  });

  it('rest edge: days of rest more than the opponent, both ways', () => {
    expect([row('BOS').edge, row('LAL').edge]).toEqual([3, -3]);
    expect([row('MIA').edge, row('DEN').edge]).toEqual([1, -1]);
    expect([edgeText(3), edgeText(-1), edgeText(0)]).toEqual(['+3 days', '−1 day', 'even']);
  });

  it('a season opener has no rest and so no edge', () => {
    const first = spotRows(data, data.games.filter((x) => x.dateEt === '2026-12-03'));
    expect(first.map((r) => [r.tricode, r.rest, r.edge])).toEqual([
      ['GSW', undefined, undefined],
      ['DEN', undefined, undefined],
    ]);
  });

  it('the next-7-days line says the flags in a few words', () => {
    expect(spotLine(row('LAL'))).toBe('LAL 2nd night, road trip 4/4 (LAL @ BOS)');
    expect(spotLine(row('LAL'), 'road')).toBe('LAL road trip 4/4 (LAL @ BOS)');
    expect(spotLine(row('BOS'), 'miles')).toBeUndefined();
  });

  it('sorting keeps a game’s two teams together', () => {
    expect(sortSpots(rows, 'time', false, true).map((p) => p.map((r) => r.tricode))).toEqual([['LAL', 'BOS'], ['MIA', 'DEN']]);
  });

  it('sorted by another column each team is on its own (CK-141), equal ones by tip-off', () => {
    // most miles first: MIA (1,700), LAL (190), then BOS and DEN, both at home
    expect(sortSpots(rows, 'miles', true, false).map((c) => c.map((r) => r.tricode))).toEqual([['MIA'], ['LAL'], ['BOS'], ['DEN']]);
    expect(sortSpots(rows, 'rest', true, false)[0]!.map((r) => r.tricode)).toEqual(['BOS']);
  });
});
