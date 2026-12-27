// CK-185: a game in a pop-up's list of games, written as everywhere else: "POR 104 @ 107 BOS" (away team, its score, "@",
// the home score, the home team), the winner's side bold and the loser's muted; then "W +3" from one team's side. A game
// with no score yet is "POR @ BOS", its teams right beside the "@" (CK-176). Every part has a place of its own width
// (styles/slate.css), so tricodes, scores and "@" line up down the list.

import type { ReactNode } from 'react';
import { finalScore, teamLabel } from '../data/model';
import type { ScheduleGame } from '../shared/nba-schedule/parse';
import { atMark, neutralProps } from './matchupLink';

type Side = ScheduleGame['homeTeam'];

/** "W +3", "L −5": a played game from one team's side; undefined before its final score. */
export function resultText(game: ScheduleGame, teamId: number): string | undefined {
  const r = finalScore(game, teamId);
  return r && `${r.win ? 'W' : 'L'} ${r.score > r.oppScore ? '+' : '−'}${Math.abs(r.score - r.oppScore)}`;
}

/** `team`: draws a team's tricode with the given class (default: plain text). */
export function GameLine({ game, team = (t, className) => <span className={className}>{teamLabel(t)}</span> }: { game: ScheduleGame; team?: (t: Side, className: string) => ReactNode }) {
  const r = finalScore(game, game.awayTeam.teamId);
  const cls = (won: boolean) => (r ? (won ? ' ck-gl-won' : ' ck-gl-lost') : '');
  const away = cls(!!r?.win);
  const home = cls(!r?.win);
  // the spaces keep the text readable; the grid drops them
  return (
    <span className={`ck-gl${r ? '' : ' ck-gl-open'}`} data-testid="game-line">
      {team(game.awayTeam, `ck-gl-away${away}`)}{' '}
      {r && <><span className={`ck-gl-as${away}`} data-score="">{r.score}</span>{' '}</>}
      <span className="ck-gl-at" {...neutralProps(game.isNeutral)}>{atMark(game)}</span>{' '}
      {r && <><span className={`ck-gl-hs${home}`} data-score="">{r.oppScore}</span>{' '}</>}
      {team(game.homeTeam, `ck-gl-home${home}`)}
    </span>
  );
}
