// CK-170: a team's games around one of its games: up to three before it, the game, up to three after (fewer at the start
// or the end of the season). Pure, from the schedule already loaded.

import type { ScheduleGame } from '../shared/nba-schedule/parse';
import { daysBetween, teamGames, type CalendarData } from './model';

export interface AroundGame {
  game: ScheduleGame;
  home: boolean;
  /** The game the strip is about. */
  current: boolean;
  /** Days without a game between the game before it in the strip and this one (0: a back-to-back, or the strip's first). */
  restBefore: number;
}

export function gamesAround(data: CalendarData, teamId: number, gameId: string, each = 3): AroundGame[] {
  const all = teamGames(data, teamId);
  const at = all.findIndex((g) => g.gameId === gameId);
  if (at < 0) return [];
  return all.slice(Math.max(0, at - each), at + each + 1).map((game, i, shown) => ({
    game,
    home: game.homeTeam.teamId === teamId,
    current: game.gameId === gameId,
    restBefore: i ? Math.max(0, daysBetween(shown[i - 1]!.dateEt, game.dateEt) - 1) : 0,
  }));
}
