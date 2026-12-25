// The row of day squares in a mark's pop-up (CK-178): one team's days from its game before tonight's to the one after it,
// and over the whole 3-in-4 stretch tonight is in, as the two attributes the shared tooltip draws (slate/tooltip.tsx
// DayStrip). So the other night of a back-to-back and the games around a break are seen, never read.

import type { ScheduleGame } from '../shared/nba-schedule/parse';
import { addDays, daysBetween } from './model';

/** The most squares a row has: what is over it is taken out of the middle of its longest run of days off. */
export const ROW_MAX = 9;

export interface DayRow {
  /**
   * `data-tip-days`: "YYYY-MM-DD:<kind>" per day, joined by spaces: "g" a game, "t" tonight, "r" a day off, with a "b"
   * after a night of tonight's back-to-back ("tb"); "x5" = that day and the next ones, five days off left out.
   */
  days: string;
  /** `data-tip-games`: "team:<teamId>", then the row's game ids (the team is said: a pair can be the same two teams twice). */
  games: string;
}

/**
 * The row around `games[at]`; `games` are all the team's games in date order. `stretch`: the first and last date of the
 * 3-in-4 stretch tonight is in; `nights`: the dates of tonight's back-to-back(s). None for a team's only game.
 */
export function dayRow(games: readonly ScheduleGame[], at: number, teamId: number, { stretch, nights = [] }: { stretch?: readonly [string, string]; nights?: readonly string[] } = {}): DayRow | undefined {
  const tonight = games[at];
  if (!tonight) return undefined;
  let a = at > 0 ? at - 1 : at;
  let b = at + 1 < games.length ? at + 1 : at;
  if (stretch) {
    while (a > 0 && games[a - 1]!.dateEt >= stretch[0]) a--;
    while (b + 1 < games.length && games[b + 1]!.dateEt <= stretch[1]) b++;
  }
  if (a === b) return undefined;
  const shown = games.slice(a, b + 1);
  // the days off before each game, and how many of them are left out
  const off = shown.map((g, i) => (i ? Math.max(0, daysBetween(shown[i - 1]!.dateEt, g.dateEt) - 1) : 0));
  const out = off.map(() => 0);
  let over = shown.length + off.reduce((x, y) => x + y, 0) - ROW_MAX;
  // leaving one day out saves nothing (its place says so), so at least two go; a short gap stays, and so does every game
  for (const i of off.map((_, i) => i).sort((x, y) => off[y]! - off[x]!)) {
    if (over <= 0 || off[i]! < 3) break;
    out[i] = Math.min(Math.max(2, over), off[i]! - 1);
    over -= out[i]!;
  }
  const days = shown.flatMap((g, i) => {
    const first = addDays(g.dateEt, -off[i]!);
    const before = Math.ceil((off[i]! - out[i]!) / 2);
    const cells: string[] = [];
    for (let d = 0; d < off[i]!; d++) {
      if (out[i] && d === before) {
        cells.push(`${addDays(first, d)}:x${out[i]}`);
        d += out[i]! - 1;
      } else cells.push(`${addDays(first, d)}:r`);
    }
    return [...cells, `${g.dateEt}:${g === tonight ? 't' : 'g'}${nights.includes(g.dateEt) ? 'b' : ''}`];
  });
  return { days: days.join(' '), games: [`team:${teamId}`, ...shown.map((g) => g.gameId)].join(' ') };
}
