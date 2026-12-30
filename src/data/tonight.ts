// CK-184, CK-196: a night in a few numbers, for the Slate's header line: its games, the ones on national TV, the teams on the
// second night of a back-to-back and the teams that don't play. The same rules as the cards' own marks (leagueFatigue's
// nights, hasNationalTv). Pure.

import { leagueFatigue } from './fatigue';
import { hasNationalTv, teamLabel, type CalendarData } from './model';
import { TEAM_BY_ID, TEAMS } from './teams';

export interface Tonight {
  games: number;
  tv: number;
  /** On the 2nd night of a back-to-back (they played yesterday too): tricodes, sorted. */
  second: string[];
  /** The teams without a game, sorted; empty while a game's teams are still to be decided (they may be among them). */
  off: string[];
}

export function tonightOf(data: CalendarData, date: string): Tonight {
  const games = data.byDate.get(date) ?? [];
  const second: string[] = [];
  const playing = new Set<number>();
  for (const g of games)
    for (const t of [g.awayTeam, g.homeTeam]) {
      playing.add(t.teamId);
      // as the card's badge (Fatigue.tsx)
      if (leagueFatigue(data).get(g.gameId)?.get(t.teamId)?.nights[0] === 2) second.push(teamLabel(t));
    }
  const off = [...playing].every((id) => TEAM_BY_ID.has(id)) ? TEAMS.filter((t) => !playing.has(t.id)).map((t) => t.tricode) : [];
  return { games: games.length, tv: games.filter(hasNationalTv).length, second: second.sort(), off: off.sort() };
}

/** Those numbers in the header line's words: "9 games", then "2 on TV" and "2nd night: CLE DEN" when there are any;
    `off`: the hover of the games ("Not playing: ATL BOS"), none when every team plays. */
export function nightFacts(t: Tonight): { games: string; more: string[]; off?: string } {
  return {
    games: `${t.games} game${t.games === 1 ? '' : 's'}`,
    more: [...(t.tv ? [`${t.tv} on TV`] : []), ...(t.second.length ? [`2nd night: ${t.second.join(' ')}`] : [])],
    off: t.off.length ? `Not playing: ${t.off.join(' ')}` : undefined,
  };
}
