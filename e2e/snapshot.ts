// The served schedule snapshot (public/data/schedule.json), for specs that need a night in a given state. The daily
// update moves it on, so a spec never names a date that has to be still to come: it asks here for one.

import { readFileSync } from 'node:fs';

export type RawGame = {
  gameId: string;
  gameDateEst: string;
  gameDateTimeUTC: string;
  gameStatus: number;
  gameSubtype?: string;
  gameSubLabel?: string;
  awayTeam: { teamId: number; teamTricode: string | null; score?: number };
  homeTeam: { teamId: number; teamTricode: string | null; score?: number };
};

export const rawSchedule = JSON.parse(readFileSync('public/data/schedule.json', 'utf8')) as { leagueSchedule: { gameDates: { games: RawGame[] }[] } };
export const rawGames = rawSchedule.leagueSchedule.gameDates.flatMap((d) => d.games);

/** A night's games (regular season, Cup, play-in, playoffs; not preseason or All-Star), in tip-off order. */
export const nightGames = (date: string) =>
  rawGames.filter((g) => g.gameDateEst.startsWith(date) && /^00[2456]/.test(g.gameId) && g.homeTeam.teamTricode && g.awayTeam.teamTricode).sort((a, b) => a.gameDateTimeUTC.localeCompare(b.gameDateTimeUTC) || a.gameId.localeCompare(b.gameId));

/**
 * The first night the snapshot has wholly still to play, with at least `starts` different tip-off times and `games`
 * games (YYYY-MM-DD).
 */
export function nightToCome({ starts = 2, games = 2 } = {}): string {
  const dates = [...new Set(rawGames.map((g) => g.gameDateEst.slice(0, 10)))].sort();
  for (const d of dates) {
    const n = nightGames(d);
    if (n.length >= games && n.every((g) => g.gameStatus === 1) && new Set(n.map((g) => g.gameDateTimeUTC)).size >= starts) return d;
  }
  throw new Error(`no night still to play with ${starts}+ tip-off times in the snapshot`);
}
