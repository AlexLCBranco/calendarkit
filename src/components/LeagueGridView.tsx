// League → Grid on desktop (CK-154): teams by days. One row per team, one column per day of the week on show, all 30
// teams on one screen; a cell is that day's opponent, an empty cell a day off, the last column the team's games.

import { memo, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import type { ScheduleGame } from '../shared/nba-schedule/parse';
import { countdown } from '../data/holidays';
import { leagueFatigue, markTipProps, type TeamFatigue } from '../data/fatigue';
import { addDays, daysBetween, finalScore, hasNationalTv, markers, matchupText, nationalTv, opponentSecondNight, oppLabel, overtime, perspective, teamLabel, tipoff, type CalendarData } from '../data/model';
import { liveDetail, type GameLive } from '../data/odds';
import { TEAMS } from '../data/teams';
import { triBadge } from '../gate';
import { BigDayLabel } from '../slate/bigDay';
import { useLive } from '../slate/live';
import { TeamLink } from '../slate/teamLink';
import { leagueWeek } from './calendarState';
import { useGridDrag } from './gridDrag';
import { WEEK_LEGEND_H } from './FatigueMark';
import { TeamLogo, type GameLink } from './GameCard';
import { fmtDate, plural, type WidgetSize } from './widget';

/** The rows' order: by tricode, so a team is found by its letters. */
export const GRID_TEAMS = [...TEAMS].sort((a, b) => (a.tricode < b.tricode ? -1 : 1));

/** The day row's height, the gap between rows (px) and the least a team's row takes (a short window scrolls). */
const HEAD_H = 28;
const GAP = 2;
const ROW_MIN = 17;
/** A team row's height: the 30 rows share what is left under the day row and over the key. */
export const gridRowHeight = (room: number) => Math.max(ROW_MIN, (room - HEAD_H - WEEK_LEGEND_H - GRID_TEAMS.length * GAP) / GRID_TEAMS.length);
/** The text size for a row's height. */
export const gridFont = (rowH: number) => Math.min(17, Math.max(11, rowH * 0.68));

/** A cell's hover: when and who (the score once played), TV, what kind of game, the opponent's 2nd night, then (over its days) the row team's rest. */
export function gridTip(data: CalendarData, g: ScheduleGame, teamId: number, f?: TeamFatigue, live?: GameLive, timeZone?: string): string {
  const { awayTeam: a, homeTeam: h } = g;
  const day = fmtDate(g.dateEt, { weekday: 'short', month: 'short', day: 'numeric' });
  const at = g.isNeutral ? 'N' : '@';
  const ot = overtime(g);
  const tip = tipoff(g, timeZone);
  const first = finalScore(g, teamId)
    ? `${day} · ${teamLabel(a)} ${a.score} ${at} ${teamLabel(h)} ${h.score} · ${ot ? `Final/${ot}` : 'Final'}`
    : live
      ? `LIVE ${liveDetail(live)} · ${teamLabel(a)} ${live.away} ${at} ${teamLabel(h)} ${live.home}`
      : `${day}, ${tip.label} · ${matchupText(g)}`;
  const tv = nationalTv(g);
  return [first, tv.length ? `TV: ${tv.join(', ')}` : '', ...markers(g).map((m) => m.long), opponentSecondNight(data, g, teamId), f?.tip].filter(Boolean).join('\n');
}

/** One team's game: "vs XXX" at home (a lighter cell), "@ XXX" away (CK-179). The whole cell is the game's page. */
const GridGame = memo(function GridGame({ data, game: snapshotGame, teamId, gameLink, timeZone }: { data: CalendarData; game: ScheduleGame; teamId: number; gameLink?: GameLink; timeZone?: string }) {
  const { game, live } = useLive(snapshotGame);
  const f = leagueFatigue(data).get(game.gameId)?.get(teamId);
  const home = !game.isNeutral && !!perspective(game, teamId)?.home;
  const night = f?.nights.includes(2) ? 2 : f?.nights.includes(1) ? 1 : undefined;
  const tip = gridTip(data, game, teamId, f, live, timeZone);
  const common = {
    className: `ck-gcell ${home ? 'ck-gcell-home' : 'ck-gcell-away'}${night ? ` ck-gcell-n${night}` : ''}`,
    'data-grid-game': game.gameId,
    'data-game-id': game.gameId, // the selection's (Shift + drag, Shift + click)
    ...markTipProps(f, tip),
    'aria-label': tip,
  };
  const url = gameLink?.(game);
  return url ? (
    <a {...common} href={url} target="_blank" rel="noopener noreferrer" draggable={false}>
      {oppLabel(game, teamId)}
    </a>
  ) : (
    <span {...common} tabIndex={0} role="img">
      {oppLabel(game, teamId)}
    </span>
  );
});

export interface LeagueGridViewProps {
  data: CalendarData;
  /** First day shown (see leagueWeek). */
  start: string;
  tvOnly: boolean;
  size: WidgetSize;
  today?: string;
  timeZone?: string;
  /** Raised when a day header is clicked (the host opens that day in the list). */
  onSelectDate: (date: string) => void;
  /** Raised once when a sideways drag ends on another first day (CK-181); none: no drag (a picture). */
  onStart?: (date: string) => void;
  gameLink?: GameLink;
}

export function LeagueGridView({ data, start, tvOnly, size, today, timeZone, onSelectDate, onStart, gameLink }: LeagueGridViewProps) {
  const grid = useRef<HTMLDivElement>(null);
  // the room under the grid's top, measured before the first paint; the rows render only then (as LeagueWeekView)
  const [top, setTop] = useState<number>();
  useLayoutEffect(() => {
    const el = grid.current;
    const root = el?.closest('.ck-root') ?? el?.parentElement;
    setTop(el && root ? el.getBoundingClientRect().top - root.getBoundingClientRect().top : 0);
  }, [size.width, size.height]);
  const rowH = gridRowHeight(size.height - (top ?? 0));
  // CK-181: the drag. The season's first and last day stop it (a start the arrows left past them can still come back)
  const [first, last] = [data.dates[0] ?? start, addDays(data.dates.at(-1) ?? start, -6)];
  const { shift, onPointerDown } = useGridDrag([Math.min(0, daysBetween(start, first)), Math.max(0, daysBetween(start, last))], onStart && ((n) => onStart(addDays(start, n))));
  const from = addDays(start, shift ?? 0);
  // while the days move, one more at each side
  const dates = useMemo(() => (shift === undefined ? leagueWeek(from) : [addDays(from, -1), ...leagueWeek(from), addDays(from, 7)]), [from, shift]);
  const edge = (i: number) => (shift === undefined ? '' : i === 0 ? ' ck-lgrid-before' : i === dates.length - 1 ? ' ck-lgrid-after' : '');
  const days = useMemo(
    () =>
      dates.map((date) => {
        const games = (data.byDate.get(date) ?? []).filter((g) => !tvOnly || hasNationalTv(g));
        const byTeam = new Map<number, ScheduleGame>();
        for (const g of games) for (const t of [g.awayTeam, g.homeTeam]) byTeam.set(t.teamId, g);
        return { date, n: games.length, byTeam };
      }),
    [data, dates, tvOnly],
  );
  return (
    <section className="ck-lgrid" aria-label="League grid" style={{ '--ck-grow': `${rowH}px`, '--ck-gfont': `${gridFont(rowH)}px` } as CSSProperties}>
      <div ref={grid} className={`ck-lgrid-table${onStart ? ' ck-lgrid-pull' : ''}${shift === undefined ? '' : ' ck-lgrid-moving'}`} role="table" aria-label="Teams by days" onPointerDown={onPointerDown} onDragStart={onStart && ((e) => e.preventDefault())}>
        <div className="ck-lgrid-row ck-lgrid-head" role="row">
          <span role="columnheader" className="ck-lgrid-corner">Team</span>
          <div className="ck-lgrid-days" role="presentation">
          {days.map(({ date, n }, i) => (
            <div key={date} role="columnheader" className={`ck-lgrid-day${edge(i)}${date === today ? ' ck-cell-today' : ''}`} data-date={date}>
              <button type="button" className="ck-wday" data-testid="day-header" disabled={!n} onClick={() => onSelectDate(date)} aria-label={`${fmtDate(date, { weekday: 'long', month: 'long', day: 'numeric' })}: ${plural(n)}`}>
                <span className="ck-wday-name">{fmtDate(date, { weekday: 'short' })}</span>
                <span className="ck-wday-num">{date.endsWith('-01') || date === from ? fmtDate(date, { month: 'short', day: 'numeric' }) : Number(date.slice(8))}</span>
                {n > 0 && <span className="ck-wday-count">{plural(n)}</span>}
              </button>
              <BigDayLabel data={data} date={date} className=" ck-bigday-wday" count={today ? countdown(today, date) : undefined} />
            </div>
          ))}
          </div>
          <span role="columnheader" className="ck-lgrid-n">Games</span>
        </div>
        {top !== undefined &&
          GRID_TEAMS.map((t, row) => {
            const games = days.map((d) => d.byTeam.get(t.id));
            return (
              <div key={t.id} className={`ck-lgrid-row${row % 2 ? ' ck-lgrid-alt' : ''}`} role="row" data-team={t.tricode}>
                <span role="rowheader" className="ck-lgrid-team">
                  <TeamLogo team={{ teamId: t.id, teamTricode: t.tricode } as ScheduleGame['homeTeam']} beside />
                  <TeamLink teamId={t.id} className="ck-lgrid-tri" {...triBadge(t.id)}>
                    {t.tricode}
                  </TeamLink>
                  <TeamLink teamId={t.id} className="ck-lgrid-name">
                    {t.name}
                  </TeamLink>
                </span>
                <div className="ck-lgrid-days" role="presentation">
                  {games.map((g, i) => (
                    <div key={dates[i]} role="cell" className={`ck-lgrid-cell${edge(i)}`} data-date={dates[i]}>
                      {g && <GridGame data={data} game={g} teamId={t.id} gameLink={gameLink} timeZone={timeZone} />}
                    </div>
                  ))}
                </div>
                <span role="cell" className="ck-lgrid-n">
                  {games.filter((g, i) => g && !edge(i)).length}
                </span>
              </div>
            );
          })}
      </div>
      <div className="ck-fm-legend ck-lgrid-key" data-testid="grid-legend">
        {GRID_MARKS.map(([cls, sample, text], i) => (
          <span key={text}>
            {i > 0 && ' · '}
            <span className={`ck-gcell ${cls}`}>{sample}</span> {text}
          </span>
        ))}
      </div>
    </section>
  );
}

/** The grid's cells and their words (the key under it and the header's Key). */
export const GRID_MARKS = [
  ['ck-gcell-home', 'vs BOS', 'home game'],
  ['ck-gcell-away', '@ BOS', 'away game'],
  ['ck-gcell-away ck-gcell-n1', '@ BOS', '1st night of a back-to-back'],
  ['ck-gcell-away ck-gcell-n2', '@ BOS', '2nd night (played yesterday)'],
] as const;
