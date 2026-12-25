// "Copy the game as text" (CK-167): one line to paste in a message.

import { dateFormat, finalScore, finalStatusText, nationalTv, tipoff } from '../data/model';
import { TEAM_BY_ID } from '../data/teams';
import type { ScheduleGame } from '../shared/nba-schedule/parse';

/** "Boston Celtics 113 @ Detroit Pistons 121 · Wed, Nov 18, 2026 · Final"; before it: its time and national TV. */
export function gameText(g: ScheduleGame, timeZone?: string): string {
  const name = (t: ScheduleGame['homeTeam']) => {
    const team = TEAM_BY_ID.get(t.teamId);
    return team ? `${team.city} ${team.name}` : 'TBD';
  };
  const r = g.awayTeam.teamId ? finalScore(g, g.awayTeam.teamId) : undefined;
  const teams = `${name(g.awayTeam)}${r ? ` ${r.score}` : ''} @ ${name(g.homeTeam)}${r ? ` ${r.oppScore}` : ''}${g.isNeutral ? ' (neutral court)' : ''}`;
  const day = dateFormat('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' }).format(Date.parse(`${g.dateEt}T12:00:00Z`));
  if (r) return `${teams} · ${day} · ${finalStatusText(g.statusText)}`;
  const tip = tipoff(g, timeZone);
  const tv = nationalTv(g);
  // a tip-off after midnight here: its own day beside the game's
  const time = tip.tbd ? 'time TBD' : tip.dayOffset ? `tip-off ${tip.full}` : tip.time;
  return [teams, day, time, ...(tv.length ? [`TV: ${tv.join(', ')}`] : [])].join(' · ');
}
