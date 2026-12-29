// CK-195: a stretch's travel in words, from the saved feed.
import { describe, expect, it } from 'vitest';
import { buildCalendarData, teamGames } from '../src/data/model';
import { TEAM_BY_ID } from '../src/data/teams';
import { tripLines } from '../src/data/trip';
import { stretchSummary, type ZoomSpan } from '../src/data/zoom';
import { stretchRoute } from '../src/map/StretchMap';
import { tripPlace } from '../src/map/StretchTrip';
import { data, feed } from './feed';

const id = (tri: string) => [...TEAM_BY_ID.values()].find((t) => t.tricode === tri)!.id;
const said = (d: typeof data, tri: string, span: ZoomSpan, unit?: 'mi' | 'km') => tripLines(d, id(tri), span, unit).map((l) => (l.when ? `${l.when}: ` : '') + l.text);
const TWO_WEEKS = { from: '2026-12-27', to: '2027-01-09' };

describe('the trip in words (CK-195)', () => {
  it('Toronto, Dec 27 to Jan 9: every trip and stay, the total the header says', () => {
    const played = buildCalendarData({ ...feed, games: feed.games.map((g) => (g.dateEt < '2026-12-27' ? { ...g, status: 'final' as const } : g)) });
    expect(said(played, 'TOR', TWO_WEEKS)).toEqual([
      'Sat, Dec 26: played in Orlando.',
      'Sun, Dec 27: flies Orlando → Toronto, 1,050 mi.',
      'Mon, Dec 28 to Sun, Jan 3: home, 4 games, no travel.',
      'Mon, Jan 4: flies Toronto → Cleveland, 189 mi. Plays there Tue, Jan 5.',
      'Wed, Jan 6: flies Cleveland → Toronto, 189 mi.',
      'Thu, Jan 7 and Fri, Jan 8: home, 2 games on back-to-back nights.',
      '3 flights, 1,428 miles in 14 days.',
    ]);
    expect(stretchSummary(played, id('TOR'), TWO_WEEKS).miles).toBe(1428);
    // not played yet: no past tense
    expect(said(data, 'TOR', TWO_WEEKS)[0]).toBe('Sat, Dec 26: plays in Orlando.');
    expect(said(data, 'TOR', TWO_WEEKS, 'km').at(-1)).toBe('3 flights, 2,298 km in 14 days.');
  });

  it('every team, every two weeks: the total is the header’s, each leg of the map has its line and the other way round', () => {
    for (const t of TEAM_BY_ID.values()) {
      if (!teamGames(data, t.id).length) continue;
      for (let d = Date.parse('2026-10-18T12:00Z'); d < Date.parse('2027-04-11T12:00Z'); d += 14 * 864e5) {
        const iso = (x: number) => new Date(x).toISOString().slice(0, 10);
        const span = { from: iso(d), to: iso(d + 13 * 864e5) };
        const lines = tripLines(data, t.id, span);
        const { miles } = stretchSummary(data, t.id, span);
        const at = `${t.tricode} ${span.from}`;
        expect(lines.at(-1)!.text, at).toContain(miles ? `${miles.toLocaleString('en-US')} mile` : 'No travel');
        expect([...new Set(lines.flatMap((l) => l.leg ?? []))].sort(), at).toEqual(stretchRoute(data, t.id, span).legs.map((l) => l.key).sort());
      }
    }
  });

  it('days in one arena: one line and no travel', () => {
    expect(said(data, 'BOS', { from: '2026-12-23', to: '2026-12-28' })).toEqual(['Wed, Dec 23 to Mon, Dec 28: home, 3 games, no travel.', 'No travel in 6 days.']);
  });

  it('a break at the end whose strip names the next city says it, outside the total', () => {
    // Toronto's strip on Jan 4 says "→ Cleveland 189 mi"; the header's total has only Orlando → Toronto
    expect(said(data, 'TOR', { from: '2026-12-27', to: '2027-01-04' }).slice(-2)).toEqual(['Mon, Jan 4: flies Toronto → Cleveland, 189 mi, for Tue, Jan 5 (not in the total).', '1 flight, 1,050 miles in 9 days.']);
  });

  it('the words go at the left where they fit, else under the map', () => {
    expect(tripPlace(1900, 1100)).toBe('middle');
    expect(tripPlace(1280, 900)).toBe('beside');
    expect(tripPlace(1280, 1100)).toBe('under');
  });
});
