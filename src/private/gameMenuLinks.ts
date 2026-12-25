// A Slate card's game menu (CK-165): this very game on the owner's other pages, in order. Private only (CK-120), behind
// the gate; the public menu has only its Share lines.
// StatsHub is left out (checked 2026-12-24): its game pages need StatsHub's own number, which the schedule does not give.

import { isOver } from '../data/model';
import type { ScheduleGame } from '../shared/nba-schedule/parse';
import { rotationkitUrl } from './rotationkit';

/** Its page on NBA.com ("nba.com/game/bos-vs-det-0022600001", away first); none while a team is undecided. */
export function nbaGameUrl(g: ScheduleGame): string | undefined {
  const [away, home] = [g.awayTeam, g.homeTeam].map((t) => (t.teamId ? t.teamTricode?.toLowerCase() : ''));
  return away && home ? `https://www.nba.com/game/${away}-vs-${home}-${encodeURIComponent(g.gameId)}` : undefined;
}

/** The menu's links: Hoop Rotations once the game is over (as the card's "Rotations ↗"), then NBA.com. */
export function gameLinks(g: ScheduleGame, now: number): { label: string; url: string }[] {
  const nba = nbaGameUrl(g);
  return [...(isOver(g, now) ? [{ label: 'Hoop Rotations', url: rotationkitUrl(g.gameId) }] : []), ...(nba ? [{ label: 'NBA.com', url: nba }] : [])];
}
