// Small pieces of a game shared by the Slate cards and calendarkit's other views (moved here from
// GameCard.tsx, which re-exports them): the team logo, the tip-off time, the season line's tooltip text.

import type { ReactNode } from 'react';
import type { ScheduleGame } from '../shared/nba-schedule/parse';
import type { SeasonLine, Tipoff } from '../data/model';
import { GAME_LINK_TIP, LogoImg, SCORE_TIP } from '../gate';
import { TEAM_BY_ID } from '../data/teams';
import { TeamLink } from './teamLink';

/**
 * The season line's tooltip: "Game 2, record 0-1 going in, on a 1-game losing streak", or once the game is final
 * "Game 2, record 1-1 after it, on a 1-game winning streak" ('' without a game number).
 */
export const seasonTip = ({ game, record, streak, after }: SeasonLine) =>
  game ? `Game ${game}${record ? `, record ${record.wins}-${record.losses} ${after ? 'after it' : 'going in'}` : ''}${streak ? `, on a ${streak.n}-game ${streak.kind === 'W' ? 'winning' : 'losing'} streak` : ''}` : '';

/** Team logo on its light disc (a team link); an undecided team gets an empty slot of the same size. */
export function TeamLogo({ team, link = true, beside, attrs }: { /** more attributes for its box */ attrs?: Record<string, string | undefined>; team: ScheduleGame['homeTeam']; /** false: never a link (the team picker) */ link?: boolean; /** its tricode is written right beside it (LogoImg) */ beside?: boolean }) {
  return TEAM_BY_ID.has(team.teamId) ? (
    <TeamLink teamId={link ? team.teamId : 0} className="ck-logo-backing" aria-label={team.teamTricode || undefined} {...attrs}>
      <LogoImg teamId={team.teamId} size={16} beside={beside} />
    </TeamLink>
  ) : (
    <span className="ck-logo-empty" aria-hidden="true" />
  );
}

/**
 * Tip-off time ("00:00" past midnight too, no "(+1)": CK-136), its full local date and time on hover. The same on every
 * day, today included (a countdown "in 2h 35m" on today's games
 * was dropped for now, on purpose — docs/HISTORY.md).
 */
export function TipTime({ tip }: { tip: Tipoff }) {
  return tip.tbd ? <>{tip.time}</> : <span title={tip.full}>{tip.time}</span>;
}

/**
 * The game page link as a small "↗" icon (Slate cards, League List / Team List rows):
 * a real `<a target="_blank">` with the tooltip GAME_LINK_TIP; a control, so never in a copy
 * (`data-capture-exclude`) and a marquee never starts on it. Hover styles: `.ck-slate-link` (styles/slate.css).
 */
export const GameLinkIcon = ({ url }: { url: string }) => (
  <a className="ck-slate-link" href={url} target="_blank" rel="noopener noreferrer" draggable={false} title={GAME_LINK_TIP} aria-label={GAME_LINK_TIP} data-testid="game-link" data-capture-exclude="true" onClick={(e) => e.stopPropagation()}>
    ↗
  </a>
);

/**
 * A final score is its game's page (a new tab), wherever it is shown
 * apart from a matchup that already is the game link (Slate cards, List rows, Cup schedule rows). Looks like the score
 * until hovered (pointer, underline: .ck-mlink); never link-styled in images. Without a URL: the plain <span>.
 */
export function ScoreLink({ url, className, children }: { url?: string; className?: string; children: ReactNode }) {
  return url ? (
    <a className={className ? `${className} ck-mlink ck-score-link` : 'ck-mlink ck-score-link'} href={url} target="_blank" rel="noopener noreferrer" draggable={false} tabIndex={-1} title={SCORE_TIP} data-testid="score-link" onClick={(e) => e.stopPropagation()}>
      {children}
    </a>
  ) : (
    <span className={className}>{children}</span>
  );
}
