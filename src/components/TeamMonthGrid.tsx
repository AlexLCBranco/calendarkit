// Team → Calendar: one team's month, a game per day cell; content scaled to the cell.

import { seriesLine } from '../slate/series';
import { useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type FocusEvent, type KeyboardEvent, type MouseEvent, type ReactNode, type SyntheticEvent } from 'react';
import type { ScheduleGame } from '../shared/nba-schedule/parse';
import { daysBetween, hasNationalTv, isOver, leagueSeasonLines, monthGridDays, monthOf, nationalTv, seasonMonths, teamGames, type B2BPair, type CalendarData } from '../data/model';
import { teamThreeInFour, type ThreeInFour } from '../data/scheduleTags';
import { leagueRematches, leagueSeries, type SeriesGame } from '../data/series';
import { opponentB2BTip, opponentSituation, teamStreak, type OpponentSituation } from '../data/opponent';
import { useFatigueInfo } from './fatigueInfo';
import { TEAM_BY_ID } from '../data/teams';
import { CopyButton } from './CopyButton';
import { PRIVATE_SITE } from '../gate';
import { BigDayLabel } from '../slate/bigDay';
import { DayLink } from './dayLink';
import { GameCard, RunLabel, type GameLink } from './GameCard';
import { runLabel, runTip, runTipDays, runTipGames, teamRuns, type Run } from '../data/runs';
import { MonthHint, PickStyle, type DayPick } from './pickDays';
import { createValueStore } from './valueStore';
import { monthNav, PeriodNav } from './PeriodNav';
import { fmtDate, isCompact, isTouch, useTeamB2B, WEEKDAYS, type WidgetSize } from './widget';

/** Smallest team calendar row (px) on desktop/tablet; the grid fills the window above that. */
export const TEAM_CELL_MIN_HEIGHT = 92;
/** Team calendar (desktop/tablet): largest content scale, and the share of a cell's free height it may use. */
export const TEAM_SCALE_MAX = 2;
/**
 * Smallest scale (desktop/tablet). Below 1 only where even 1 doesn't fit the fullest cell: 1280 × 900 since the 3-in-4
 * chip (a cell with B2B + chip + "Peacock" + "NBC Sports Network" took 3 tag rows of a 115 px 6-week cell). The
 * "3in4·2nd" chip and "TV" pill don't lift it: a played game's score line with wide tricodes ("MEM 188 @ 186 MEM" +
 * logos, ~170 px) is wider than the 163 px cell, so it takes 2 lines (worst cell 93 px at scale 1, room 72 px).
 */
export const TEAM_SCALE_MIN = 0.8;
export const TEAM_SCALE_FILL = 0.9;
/**
 * Month cells (desktop): the share of a cell's free height the four lines may use, and the room kept between the
 * matchup line and the cell's edge (px). The text is as big as both allow, per month: a 6-week month's shorter cells
 * get smaller text instead of a scrollbar, and without the two team lines the width is what stops it.
 */
export const TEAM_MONTH_FILL = 0.85;
export const TEAM_MONTH_EDGE = 4;
/** Month cells: the smallest scale — the one-line matchup has to fit a 1280 px window's cells too. */
export const TEAM_MONTH_SCALE_MIN = 0.6;
/** The widest tricode at the app's font (dayflow.ts's `tri` is sized to it). */
const WIDEST_TRICODE = 'MEM';

/**
 * The fullest cell the season can have, for sizing the team calendar: a national TV game (one "TV" pill in cells), as a Cup Final, on night 1 of a travelling back-to-back, with the opponent on its 2nd night.
 */
export function probeCard(data: CalendarData, month?: { teamId: number; fatigue: boolean }): Parameters<typeof GameCard>[0] | undefined {
  const tvText = (g: ScheduleGame) => nationalTv(g).join(' · ').length;
  const g = data.games.reduce<ScheduleGame | undefined>((best, x) => (x.homeTeam.teamId && (!best || tvText(x) > tvText(best)) ? x : best), undefined);
  if (!g) return undefined;
  // both sides the widest tricode (MEM, dayflow.ts), never the TV game's own teams: those change with the schedule, and
  // narrower ones made the probe smaller than real cells (a Christmas game with five networks became the probe: NYK / SAS)
  const widest = data.games.flatMap((x) => [x.homeTeam, x.awayTeam]).find((t) => t.teamTricode === WIDEST_TRICODE) ?? g.homeTeam;
  // final with 3-digit scores (tabular digits: any 3 are as wide) in triple overtime, so a cell with a score fits too
  const game: ScheduleGame = { ...g, gameId: 'ck-probe', gameType: 'cup-final', status: 'final', statusText: 'Final/3OT', homeTeam: { ...widest, score: 188 }, awayTeam: { ...widest, score: 186 } };
  const pair = { teamId: widest.teamId, first: game, second: game, code: 'AA', fromCity: '', toCity: '', travels: true } as B2BPair;
  // and in the widest 3-in-4 chip of the season: "7in11 · 2nd" (cells show the merged chip)
  const tif: ThreeInFour = { position: 3, sets: [], merged: { ids: Array(7).fill(''), dates: Array(7).fill('2026-11-01'), days: 11, position: 2 } };
  // and the widest streak ("W10")
  const lines = new Map([[widest.teamId, { streak: { kind: 'W' as const, n: 10 } }]]);
  // and the season-series chip of a 4-game series' last meeting ("G4/4")
  const series: SeriesGame = { series: { games: [game, game, game, game], teams: [widest.teamId, widest.teamId] }, n: 4 };
  // and the opponent's fullest line: a record, the widest streak, a travelling back-to-back night, the widest chip, days off
  const opp: OpponentSituation = { teamId: widest.teamId, tricode: WIDEST_TRICODE, record: { wins: 41, losses: 41 }, streak: { kind: 'W', n: 10 }, b2b: { pair, night: 2 }, tif, rest: { days: 10, tier: 'long', tip: '' } };
  if (month) {
    // the month cell: the calendar's own team against the widest tricode, a finished game (its score line is the
    // widest matchup), every chip of both team lines. Its first line is a Cup quarterfinal's: the Cup Final has no
    // series chip, so "Cup Final" beside "G4/4" is wider than any real cell and made every month's text smaller (CK-149)
    const own = data.games.flatMap((x) => [x.homeTeam, x.awayTeam]).find((t) => t.teamId === month.teamId) ?? widest;
    const mGame: ScheduleGame = { ...game, gameType: 'regular', isCupKnockout: true, isCupGroupGame: false, gameSubLabel: 'Quarterfinal', homeTeam: { ...own, score: 188 }, awayTeam: { ...widest, score: 186 } };
    return { game: mGame, teamId: own.teamId, b2b: [{ pair, night: 1 }], tif, opp, now: 0, timeZone: 'UTC', bothTeams: true, logos: true, scores: true, tvPill: true, size: 'compact', series, month: { fatigue: month.fatigue, streak: { kind: 'W', n: 10 }, probe: true } };
  }
  return { game, teamId: widest.teamId, b2b: [{ pair, night: 1 }], tif, lines, opp, oppShort: true, now: 0, timeZone: 'UTC', bothTeams: true, logos: true, scores: true, tvPill: true, size: 'compact', series };
}

export interface TeamMonthGridProps {
  data: CalendarData;
  teamId: number;
  month: string;
  onMonthChange: (month: string) => void;
  size: WidgetSize;
  now: number;
  timeZone?: string;
  onOpenGame?: (gameId: string) => void;
  /** The "↗" on each game cell: raised with its id; the host opens the game's page. */
  gameLink?: GameLink;
  /** National TV games only. */
  tvOnly?: boolean;
  /** Own month header (default); off when the host shows the navigation (CalendarView's top bar). */
  nav?: boolean;
  /**
   * Local date of today, highlighted like the league week view's today. CalendarView passes the clock's —
   * the day strip's and the Today buttons' today — so it moves at midnight, also after sleep or a tab switch.
   */
  today?: string;
  /** Road trips and homestands: a label on each of their games (Team views). */
  runs?: boolean;
  /** Month range (desktop): the line above the weekday names (team, record, standing, month). Not in a copy. */
  head?: ReactNode;
  /** A click on a run's tag opens the whole run (CK-152); with it, the line under the month on how to zoom in. */
  onRun?: (run: Run) => void;
  /** "Pick days" is on: a click on a day picks it, and nothing else in the month reacts. */
  pick?: DayPick;
}

/** The tapped day's game comes into view as it opens. */
const showDetail = (el: HTMLElement | null) => el?.scrollIntoView?.({ block: 'nearest' });

export function TeamMonthGrid({ data, teamId, month, onMonthChange, size, now, timeZone, onOpenGame, gameLink, tvOnly = false, nav = true, today, runs = false, head, onRun, pick }: TeamMonthGridProps) {
  const compact = isCompact(size);
  // CK-202: a day is one tap, its game opens under the month
  const touch = isTouch(size.width);
  const byDate = useMemo(() => new Map(teamGames(data, teamId).filter((g) => !tvOnly || hasNationalTv(g)).map((g) => [g.dateEt, g])), [data, teamId, tvOnly]);
  const b2b = useTeamB2B(data, teamId);
  const tif = teamThreeInFour(data, teamId);
  const [selected, setSelected] = useState<string | undefined>();
  const selectedGame = selected ? byDate.get(selected) : undefined;
  // on a desktop window: the four-line cells; phones keep theirs
  const monthCell = !compact;
  const fatigue = useFatigueInfo();
  const cells = useMemo(() => monthGridDays(month), [month]);
  const weeks = cells.length / 7;
  // CK-77: a month grid's boxes before the 1st and after the last day show the months next door, dimmed
  const outside = (date: string) => monthOf(date) !== month;
  const months = useMemo(() => new Set(seasonMonths(data)), [data]);
  const dayLabel = (date: string) => (outside(date) ? fmtDate(date, { month: 'short', day: 'numeric' }) : Number(date.slice(8)));

  // No lines between cells (B2B nights, road trips / homestands): each game's own labels say it.
  // every shown game of a run carries its own label (its place in the run)
  const runTags = useMemo(() => {
    if (!runs) return [];
    const { byGame } = teamRuns(data, teamId);
    return cells.flatMap((d, i) => {
      const g = byDate.get(d);
      const at = g && byGame.get(g.gameId);
      return at ? [{ i, ...at }] : [];
    });
  }, [runs, cells, byDate, data, teamId]);

  const cardProps = (g: ScheduleGame) => ({
    game: g,
    teamId,
    b2b: b2b.byGame.get(g.gameId),
    tif: compact ? undefined : tif.get(g.gameId),
    opponentB2B: opponentB2BTip(data, g, teamId),
    // the opponent's own line (desktop cells): its record, streak and how tired or rested it is
    opp: compact ? undefined : opponentSituation(data, g, teamId),
    oppShort: true,
    month: monthCell ? { fatigue, streak: teamStreak(data, g, teamId) } : undefined,
    // the season-series chip and its popup (CK-92), as on the Slate; phones keep the tooltip line
    series: compact ? undefined : leagueSeries(data).get(g.gameId),
    rematch: compact ? undefined : leagueRematches(data).get(g.gameId),
    now,
    timeZone,
  });
  const place = (i: number): CSSProperties => ({ gridRow: Math.floor(i / 7) + 2, gridColumn: (i % 7) + 1 });

  // Desktop/tablet: cell content scaled (CSS zoom) to use the cell. The scale is the largest (0.05 steps, from
  // TEAM_SCALE_MAX down to TEAM_SCALE_MIN) at which the fullest possible cell (probeCard) fits a cell of a 6-week month — the smallest
  // cells — so it doesn't change from month to month. The probe is rendered only while measuring, before paint.
  // Month cells: the same probe idea, against the shown month's own cells (5 or 6 weeks) and the matchup line's width.
  const probe = useMemo(() => probeCard(data, monthCell ? { teamId, fatigue } : undefined), [data, monthCell, teamId, fatigue]);
  const [scale, setScale] = useState({ key: '', s: 1 });
  const key = `${size.width}x${size.height}${monthCell ? `m${weeks}${fatigue ? 'f' : ''}t${teamId}${head ? 'h' : ''}` : ''}`;
  const measuring = !compact && !!probe && scale.key !== key;
  const grid = useRef<HTMLDivElement>(null);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- after every render on purpose: the measuring guard ends it once the scale matches
  useLayoutEffect(() => {
    const g = grid.current;
    const cell = g?.querySelector<HTMLElement>('.ck-day-cell');
    const card = g?.querySelector<HTMLElement>('.ck-team-probe > .ck-card');
    if (!measuring || !g || !cell || !card) return;
    const cs = getComputedStyle(cell);
    const px = (v: string) => parseFloat(v) || 0;
    const c = cell.getBoundingClientRect();
    const gap = px(getComputedStyle(g).rowGap);
    const h6 = monthCell ? c.height : Math.max(TEAM_CELL_MIN_HEIGHT, (weeks * (c.height + gap)) / 6 - gap);
    const num = cell.querySelector('.ck-daynum')!.getBoundingClientRect();
    const free = h6 - (num.bottom - c.top) - px(cs.rowGap) - px(cs.paddingBottom) - px(cs.borderBottomWidth);
    const room = free * (monthCell ? TEAM_MONTH_FILL : TEAM_SCALE_FILL);
    card.parentElement!.style.width = `${c.width}px`;
    if (monthCell) {
      // zoom scales the card evenly: measure it once at 1, take the largest scale both limits allow, then check it
      card.style.zoom = '1';
      const inner = card.clientWidth - TEAM_MONTH_EDGE;
      const lineWidth = () => Math.max(...[...card.children].map((el) => el.getBoundingClientRect().width));
      const fits = () => card.getBoundingClientRect().height <= room && lineWidth() <= inner;
      const h1 = card.getBoundingClientRect().height;
      const w1 = lineWidth();
      // nothing to measure (no layout yet): the natural size
      if (!(h1 > 0 && w1 > 0)) return setScale({ key, s: 1 });
      let m = Math.max(TEAM_MONTH_SCALE_MIN, Math.floor(Math.min(TEAM_SCALE_MAX, room / h1, inner / w1) * 100) / 100);
      for (card.style.zoom = String(m); m > TEAM_MONTH_SCALE_MIN && !fits(); card.style.zoom = String(m)) m = Math.round((m - 0.01) * 100) / 100;
      setScale({ key, s: m });
      return;
    }
    let s = TEAM_SCALE_MAX;
    for (; s > TEAM_SCALE_MIN; s = Math.round((s - 0.05) * 100) / 100) {
      card.style.zoom = String(s);
      if (card.getBoundingClientRect().height <= room && card.scrollWidth <= card.clientWidth) break;
    }
    setScale({ key, s: Math.max(TEAM_SCALE_MIN, s) });
  });
  const s = compact ? 1 : scale.s;
  const detailRun = touch && selectedGame ? teamRuns(data, teamId).byGame.get(selectedGame.gameId) : undefined;
  // the day under the pointer while picking
  const [over] = useState(() => createValueStore(''));
  const dayAt = (e: SyntheticEvent) => (e.target as Element).closest<HTMLElement>('.ck-day-cell')?.dataset.date;
  const picking = pick && {
    onClickCapture: (e: MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();
      const date = dayAt(e);
      if (date) pick.onDay(date);
    },
    onKeyDown: (e: KeyboardEvent) => {
      const date = dayAt(e);
      if (!date || (e.key !== 'Enter' && e.key !== ' ')) return;
      e.preventDefault();
      pick.onDay(date);
    },
    onMouseOver: (e: MouseEvent) => over.set(dayAt(e) ?? ''),
    onMouseLeave: () => over.set(''),
    onFocus: (e: FocusEvent) => over.set(dayAt(e) ?? ''),
  };

  return (
    <section className="ck-team-month" aria-label={`${TEAM_BY_ID.get(teamId)?.name ?? 'Team'} schedule`} data-span="month">
      {nav && <PeriodNav {...monthNav(month, seasonMonths(data), onMonthChange)} />}
      {monthCell && head}
      <div
        ref={grid}
        {...picking}
        className={`ck-grid ck-team-grid${pick ? ' ck-picking' : ''}`}
        role="grid"
        data-weeks={weeks}
        data-scale={s}
        style={{ gridTemplateRows: `auto repeat(${weeks}, ${compact ? '1fr' : `minmax(${TEAM_CELL_MIN_HEIGHT}px, 1fr)`})`, '--ck-team-scale': s } as CSSProperties}
      >
        {measuring && (
          <div className="ck-cell ck-team-probe" aria-hidden="true">
            <GameCard {...probe} timeZone={timeZone} gameLink={gameLink} />
          </div>
        )}
        {WEEKDAYS.map((d, i) => (
          <div key={d} className="ck-grid-head" role="columnheader" style={{ gridRow: 1, gridColumn: i + 1 }}>
            {compact ? d[0] : d}
          </div>
        ))}
        {cells.map((date, i) => {
          const g = byDate.get(date);
          const nights = g && b2b.byGame.get(g.gameId);
          const cls = `ck-cell ck-day-cell${g ? ' ck-cell-game' : ''}${g && isOver(g, now) ? ' ck-cell-past' : ''}${selected === date ? ' ck-cell-selected' : ''}${today === date ? ' ck-cell-today' : ''}${!compact && g && hasNationalTv(g) ? ' ck-cell-tv' : ''}${outside(date) ? ' ck-cell-outside' : ''}`;
          // a dimmed box: its game clicks as usual; its empty part moves the calendar to its month (inside the season)
          const onClick = (e: MouseEvent) => {
            if (outside(date) && months.has(monthOf(date)) && !(e.target as HTMLElement).closest('.ck-card, button, a')) return onMonthChange(monthOf(date));
            if (g) setSelected(touch && selected === date ? undefined : date);
          };
          return (
            <div key={date} className={cls} role="gridcell" tabIndex={pick ? 0 : undefined} data-date={date} data-b2b={nights?.map((n) => n.night).join(' ')} data-outside={outside(date) || undefined} data-goto-month={outside(date) && months.has(monthOf(date)) ? monthOf(date) : undefined} style={place(i)} onClick={onClick}>
              {/* a month's dimmed boxes say their month ("Nov 30") */}
              <span className="ck-daynum">
                <DayLink date={date}>{dayLabel(date)}</DayLink>
              </span>
              {g && <GameCard {...cardProps(g)} watch bothTeams={!compact} logos={!compact} scores={!compact} shortB2B={compact || touch} tvPill={!compact} size="compact" onOpenGame={compact ? undefined : onOpenGame} gameLink={compact ? undefined : gameLink} seriesTip={compact ? seriesLine(data, g) : undefined} lines={compact ? undefined : leagueSeasonLines(data).get(g.gameId)} />}
              <BigDayLabel data={data} date={date} className=" ck-bigday-cell" />
              {g && PRIVATE_SITE /* @site copy-pictures */ && <CopyButton hover label="Copy day as image" of=".ck-day-cell" testId="copy-day" />}
            </div>
          );
        })}
        {runTags.map((t) => (
          <div key={`tag${t.i}`} className={`ck-run-tag${outside(cells[t.i]!) ? ' ck-run-wide-num' : ''}${outside(cells[t.i]!) ? ' ck-run-outside' : ''}`} data-run={t.run.kind} style={place(t.i)}>
            <RunLabel kind={t.run.kind} text={runLabel(t.run, t.index)} tip={runTip(t.run, t.index) + (onRun ? `\nClick: these ${daysBetween(t.run.from, t.run.to) + 1} days` : '')} days={runTipDays(t.run, t.index)} games={runTipGames(t.run)} onOpen={onRun && (() => onRun(t.run))} />
          </div>
        ))}
      </div>
      {pick?.first && <PickStyle first={pick.first} over={over} />}
      {onRun && <MonthHint pick={pick} over={over} />}
      {compact && selectedGame && (
        <div className="ck-detail">
          <div className="ck-detail-date">{fmtDate(selectedGame.dateEt, { weekday: 'short', month: 'short', day: 'numeric' })}</div>
          <GameCard {...cardProps(selectedGame)} bothTeams logos onOpenGame={onOpenGame} copyable />
        </div>
      )}
      {touch && selectedGame && (
        <div className="ck-detail ck-team-rows" data-testid="day-detail" ref={showDetail} key={selectedGame.gameId}>
          <div className="ck-detail-date">
            <DayLink date={selectedGame.dateEt}>{fmtDate(selectedGame.dateEt, { weekday: 'short', month: 'short', day: 'numeric' })}</DayLink>
            {detailRun && <RunLabel kind={detailRun.run.kind} text={runLabel(detailRun.run, detailRun.index)} tip={runTip(detailRun.run, detailRun.index)} days={runTipDays(detailRun.run, detailRun.index)} games={runTipGames(detailRun.run)} onOpen={onRun && (() => onRun(detailRun.run))} />}
            <BigDayLabel data={data} date={selectedGame.dateEt} />
          </div>
          <GameCard game={selectedGame} teamId={teamId} now={now} timeZone={timeZone} b2b={b2b.byGame.get(selectedGame.gameId)} opponentB2B={opponentB2BTip(data, selectedGame, teamId)} series={leagueSeries(data).get(selectedGame.gameId)} rematch={leagueRematches(data).get(selectedGame.gameId)} tif={tif.get(selectedGame.gameId)} bothTeams logos scores gameLink={gameLink} linkIcon copyable watch />
        </div>
      )}
    </section>
  );
}
