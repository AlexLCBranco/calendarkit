// A Slate card's game menu (CK-165): this very game on the owner's other pages, in order. Private only (CK-120), behind
// the gate; the public menu has only its Share lines.
// Each team's last 10 games is a question for the owner's StatMuse builder (CK-190): it reads its boxes from the address
// (statmuse-builder, src/domain/url.ts), a team's numbers being the team in the Player box.
// StatsHub is left out (checked 2026-12-24): its game pages need StatsHub's own number, which the schedule does not give.

import { isOver } from '../data/model';
import { TEAM_BY_ID } from '../data/teams';
import type { ScheduleGame } from '../shared/nba-schedule/parse';
import { rotationkitUrl } from './rotationkit';

/** Its page on NBA.com ("nba.com/game/bos-vs-det-0022600001", away first); none while a team is undecided. */
export function nbaGameUrl(g: ScheduleGame): string | undefined {
  const [away, home] = [g.awayTeam, g.homeTeam].map((t) => (t.teamId ? t.teamTricode?.toLowerCase() : ''));
  return away && home ? `https://www.nba.com/game/${away}-vs-${home}-${encodeURIComponent(g.gameId)}` : undefined;
}

export const STATMUSE_BUILDER_URL = 'https://statmuse-builder.vercel.app';

/** The builder's team names (statmuse-builder, src/domain/options.ts, TEAMS) where the cards write a shorter one. */
const BUILDER_NAME: Record<string, string> = { MIN: 'Timberwolves', POR: 'Trail Blazers' };

/** The builder with "<team> stats last 10 games" filled in; none for an undecided team. */
export function lastTenUrl(teamId: number): string | undefined {
  const t = TEAM_BY_ID.get(teamId);
  return t && `${STATMUSE_BUILDER_URL}/?${new URLSearchParams({ player: BUILDER_NAME[t.tricode] ?? t.name, period: 'last 10 games' })}`;
}

/** The game's own pages: Hoop Rotations once the game is over (as the card's "Rotations ↗"), then NBA.com. */
export function gamePages(g: ScheduleGame, now: number): { label: string; url: string }[] {
  const nba = nbaGameUrl(g);
  return [...(isOver(g, now) ? [{ label: 'Hoop Rotations', url: rotationkitUrl(g.gameId) }] : []), ...(nba ? [{ label: 'NBA.com', url: nba }] : [])];
}

/** The menu's links: the game's pages, then each team's last 10 games, away first. */
export function gameLinks(g: ScheduleGame, now: number): { label: string; url: string }[] {
  const lastTen = [g.awayTeam, g.homeTeam].flatMap((t) => {
    const url = lastTenUrl(t.teamId);
    return url ? [{ label: `${TEAM_BY_ID.get(t.teamId)!.name} last 10`, url }] : [];
  });
  return [...gamePages(g, now), ...lastTen];
}
