// Standings › "If the season ended today" › Simulate (CK-99): the games left, day by day from the next one, 7 game days
// at a time with ‹ ›. Click a team to make it the winner (again: clear). A quick-fill menu fills the rest of the season
// or clears the picks. A pick is drawn as a pick (dashed, "your pick"), never as a result: no score.

import { useMemo, useState } from 'react';
import { dateFormat } from '../data/model';
import type { ScheduleGame } from '../shared/nba-schedule/parse';
import type { GamePicks } from '../data/standingsSim';
import { LogoImg, triBadge } from '../gate';
import { TEAM_BY_ID } from '../data/teams';

export const SIM_DAYS = 7;
const fmtDay = (date: string) => dateFormat('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' }).format(Date.parse(`${date}T12:00:00Z`));

export interface SimGamesProps {
  /** The games left, in the order they are played (gamesLeft). */
  left: readonly ScheduleGame[];
  picks: GamePicks;
  onPick: (gameId: string, teamId: number) => void;
  onFill: () => void;
  onClear: () => void;
}

export function SimGames({ left, picks, onPick, onFill, onClear }: SimGamesProps) {
  const days = useMemo(() => {
    const by = new Map<string, ScheduleGame[]>();
    for (const g of left) by.set(g.dateEt, [...(by.get(g.dateEt) ?? []), g]);
    return [...by];
  }, [left]);
  const [page, setPage] = useState(0);
  const [menu, setMenu] = useState(false);
  const pages = Math.max(1, Math.ceil(days.length / SIM_DAYS));
  const at = Math.min(page, pages - 1);
  const shown = days.slice(at * SIM_DAYS, at * SIM_DAYS + SIM_DAYS);
  const team = (g: ScheduleGame, teamId: number) => {
    const t = TEAM_BY_ID.get(teamId);
    const pick = picks.get(g.gameId);
    const won = pick === teamId;
    const tri = t?.tricode ?? String(teamId);
    return (
      <button
        type="button"
        className={`ck-sim-team${won ? ' ck-sim-won' : pick !== undefined ? ' ck-sim-lost' : ''}`}
        data-testid="sim-team"
        data-team={tri}
        aria-pressed={won}
        title={won ? `Your pick: ${tri} wins · click to clear` : `Pick ${tri} to win`}
        onClick={() => onPick(g.gameId, teamId)}
      >
        <LogoImg teamId={teamId} size={16} beside />
        <span {...triBadge(teamId)}>{tri}</span>
      </button>
    );
  };
  return (
    <div className="ck-sim" data-testid="sim-games" data-capture-exclude="true" data-picks={picks.size}>
      <div className="ck-sim-head">
        <b>Games left</b>
        <button type="button" className="ck-arrow" aria-label="Earlier games" title="The 7 game days before" data-testid="sim-prev" disabled={at === 0} onClick={() => setPage(at - 1)}>
          ‹
        </button>
        <span className="ck-sim-range" data-testid="sim-range">
          {shown.length ? `${fmtDay(shown[0]![0])} – ${fmtDay(shown[shown.length - 1]![0])}` : 'No games left'}
        </span>
        <button type="button" className="ck-arrow" aria-label="Later games" title="The next 7 game days" data-testid="sim-next" disabled={at >= pages - 1} onClick={() => setPage(at + 1)}>
          ›
        </button>
        <span className="ck-sim-count" data-testid="sim-count">
          {picks.size ? `${picks.size} of ${left.length} games picked` : `${left.length} games · click a team to pick the winner`}
        </span>
        <span className="ck-sim-menu">
          <button type="button" className="ck-today ck-sim-fill" aria-expanded={menu} data-testid="sim-fill" onClick={() => setMenu((m) => !m)} onBlur={(e) => !e.currentTarget.parentElement?.contains(e.relatedTarget) && setMenu(false)}>
            Quick fill ▾
          </button>
          {menu && (
            <span className="ck-sim-menu-list" role="menu">
              <button type="button" role="menuitem" data-testid="sim-fill-better" onClick={() => (setMenu(false), onFill())}>
                Rest of season: better record wins
              </button>
              <button type="button" role="menuitem" data-testid="sim-fill-clear" disabled={!picks.size} onClick={() => (setMenu(false), onClear())}>
                Clear my picks
              </button>
            </span>
          )}
        </span>
      </div>
      <div className="ck-sim-days">
        {shown.map(([date, games]) => (
          <div key={date} className="ck-sim-day" data-testid="sim-day" data-date={date}>
            <span className="ck-sim-date">{fmtDay(date)}</span>
            {games.map((g) => (
              <div key={g.gameId} className={`ck-sim-game${picks.has(g.gameId) ? ' ck-sim-picked' : ''}`} data-testid="sim-game" data-game={g.gameId} data-pick={picks.has(g.gameId) ? TEAM_BY_ID.get(picks.get(g.gameId)!)?.tricode : undefined}>
                {team(g, g.awayTeam.teamId)}
                <span className="ck-sim-at">@</span>
                {team(g, g.homeTeam.teamId)}
              </div>
            ))}
          </div>
        ))}
      </div>
      <p className="ck-sim-note">Dashed = your pick, not a result. Picks count as wins and losses (the usual tiebreakers); they have no score. Drag a team in a table to put it anywhere in its conference.</p>
    </div>
  );
}
