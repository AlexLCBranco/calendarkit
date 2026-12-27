// CK-184: a night in a few numbers, for the Slate's "Tonight" card: its games, the ones on national TV, the teams on a
// back-to-back (first and second night apart) and the teams that don't play. The same rules as the cards' own marks
// (leagueFatigue's nights, hasNationalTv). Pure.

import { leagueFatigue } from './fatigue';
import { hasNationalTv, teamLabel, type CalendarData } from './model';
import { TEAM_BY_ID, TEAMS } from './teams';

export interface TonightTeam {
  teamId: number;
  tricode: string;
}
export interface Tonight {
  games: number;
  tv: number;
  /** On the 1st night of a back-to-back (they play tomorrow too), by tricode. */
  first: TonightTeam[];
  /** On the 2nd night (they played yesterday too), by tricode. */
  second: TonightTeam[];
  /** The teams without a game; empty while a game's teams are still to be decided (they may be among them). */
  off: TonightTeam[];
}

export function tonightOf(data: CalendarData, date: string): Tonight {
  const games = data.byDate.get(date) ?? [];
  const out: Tonight = { games: games.length, tv: games.filter(hasNationalTv).length, first: [], second: [], off: [] };
  const playing = new Set<number>();
  for (const g of games)
    for (const t of [g.awayTeam, g.homeTeam]) {
      playing.add(t.teamId);
      const night = leagueFatigue(data).get(g.gameId)?.get(t.teamId)?.nights[0]; // as the card's badge (Fatigue.tsx)
      if (night) out[night === 1 ? 'first' : 'second'].push({ teamId: t.teamId, tricode: teamLabel(t) });
    }
  if ([...playing].every((id) => TEAM_BY_ID.has(id))) out.off = TEAMS.filter((t) => !playing.has(t.id)).map((t) => ({ teamId: t.id, tricode: t.tricode }));
  for (const list of [out.first, out.second, out.off]) list.sort((a, b) => a.tricode.localeCompare(b.tricode));
  return out;
}
