// League → Calendar on desktop: 7 day columns, one week, every game of each day as a line.

import { BigDayLabel } from '../slate/bigDay';
import { seriesLine } from '../slate/series';
import { useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import type { ScheduleGame } from '../shared/nba-schedule/parse';
import { bigDayOf, countdown } from '../data/holidays';
import { isCupGame } from '../data/cupSchedule';
import { finalScore, hasNationalTv, nationalTv, overtime, teamLabel, type CalendarData } from '../data/model';
import { leagueWeek } from './calendarState';
import { CopyButton } from './CopyButton';
import { FX_COMPACT_EM, lineWidth, monthCellInner, oneLineScale, oneLineWidth, ROOMY_WIDTH, scaleLine, scaleOneLine, scoreFontFor, seasonHeights, timeGroups, weekScale } from './dayflow';
import { hasLineMark, leagueFatigue, type TeamFatigue } from '../data/fatigue';
import { Fatigue } from './Fatigue';
import { FATIGUE_LEGEND_H, FatigueMark, WeekLegend } from './FatigueMark';
import { PRIVATE_SITE, triBadge } from '../gate';
import { MatchLink, TeamLogo, type GameLink } from './GameCard';
import { TeamLink } from '../slate/teamLink';
import { LiveLabel, useLive } from '../slate/live';
import { fmtDate, plural, type WidgetSize } from './widget';
import { atMark, MatchupAt } from '../slate/matchupLink';

export interface LeagueWeekViewProps {
  data: CalendarData;
  /** First day shown (see leagueWeek). */
  start: string;
  tvOnly: boolean;
  size: WidgetSize;
  /** Local calendar date to highlight as today. */
  today?: string;
  /** IANA zone for the time labels; default: the browser's local zone. */
  timeZone?: string;
  /** Raised when a day header is clicked (the host opens that day in the list). */
  onSelectDate: (date: string) => void;
  /** The "↗" on each game line: raised with its id; the host opens the game's page. */
  gameLink?: GameLink;
}

/** A team's tricode (fatigue marks on it; winner bold, loser muted once final). */
function MonthTri({ team, fatigue, score, component }: { team: ScheduleGame['homeTeam']; fatigue?: TeamFatigue; score?: { n: number; win: boolean }; component: boolean }) {
  const label = teamLabel(team);
  return (
    <TeamLink teamId={team.teamId} className={`ck-mtri${score ? (score.win ? ' ck-win' : ' ck-loss') : ''}`} data-tricode={label} {...triBadge(team.teamId)}>
      <FatigueMark f={fatigue} className="ck-mtri-text" component={component} underline={false}>
        {label}
      </FatigueMark>
    </TeamLink>
  );
}

/** A score in its own slot (empty before the game, so the "@" stays put); `live`: a score so far (no winner yet). */
const MonthScore = ({ score, live }: { score?: { n: number; win: boolean }; live?: number }) => <span className={`ck-mscore${score?.win ? ' ck-score-win' : ''}${live !== undefined ? ' ck-score-live' : ''}`}>{score?.n ?? live}</span>;

/** One game. Each team's marks (compact Fatigue component: B2B and "3in4" only, CK-117) when either has any; the rest is in the tricodes' tooltips. */
export function MonthGameLine({ data, game: snapshotGame, gameLink }: { data: CalendarData; game: ScheduleGame; gameLink?: GameLink }) {
  // live scores (CK-21): final once ESPN has it finished; the score so far and LIVE while it is being played
  const { game, live } = useLive(snapshotGame);
  const tv = nationalTv(game);
  const fat = leagueFatigue(data).get(game.gameId); // once per data set
  // final: the scores fill their slots and the TV pill is dropped (its column stays: OT goes there)
  const fin = game.status === 'final' ? finalScore(game, game.awayTeam.teamId) : undefined;
  // overtime: in the final line's empty TV slot, so the line keeps its width
  const ot = fin && overtime(game);
  const away = fat?.get(game.awayTeam.teamId);
  const home = fat?.get(game.homeTeam.teamId);
  const fx = hasLineMark(away) || hasLineMark(home);
  return (
    <li
      // national TV and Cup games are marked on the whole line (a bar at its left edge, a brighter line: week-view.css)
      className={`ck-month-game${fin ? ' ck-month-final' : ''}${live ? ' ck-month-live' : ''}${fx ? ' ck-month-fx' : ''}${tv.length ? ' ck-month-tv' : ''}${isCupGame(game) ? ' ck-month-cup' : ''}`}
      data-game-id={game.gameId}
      // No room for the series chip on a line; the series is the line's tooltip (its marks and TV
      // pill keep their own)
      data-tip={seriesLine(data, game)}
      aria-label={`${teamLabel(game.awayTeam)} at ${teamLabel(game.homeTeam)}${fin ? `, final ${fin.score}–${fin.oppScore}${ot ? ` (${ot})` : ''}` : live ? `, live ${live.away}–${live.home}` : tv.length ? `, national TV: ${tv.join(', ')}` : ''}`}
    >
      {/* logos, tricodes, scores and "@": the link to the game page (a subgrid on the line's columns) */}
      <MatchLink game={game} gameLink={gameLink} className="ck-mline">
        <TeamLogo team={game.awayTeam} beside />
        <MonthTri team={game.awayTeam} fatigue={away} component score={fin && { n: fin.score, win: fin.win }} />
        <MonthScore score={fin && { n: fin.score, win: fin.win }} live={live?.away} />
        <MatchupAt gameId={game.gameId} className="ck-at" neutral={game.isNeutral}>{atMark(game)}</MatchupAt>
        <MonthScore score={fin && { n: fin.oppScore, win: !fin.win }} live={live?.home} />
        <MonthTri team={game.homeTeam} fatigue={home} component score={fin && { n: fin.oppScore, win: !fin.win }} />
        <TeamLogo team={game.homeTeam} beside />
      </MatchLink>
      <span className="ck-tv-slot">
        {/* a game being played: the red LIVE label in the TV pill's place (the line keeps its width) */}
        {live && <LiveLabel live={live} detail={false} />}
        {ot && (
          <span className="ck-ot" title="Overtime">
            {ot}
          </span>
        )}
        {!fin && !live && tv.length > 0 && (
          <span className="ck-tv-pill" data-tip={tv.join(', ')} aria-label={`National TV: ${tv.join(', ')}`} tabIndex={0}>
            TV
          </span>
        )}
      </span>
      {fx && (
        <span className="ck-mfx">
          <Fatigue f={away} team={teamLabel(game.awayTeam)} size="compact" />
          <Fatigue f={home} team={teamLabel(game.homeTeam)} size="compact" badge="right" />
        </span>
      )}
    </li>
  );
}

/** The legend line's height (px) at line scale `s`: FATIGUE_LEGEND_H at 11 px, growing with the lines (never smaller). */
const legendHeight = (s: number) => FATIGUE_LEGEND_H * Math.max(1, s);
/** A day whose lines keep the score slots: a game is final, or the day has come (live scores can arrive). */
const scoreDay = (games: ScheduleGame[], date: string, today?: string) => games.some((g) => g.status === 'final') || (today !== undefined && date <= today);

/**
 * League → Calendar: 7 equal day columns, one week, every game of each day at full line size
 * (logos + tricodes, "AWAY @ HOME"; TV pill; fatigue marks on the tricodes), grouped by local tip-off time, one column
 * of games per day. The row fills the height it's given. A day header opens that day in the list.
 */
export function LeagueWeekView({ data, start, tvOnly, size, today, timeZone, onSelectDate, gameLink }: LeagueWeekViewProps) {
  // Lines scaled to the day cell (see weekScale). The cell's width is pure maths; its height is the widget
  // height below the grid's top (measured; it doesn't depend on the scale, so no feedback loop).
  const fxGame = useMemo(() => {
    const fat = leagueFatigue(data);
    return (g: ScheduleGame) => [...(fat.get(g.gameId)?.values() ?? [])].some(hasLineMark);
  }, [data]);
  const { two: busiest, one: busiestOne } = useMemo(() => seasonHeights(data.byDate, timeZone, fxGame), [data, timeZone, fxGame]);
  const grid = useRef<HTMLDivElement>(null);
  // Undefined until measured, and the days' games render only then. Before, the first render laid out every
  // line at scale 1, the measure (a forced layout) changed the scale and everything rendered and laid out again — on
  // the load path; the second pass grew with the Fatigue rows of 71de8aa. Both passes run before the first
  // paint, so nothing visible changes.
  const [gridTop, setGridTop] = useState<number | undefined>(undefined);
  useLayoutEffect(() => {
    const el = grid.current;
    const root = el?.closest('.ck-root') ?? el?.parentElement;
    setGridTop(el && root ? el.getBoundingClientRect().top - root.getBoundingClientRect().top : 0);
  }, [size.width, size.height]);
  const measured = gridTop !== undefined;
  const pad = size.width < ROOMY_WIDTH ? 2 : 4;
  const cellW = monthCellInner(size.width);
  const cellH = size.height - (gridTop ?? 0) - 2 * pad - 2;
  // one line per game where its tricodes stay readable (ONE_LINE_MIN_FONT), else the two-row line; the legend grows
  // with the lines, so its height is taken out at the scale it will have
  const one = oneLineScale(cellW, cellH - FATIGUE_LEGEND_H, busiestOne);
  const oneScale = one === undefined ? undefined : oneLineScale(cellW, cellH - legendHeight(one), busiestOne);
  const scale = oneScale ?? weekScale(cellW, cellH - FATIGUE_LEGEND_H, busiest);
  const L = oneScale !== undefined ? scaleOneLine(scale) : scaleLine(scale);
  const vars = {
    '--ck-logo': `${L.logo}px`,
    '--ck-gap': `${L.gap}px`,
    '--ck-sgap': `${L.sgap}px`,
    '--ck-score': `${L.score}px`,
    '--ck-tri': `${L.tri}px`,
    '--ck-sep': `${L.sep}px`,
    '--ck-at-font': `${L.atFont}px`,
    '--ck-pill-gap': `${L.pillGap}px`,
    '--ck-pill': `${L.pill}px`,
    '--ck-font': `${L.font}px`,
    '--ck-label-font': `${L.labelFont}px`,
    '--ck-label-gap': `${L.labelGap}px`,
    '--ck-row-gap': `${L.rowGap}px`,
    '--ck-group-gap': `${L.groupGap}px`,
    '--ck-label-line': String(L.labelLine),
    '--ck-dot': `${L.dot}px`,
    // not L.scoreFont: see scoreFontFor; one line: the tricodes' size (its slot allows a hair more)
    '--ck-score-font': `${oneScale !== undefined ? Math.min(L.font, scoreFontFor(L.score)) : scoreFontFor(L.score)}px`,
    '--ck-line': `${oneScale !== undefined ? oneLineWidth(L) : lineWidth(L)}px`,
    '--ck-fx-side': `${L.fxSide ?? 0}px`,
    '--ck-fx-w': `${FX_COMPACT_EM * L.fxFont}px`,
    '--ck-fx-row': `${L.fxRow}px`,
    '--ck-fx-gap': `${L.fxGap}px`,
    '--ck-fx-font': `${L.fxFont}px`,
  } as CSSProperties;
  const dates = leagueWeek(start);

  return (
    <section className={`ck-week-view${size.width < ROOMY_WIDTH ? ' ck-month-tight' : ''}`} aria-label="League week" data-scale={scale} data-line={oneScale !== undefined ? 'one' : 'two'} style={vars}>
      <div ref={grid} className="ck-grid ck-week-grid" role="grid">
        {dates.map((date) => {
          const all = data.byDate.get(date) ?? [];
          const games = tvOnly ? all.filter(hasNationalTv) : all;
          const first = date.endsWith('-01') || date === start;
          return (
            <div
              key={date}
              role="gridcell"
              className={`ck-cell ck-month-cell${games.length ? ' ck-cell-game' : ''}${today === date ? ' ck-cell-today' : ''}${bigDayOf(data, date) ? ' ck-cell-bigday' : ''}`}
              data-date={date}
              data-count={games.length}
            >
              {/* the big-day label beside the day's button, not in it: a link can't sit in a button, and a day without games disables it */}
              <div className="ck-wday-row">
              <button
                type="button"
                className="ck-wday"
                data-testid="day-header"
                disabled={!games.length}
                onClick={() => onSelectDate(date)}
                aria-label={`${fmtDate(date, { weekday: 'long', month: 'long', day: 'numeric' })}: ${plural(games.length)}`}
              >
                <span className="ck-wday-name">{fmtDate(date, { weekday: 'short' })}</span>
                <span className="ck-wday-num">{first ? fmtDate(date, { month: 'short', day: 'numeric' }) : Number(date.slice(8))}</span>
                {games.length > 0 && <span className="ck-wday-count">{plural(games.length)}</span>}
              </button>
              <BigDayLabel data={data} date={date} className=" ck-bigday-wday" count={today ? countdown(today, date) : undefined} />
              </div>
              {games.length > 0 && PRIVATE_SITE && <CopyButton hover label="Copy day as image" of=".ck-month-cell" testId="copy-day" />}
              {games.length > 0 && measured && (
                // no score slots on a day without a score yet (no final game, and the day still to come)
                <div className={`ck-month-day${scoreDay(games, date, today) ? '' : ' ck-noscore'}`} style={{ gridTemplateColumns: 'var(--ck-line)' }}>
                  <div className="ck-mcol">
                    {timeGroups(games, timeZone).map((grp) => (
                      <div key={grp.label} className="ck-tgroup">
                        <div className="ck-tlabel"><span title={grp.full}>{grp.label}</span></div>
                        <ul className="ck-tgames">
                          {grp.games.map((g) => (
                            <MonthGameLine key={g.gameId} data={data} game={g} gameLink={gameLink} />
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
      <WeekLegend />
    </section>
  );
}
