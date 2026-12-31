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
import { busiestDayHeight, lineWidth, monthCellInner, ROOMY_WIDTH, scaleLine, scoreFontFor, timeGroups, weekColumns, weekScale } from './dayflow';
import { leagueFatigue, type TeamFatigue } from '../data/fatigue';
import { FatigueMark, WEEK_LEGEND_H, WeekLegend } from './FatigueMark';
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
function MonthTri({ team, fatigue, score }: { team: ScheduleGame['homeTeam']; fatigue?: TeamFatigue; score?: { n: number; win: boolean } }) {
  const label = teamLabel(team);
  return (
    <TeamLink teamId={team.teamId} className={`ck-mtri${score ? (score.win ? ' ck-win' : ' ck-loss') : ''}`} data-tricode={label} {...triBadge(team.teamId)}>
      <FatigueMark f={fatigue} className="ck-mtri-text" essentials>
        {label}
      </FatigueMark>
    </TeamLink>
  );
}

/** A score in its own slot, after the teams (empty before the game); `live`: a score so far (no winner yet). */
const MonthScore = ({ score, live }: { score?: { n: number; win: boolean }; live?: number }) => <span className={`ck-mscore${score?.win ? ' ck-score-win' : ''}${live !== undefined ? ' ck-score-live' : ''}`}>{score?.n ?? live}</span>;

/** One game: the two teams around the "@", then the score or "TV". A back-to-back and a 3-in-4 are marked on the team's letters (CK-153); the rest is in the tricodes' tooltips. */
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
  return (
    <li
      // national TV and Cup games are marked on the whole line (a bar at its left edge, a brighter line: week-view.css)
      className={`ck-month-game${fin ? ' ck-month-final' : ''}${live ? ' ck-month-live' : ''}${tv.length ? ' ck-month-tv' : ''}${isCupGame(game) ? ' ck-month-cup' : ''}`}
      data-game-id={game.gameId}
      // No room for the series chip on a line; the series is the line's tooltip (its marks and TV
      // pill keep their own)
      data-tip={seriesLine(data, game)}
      aria-label={`${teamLabel(game.awayTeam)} at ${teamLabel(game.homeTeam)}${fin ? `, final ${fin.score}–${fin.oppScore}${ot ? ` (${ot})` : ''}` : live ? `, live ${live.away}–${live.home}` : tv.length ? `, national TV: ${tv.join(', ')}` : ''}`}
    >
      {/* logos, tricodes, "@" and scores: the link to the game page (a subgrid on the line's columns) */}
      <MatchLink game={game} gameLink={gameLink} className="ck-mline">
        <TeamLogo team={game.awayTeam} beside />
        <MonthTri team={game.awayTeam} fatigue={away} score={fin && { n: fin.score, win: fin.win }} />
        <MatchupAt gameId={game.gameId} className="ck-at" neutral={game.isNeutral}>{atMark(game)}</MatchupAt>
        <MonthTri team={game.homeTeam} fatigue={home} score={fin && { n: fin.oppScore, win: !fin.win }} />
        <TeamLogo team={game.homeTeam} beside />
        <MonthScore score={fin && { n: fin.score, win: fin.win }} live={live?.away} />
        <span className="ck-mdash">{fin || live ? '–' : ''}</span>
        <MonthScore score={fin && { n: fin.oppScore, win: !fin.win }} live={live?.home} />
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
    </li>
  );
}

/** The lines' sizes at `scale`, as the variables week-view.css reads. */
export function weekLineVars(scale: number): CSSProperties {
  const L = scaleLine(scale);
  return {
    '--ck-logo': `${L.logo}px`,
    '--ck-gap': `${L.gap}px`,
    '--ck-tri': `${L.tri}px`,
    '--ck-sep': `${L.sep}px`,
    '--ck-at-font': `${L.atFont}px`,
    '--ck-sgap': `${L.sgap}px`,
    '--ck-score': `${L.score}px`,
    '--ck-dash': `${L.dash}px`,
    '--ck-score-font': `${Math.min(L.font, scoreFontFor(L.score))}px`,
    '--ck-pill-gap': `${L.pillGap}px`,
    '--ck-pill': `${L.pill}px`,
    '--ck-font': `${L.font}px`,
    '--ck-label-font': `${L.labelFont}px`,
    '--ck-label-gap': `${L.labelGap}px`,
    '--ck-label-line': String(L.labelLine),
    '--ck-row-gap': `${L.rowGap}px`,
    '--ck-group-gap': `${L.groupGap}px`,
    '--ck-line': `${lineWidth(L)}px`,
  } as CSSProperties;
}

/** A day whose lines keep the score slots: a game is final, or the day has come (live scores can arrive). */
const scoreDay = (games: ScheduleGame[], date: string, today?: string) => games.some((g) => g.status === 'final') || (today !== undefined && date <= today);

/**
 * League → Calendar: 7 equal day columns, one week, every game of each day on one line
 * ("AWAY @ HOME" between the logos, then the score or "TV"; tiredness marked on the tricodes), under its local tip-off
 * time, written once per group. The row fills the height it's given. A day header opens that day in the list.
 */
export function LeagueWeekView({ data, start, tvOnly, size, today, timeZone, onSelectDate, gameLink }: LeagueWeekViewProps) {
  // Lines scaled to the day cell (see weekScale). The cell's width is pure maths; its height is the widget
  // height below the grid's top (measured; it doesn't depend on the scale, so no feedback loop).
  const busiest = useMemo(() => busiestDayHeight(data.byDate, timeZone), [data, timeZone]);
  const grid = useRef<HTMLDivElement>(null);
  // Undefined until measured, and the days' games render only then. Before, the first render laid out every
  // line at scale 1, the measure (a forced layout) changed the scale and everything rendered and laid out again — on
  // the load path. Both passes run before the first paint, so nothing visible changes.
  const [gridTop, setGridTop] = useState<number | undefined>(undefined);
  useLayoutEffect(() => {
    const el = grid.current;
    const root = el?.closest('.ck-root') ?? el?.parentElement;
    setGridTop(el && root ? el.getBoundingClientRect().top - root.getBoundingClientRect().top : 0);
  }, [size.width, size.height]);
  const measured = gridTop !== undefined;
  const pad = size.width < ROOMY_WIDTH ? 2 : 4;
  // fewer days in a row (CK-201): the page scrolls down, so the width alone sets the lines
  const days = weekColumns(size.width);
  const cellH = days < 7 ? Infinity : size.height - (gridTop ?? 0) - 2 * pad - 2 - WEEK_LEGEND_H;
  const scale = weekScale(monthCellInner(size.width, days), cellH, busiest);
  const vars = weekLineVars(scale);
  const dates = leagueWeek(start);

  return (
    <section className={`ck-week-view${size.width < ROOMY_WIDTH ? ' ck-month-tight' : ''}`} aria-label="League week" data-scale={scale} style={vars}>
      <div ref={grid} className="ck-grid ck-week-grid" role="grid" style={days < 7 ? { gridTemplateColumns: `repeat(${days}, minmax(0, 1fr))` } : undefined}>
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
              {games.length > 0 && PRIVATE_SITE /* @site copy-pictures */ && <CopyButton hover label="Copy day as image" of=".ck-month-cell" testId="copy-day" />}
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
