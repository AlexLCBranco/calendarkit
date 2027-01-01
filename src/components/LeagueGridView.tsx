// League → Grid on desktop (CK-154): teams by days. One row per team, one column per day of the week on show, all 30
// teams on one screen; a cell is that day's opponent, an empty cell a day off, the last column the team's games.

import { memo, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type SyntheticEvent } from 'react';
import type { ScheduleGame } from '../shared/nba-schedule/parse';
import { countdown } from '../data/holidays';
import { leagueFatigue, markTipProps, type TeamFatigue } from '../data/fatigue';
import { addDays, daysBetween, finalScore, hasNationalTv, markers, matchupText, nationalTv, opponentSecondNight, oppLabel, overtime, perspective, teamLabel, tipoff, type CalendarData } from '../data/model';
import { liveDetail, type GameLive } from '../data/odds';
import { restTier, shownGap } from '../data/rest';
import { mergedLabel, stretchMark } from '../data/scheduleTags';
import { TEAMS } from '../data/teams';
import { triBadge } from '../gate';
import { BigDayLabel } from '../slate/bigDay';
import { RestChip } from '../slate/Fatigue';
import { useLive } from '../slate/live';
import { TeamLink } from '../slate/teamLink';
import { leagueWeek } from './calendarState';
import { useGridDrag } from './gridDrag';
import { TeamLogo, type GameLink } from './GameCard';
import { fmtDate, isTouch, plural, type WidgetSize } from './widget';

/** The rows' own order: by tricode, so a team is found by its letters. */
export const GRID_TEAMS = [...TEAMS].sort((a, b) => (a.tricode < b.tricode ? -1 : 1));

/** The rows' order by the "Games" heading (CK-197): most games first, fewest first, or none: A to Z. */
export type GridSort = 'most' | 'fewest' | undefined;
/** What the next click on "Games" sorts by. */
export const nextGridSort = (s: GridSort): GridSort => (s === undefined ? 'most' : s === 'most' ? 'fewest' : undefined);
/** The teams in that order; teams with as many games stay A to Z. */
export const sortGridTeams = (games: (teamId: number) => number, sort: GridSort) => (sort ? [...GRID_TEAMS].sort((a, b) => (sort === 'most' ? -1 : 1) * (games(a.id) - games(b.id))) : GRID_TEAMS);

/** The day row's height (the day, its games, a big day's chip: always room for the three, so the rows never move), the gap between rows (px) and the least a team's row takes (a short window scrolls). */
const HEAD_H = 54;
const GAP = 2;
const ROW_MIN = 17;
/** A team row where the games are tapped (CK-202): the page scrolls. */
const TAP_ROW = 40;
/** Narrower than this a column has no room for the score, nor its big day for the countdown (px, the view's width). */
const SCORE_MIN_WIDTH = 1820;
/** A team row's height: the 30 rows share what is left under the day row. */
export const gridRowHeight = (room: number) => Math.max(ROW_MIN, (room - HEAD_H - GRID_TEAMS.length * GAP) / GRID_TEAMS.length);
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

/** A finished game's result for the row's team, "W 112–104"; `short`: "W" (the score is in the hover). */
export function gridResult(g: ScheduleGame, teamId: number, short = false): string | undefined {
  const r = finalScore(g, teamId);
  return r && `${r.win ? 'W' : 'L'}${short ? '' : ` ${r.score}–${r.oppScore}`}`;
}

/** The Slate's marks for the row's team, small: national TV, its games-in-days stretch, a rest of 3 days or more. Each has the Slate's own pop-up. */
function GridMarks({ game, f }: { game: ScheduleGame; f?: TeamFatigue }) {
  const tv = nationalTv(game);
  const m = f?.tif?.merged;
  const rest = f?.rest && restTier(shownGap(f.rest).gap.days) === 'long';
  if (!tv.length && !m && !rest) return null;
  return (
    <span className="ck-gmarks">
      {tv.length > 0 && (
        <span className="ck-slate-tv-pill" data-tip={tv.join(' · ')} data-testid="grid-tv">
          TV
        </span>
      )}
      {m && (
        <span className={`ck-fx-chip ck-tif-pos-${Math.min(3, m.position)}`} {...stretchMark(m)} {...markTipProps(f)} data-testid="grid-stretch">
          {mergedLabel(m)}
        </span>
      )}
      {rest && <RestChip f={f} slot="c" />}
    </span>
  );
}

/**
 * One team's game: "vs XXX" at home (a lighter cell), "@ XXX" away (CK-179), once played its result before it on the
 * Standings squares' green or red (CK-197). The whole cell is the game's page. `short`: no room for the score.
 */
const GridGame = memo(function GridGame({ data, game: snapshotGame, teamId, gameLink, timeZone, short }: { data: CalendarData; game: ScheduleGame; teamId: number; gameLink?: GameLink; timeZone?: string; short: boolean }) {
  const { game, live } = useLive(snapshotGame);
  const f = leagueFatigue(data).get(game.gameId)?.get(teamId);
  const home = !game.isNeutral && !!perspective(game, teamId)?.home;
  const night = f?.nights.includes(2) ? 2 : f?.nights.includes(1) ? 1 : undefined;
  const tip = gridTip(data, game, teamId, f, live, timeZone);
  const result = gridResult(game, teamId, short);
  const common = {
    className: `ck-gcell ${home ? 'ck-gcell-home' : 'ck-gcell-away'}${result ? ` ck-gcell-${result[0] === 'W' ? 'w' : 'l'}` : ''}${night ? ` ck-gcell-n${night}` : ''}`,
    'data-grid-game': game.gameId,
    'data-game-id': game.gameId, // the selection's (Shift + drag, Shift + click)
    ...markTipProps(f, tip),
    'aria-label': tip,
  };
  const url = gameLink?.(game);
  const body = (
    <>
      <span className="ck-gwords">
        {result && <><span className="ck-gres">{result}</span> </>}
        {oppLabel(game, teamId)}
      </span>
      <GridMarks game={game} f={f} />
    </>
  );
  return url ? (
    <a {...common} href={url} target="_blank" rel="noopener noreferrer" draggable={false}>
      {body}
    </a>
  ) : (
    <span {...common} tabIndex={0} role="img">
      {body}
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
  sort?: GridSort;
  /** Raised by a click on "Games"; none (a picture): plain text. */
  onSort?: (sort: GridSort) => void;
}

/** Lights the rows of the game under the pointer, its two teams', and dims the rest (league-grid.css); undefined: none. Written on the elements: the 30 rows don't render for it. */
function lightGame(table: HTMLElement | null, id: string | undefined) {
  if (!table || table.dataset.lit === id) return;
  for (const r of table.querySelectorAll<HTMLElement>('[data-lit]')) delete r.dataset.lit;
  if (id === undefined) return void delete table.dataset.lit;
  table.dataset.lit = id;
  for (const c of table.querySelectorAll(`[data-grid-game="${id}"]`)) c.closest<HTMLElement>('.ck-lgrid-row')!.dataset.lit = '';
}

export function LeagueGridView({ data, start, tvOnly, size, today, timeZone, onSelectDate, onStart, gameLink, sort, onSort }: LeagueGridViewProps) {
  const grid = useRef<HTMLDivElement>(null);
  // the room under the grid's top, measured before the first paint; the rows render only then (as LeagueWeekView)
  const [top, setTop] = useState<number>();
  useLayoutEffect(() => {
    const el = grid.current;
    const root = el?.closest('.ck-root') ?? el?.parentElement;
    setTop(el && root ? el.getBoundingClientRect().top - root.getBoundingClientRect().top : 0);
  }, [size.width, size.height]);
  const rowH = isTouch(size.width) ? TAP_ROW : gridRowHeight(size.height - (top ?? 0));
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
  // sorted by the week the drag began on: the rows change places at its end, not under the pointer
  const teams = useMemo(() => {
    const n = new Map<number, number>();
    for (const d of sort ? leagueWeek(start) : []) for (const g of data.byDate.get(d) ?? []) if (!tvOnly || hasNationalTv(g)) for (const t of [g.awayTeam, g.homeTeam]) n.set(t.teamId, (n.get(t.teamId) ?? 0) + 1);
    return sortGridTeams((id) => n.get(id) ?? 0, sort);
  }, [data, start, tvOnly, sort]);
  // other days, another order: what is under the pointer is another game
  useLayoutEffect(() => lightGame(grid.current, undefined), [from, shift, tvOnly, sort]);
  const onLight = (e: SyntheticEvent) => {
    if (!onStart || shift !== undefined) return;
    const at = e.target as Element;
    const id = at.closest<HTMLElement>('[data-grid-game]')?.dataset.gridGame;
    // the thin gaps between cells change nothing, so crossing them doesn't flicker
    if (id || at.closest('.ck-lgrid-cell, .ck-lgrid-team, .ck-lgrid-n, .ck-lgrid-head')) lightGame(grid.current, id);
  };
  const short = size.width < SCORE_MIN_WIDTH;
  return (
    <section className="ck-lgrid" aria-label="League grid" style={{ '--ck-grow': `${rowH}px`, '--ck-gfont': `${isTouch(size.width) ? 11 : gridFont(rowH)}px` } as CSSProperties}>
      {!onStart && <GridKey />}
      <div ref={grid} onPointerOver={onLight} onPointerLeave={() => lightGame(grid.current, undefined)} onFocus={onLight} onBlur={() => lightGame(grid.current, undefined)} className={`ck-lgrid-table${onStart ? ' ck-lgrid-pull' : ''}${shift === undefined ? '' : ' ck-lgrid-moving'}`} role="table" aria-label="Teams by days" onPointerDown={onPointerDown} onDragStart={onStart && ((e) => e.preventDefault())}>
        <div className="ck-lgrid-row ck-lgrid-head" role="row">
          <span role="columnheader" className="ck-lgrid-corner">Team</span>
          <div className="ck-lgrid-days" role="presentation">
          {days.map(({ date, n }, i) => (
            <div key={date} role="columnheader" className={`ck-lgrid-day${edge(i)}${date === today ? ' ck-cell-today' : ''}`} data-date={date}>
              <button type="button" className="ck-wday" data-testid="day-header" disabled={!n} onClick={() => onSelectDate(date)} aria-label={`${fmtDate(date, { weekday: 'long', month: 'long', day: 'numeric' })}: ${plural(n)}`}>
                <span className="ck-lgrid-date">
                  <span className="ck-wday-name">{fmtDate(date, { weekday: 'short' })}</span> <span className="ck-wday-num">{date.endsWith('-01') || date === from ? fmtDate(date, { month: 'short', day: 'numeric' }) : Number(date.slice(8))}</span>
                </span>
                {n > 0 && <span className="ck-wday-count">{plural(n)}</span>}
              </button>
              <BigDayLabel data={data} date={date} className=" ck-bigday-wday" count={today && !short ? countdown(today, date) : undefined} />
            </div>
          ))}
          </div>
          <span role="columnheader" className="ck-lgrid-n" aria-sort={sort === 'most' ? 'descending' : sort === 'fewest' ? 'ascending' : 'none'}>
            {onSort ? (
              <button type="button" className="ck-lgrid-sort" data-testid="grid-sort" data-sort={sort} title={GRID_SORT_TIP[nextGridSort(sort) ?? 'az']} onClick={() => onSort(nextGridSort(sort))}>
                Games
                <span aria-hidden="true">{sort === 'most' ? '▼' : sort === 'fewest' ? '▲' : ''}</span>
              </button>
            ) : (
              'Games'
            )}
          </span>
        </div>
        {top !== undefined &&
          teams.map((t, row) => {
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
                      {g && <GridGame data={data} game={g} teamId={t.id} gameLink={gameLink} timeZone={timeZone} short={short} />}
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
    </section>
  );
}

const GRID_SORT_TIP = { most: 'Sort by games: most first', fewest: 'Sort by games: fewest first', az: 'Back to A to Z' };

/** The view's width from which the header's second row has room for the key beside List · Calendar · Grid (px). */
export const GRID_KEY_MIN_WIDTH = 1560;
/** The key: each kind of cell with its own name in it. Beside the layout's switch (ScheduleDestination), and over the Grid in a picture. */
export const GridKey = () => (
  <span className="ck-fm-legend ck-lgrid-key" data-testid="grid-legend">
    {GRID_MARKS.map(([cls, , text, name]) => (
      <span key={name} className={`ck-gcell ${cls}`} title={text}>
        {name}
      </span>
    ))}
  </span>
);

/** The grid's cells, their words in the header's Key and their short names in the page's own key. */
export const GRID_MARKS = [
  ['ck-gcell-home', 'vs BOS', 'home game', 'home game'],
  ['ck-gcell-away', '@ BOS', 'away game', 'away game'],
  ['ck-gcell-away ck-gcell-n1', '@ BOS', '1st night of a back-to-back', '1st night'],
  ['ck-gcell-away ck-gcell-n2', '@ BOS', '2nd night (played yesterday)', '2nd night'],
] as const;
