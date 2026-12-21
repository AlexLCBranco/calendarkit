// A game's link on the public site (CK-122): a Google search for "<away team> <home team> <date>", in a new tab. The
// date is the NBA (ET) game date, as on the calendar.

import { TEAM_BY_ID } from '../data/teams';
import type { GameLink } from '../slate/links';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** The search's address; undefined while a team is undecided. */
export function googleGameUrl(g: { dateEt: string; awayTeam: { teamId: number }; homeTeam: { teamId: number } }): string | undefined {
  const name = (id: number) => {
    const t = TEAM_BY_ID.get(id);
    return t && `${t.city} ${t.name}`;
  };
  const away = name(g.awayTeam.teamId);
  const home = name(g.homeTeam.teamId);
  if (!away || !home) return undefined;
  const [y, m, d] = g.dateEt.split('-').map(Number);
  return `https://www.google.com/search?${new URLSearchParams({ q: `${away} ${home} ${MONTHS[m! - 1]} ${d}, ${y}` })}`;
}

export const appGameLink: GameLink | undefined = googleGameUrl;
export const GAME_LINK_TIP: string = 'Search this game on Google';
export const MATCHUP_TIP: string = GAME_LINK_TIP;
export const SCORE_TIP: string = GAME_LINK_TIP;
