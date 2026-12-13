// CK-70: a past-season square opens its own game's page on ESPN. The rule and the ids in the data are checked against
// the six games opened by hand on 2026-12-13 (each page showed that game's final score).
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { espnGameUrl } from '../src/data/nbaHistory';
import type { PastSeasons } from '../src/data/pastSeries';

const past = JSON.parse(readFileSync('public/data/past-seasons.json', 'utf8')) as PastSeasons;
const finals2025 = (JSON.parse(readFileSync('public/data/history/2025.json', 'utf8')) as { series: { round: number; games: { id: string; date: string; away: string; home: string; as: number; hs: number }[] }[] }).series.find((s) => s.round === 4)!.games[0]!;

// [season, date, away, home, away score, home score, ESPN id]: as checked on ESPN
const CHECKED: [string, string, string, string, number, number, string][] = [
  ['2025-26', '2026-01-15', 'ATL', 'POR', 101, 117, '401810440'],
  ['2025-26', '2026-03-01', 'POR', 'ATL', 101, 135, '401810728'],
  ['2025-26', '2026-01-14', 'CLE', 'PHI', 133, 107, '401810427'],
  ['2024-25', '2024-10-23', 'PHX', 'LAC', 116, 113, '401704637'],
  ['2024-25', '2025-03-02', 'OKC', 'SAS', 146, 132, '401705437'],
];

describe('past-season game pages (ESPN)', () => {
  it('the address rule on the checked games, and the data carries those ids', () => {
    for (const [season, date, away, home, as, hs, id] of CHECKED) {
      const g = past.seasons[season]!.find((x) => x[0] === date && x[1] === away && x[2] === home)!;
      expect(g, `${date} ${away} @ ${home}`).toBeDefined();
      expect([g[3], g[4], g[6]]).toEqual([as, hs, id]);
      expect(espnGameUrl(g[6])).toBe(`https://www.espn.com/nba/game/_/gameId/${id}`);
    }
    expect([finals2025.date, finals2025.away, finals2025.home, finals2025.id]).toEqual(['2025-06-05', 'IND', 'OKC', '401766122']);
    expect(espnGameUrl(finals2025.id)).toBe('https://www.espn.com/nba/game/_/gameId/401766122');
  });

  it('every past game has an ESPN id, none twice', () => {
    for (const games of Object.values(past.seasons)) {
      for (const g of games) expect(g[6], g.slice(0, 3).join(' ')).toMatch(/^\d+$/);
      expect(new Set(games.map((g) => g[6])).size).toBe(games.length);
    }
  });
});
