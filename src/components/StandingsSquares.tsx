// Standings › Games (CK-156): a team's last five games and next three as small squares, footykit's league table on the
// NBA's: the opponent over the score (green won, red lost) or over the date (grey, to come). One click opens the row's
// team's calendar with the game ringed (CK-198), a double click the game's page. The same games as the table counts (no Cup Championship), as the
// Playoff race's "Last 5" and "Next 3".

import { memo, useEffect, useRef, type MouseEvent } from 'react';
import { dateFormat, finalScore, matchupText, teamLabel, tipoff } from '../data/model';
import { cellGames } from '../data/standings';
import { TEAM_BY_ID } from '../data/teams';
import { PRIVATE_SITE } from '../gate';
import type { ScheduleGame } from '../shared/nba-schedule/parse';
import type { GameLink } from '../slate/links';
import { oppMark } from '../slate/matchupLink';

export const SQUARES_LAST = 5;
export const SQUARES_NEXT = 3;
/** How long a click waits to see if it is the first half of a double click (footykit's). */
export const DOUBLE_CLICK_WAIT = 250;

const utc = (d: string) => Date.parse(`${d}T12:00:00Z`);
const longDay = (d: string) => dateFormat('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' }).format(utc(d));
const shortDay = (d: string) => dateFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }).format(utc(d));
/** "Spurs'", "Heat's". */
const owns = (name: string) => `${name}${name.endsWith('s') ? '’' : '’s'}`;

/** The square's hover: the game, then what the clicks do. */
export function squareTip(g: ScheduleGame, teamId: number, timeZone?: string): string {
  const r = finalScore(g, teamId);
  const home = g.homeTeam.teamId === teamId;
  const [me, opp] = home ? [g.homeTeam, g.awayTeam] : [g.awayTeam, g.homeTeam];
  const t = tipoff(g, timeZone);
  const first = r
    ? `${longDay(g.dateEt)} · ${teamLabel(me)} ${r.score}, ${teamLabel(opp)} ${r.oppScore} · ${g.isNeutral ? 'neutral court' : home ? 'home' : 'away'}`
    : `${longDay(g.dateEt)}${t.dayOffset ? ` (${t.full})` : `, ${t.time}`} · ${matchupText(g)}`;
  return `${first}\nClick: this game in the ${owns(TEAM_BY_ID.get(teamId)?.name ?? '')} calendar · double click: ${PRIVATE_SITE /* @site game-link */ ? 'game page' : 'search on Google'}`;
}

interface SquareProps {
  g: ScheduleGame;
  teamId: number;
  gameLink?: GameLink;
  timeZone?: string;
  /** Opens the row team's calendar on the game. */
  onGame?: (teamId: number, g: ScheduleGame) => void;
}

function Square({ g, teamId, gameLink, timeZone, onGame }: SquareProps) {
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const r = finalScore(g, teamId);
  const home = g.homeTeam.teamId === teamId;
  // only the opponent is written here: "vs DEN" at home, "@ DEN" away, "N DEN" on a neutral court (CK-179's rule)
  const at = oppMark(g, home);
  const tip = squareTip(g, teamId, timeZone);
  const onClick = (e: MouseEvent<HTMLAnchorElement>) => {
    // ctrl / middle click: the browser's own (the game's page in a new tab)
    if (!onGame || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    clearTimeout(timer.current);
    if (e.detail === 0) onGame(teamId, g); // Enter on the focused square
    else if (e.detail === 1) timer.current = setTimeout(() => onGame(teamId, g), DOUBLE_CLICK_WAIT);
    else if (e.detail === 2) window.open(e.currentTarget.href, '_blank', 'noopener,noreferrer');
  };
  const body = (
    <>
      <span className="ck-sq-opp">
        <span className="ck-sq-at">{`${at}\u00a0`}</span>
        {teamLabel(home ? g.awayTeam : g.homeTeam)}
      </span>
      <span className="ck-sq-res">{r ? `${r.score}-${r.oppScore}` : shortDay(g.dateEt)}</span>
      {/* a window with no room for the score: the points won or lost by (standings.css) */}
      {r && <span className="ck-sq-by">{r.win ? '+' : '−'}{Math.abs(r.score - r.oppScore)}</span>}
    </>
  );
  const common = { className: `ck-sq ck-sq-${r ? (r.win ? 'w' : 'l') : 'next'}`, 'data-tip': tip, 'aria-label': tip, 'data-game-id': g.gameId, 'data-testid': 'st-square' };
  const url = gameLink?.(g);
  return url ? (
    <a {...common} href={url} target="_blank" rel="noopener noreferrer" draggable={false} onClick={onClick}>
      {body}
    </a>
  ) : (
    <span {...common}>{body}</span>
  );
}

export const TeamSquares = memo(function TeamSquares({ games, teamId, ...rest }: Omit<SquareProps, 'g'> & { /** the schedule as of the table (a past date: gamesAsOf) */ games: readonly ScheduleGame[] }) {
  const last = cellGames(games, teamId, 'wl').slice(-SQUARES_LAST);
  const next = cellGames(games, teamId, 'left').slice(0, SQUARES_NEXT);
  return (
    <span className="ck-sqs">
      {/* fewer than five played: the newest stays beside the gap */}
      {Array.from({ length: SQUARES_LAST - last.length }, (_, i) => (
        <span key={`e${i}`} />
      ))}
      {last.map((g) => (
        <Square key={g.gameId} g={g} teamId={teamId} {...rest} />
      ))}
      <span />
      {next.map((g) => (
        <Square key={g.gameId} g={g} teamId={teamId} {...rest} />
      ))}
    </span>
  );
});
