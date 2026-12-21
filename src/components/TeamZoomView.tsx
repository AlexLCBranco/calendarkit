// A zoomed stretch of a team's calendar (CK-79): the days the person cut with the marquee (2 to 14), in order, as big
// cells in one or two rows that fill the page. A game cell is the month cell (time or score, matchup, chips, TV, Cup,
// road trip / homestand, today's outline) with both team lines always on, and under it what the month only has in
// hovers: the opponent's record and streak, the season-series game, the miles from the team's previous game. A day
// without a game says which day off it is. The text is the largest size every cell on show fits.

import { useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { hasNationalTv, isOver, leagueSeasonLines, opponentSecondNight, teamGames, type CalendarData } from '../data/model';
import { opponentSituation, teamStreak, type OpponentSituation } from '../data/opponent';
import { teamThreeInFour, type ThreeInFour } from '../data/scheduleTags';
import type { ScheduleGame } from '../shared/nba-schedule/parse';
import { runLabel, runTip, runTipDays, runTipGames, teamRuns } from '../data/runs';
import { leagueSeries, seriesStatus, type SeriesGame } from '../data/series';
import { TEAM_BY_ID } from '../data/teams';
import { milesSincePrev, restPlace, restTravel, zoomDayHead, zoomDays, zoomGames, zoomRows, zoomTitle, type ZoomSpan } from '../data/zoom';
import { BigDayLabel } from '../slate/bigDay';
import { SeriesChip } from '../slate/series';
import { StreakChip } from '../slate/streakPopup';
import { CopyButton } from './CopyButton';
import { PRIVATE_SITE } from '../gate';
import { distanceText, useDistanceUnit } from './distance';
import { GameCard, RunLabel, type B2BNight, type GameLink } from './GameCard';
import { fmtDate, useTeamB2B, type WidgetSize } from './widget';

/** The cells' text: the largest scale (CSS zoom, 0.05 steps) at which every cell on show fits, between these. */
export const ZOOM_SCALE_MAX = 4;
export const ZOOM_SCALE_MIN = 0.8;

export interface TeamZoomViewProps {
  data: CalendarData;
  teamId: number;
  span: ZoomSpan;
  size: WidgetSize;
  now: number;
  today?: string;
  timeZone?: string;
  gameLink?: GameLink;
  tvOnly?: boolean;
  /** "Back to month" (none: the line above the grid is left out, as in a copy). */
  onBack?: () => void;
  backLabel?: string;
}

const tri = (id: number) => TEAM_BY_ID.get(id)?.tricode ?? '?';

/** The big-day label, in its corner (CK-84), is whole, inside its cell and over no other element of the cell's content. */
function cornerClear(inner: HTMLElement, label: HTMLElement): boolean {
  if (label.scrollWidth > label.clientWidth + 0.5) return false;
  const a = label.getBoundingClientRect();
  const cell = inner.parentElement!.getBoundingClientRect();
  if (a.left < cell.left - 0.5 || a.right > cell.right + 0.5 || a.top < cell.top - 0.5 || a.bottom > cell.bottom + 0.5) return false;
  for (const el of inner.querySelectorAll<HTMLElement>('*')) {
    if (el === label || el.contains(label) || label.contains(el)) continue;
    const b = el.getBoundingClientRect();
    if (b.width < 1 || b.height < 1) continue;
    if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 0.5 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 0.5) return false;
  }
  return true;
}

/**
 * Sets the grid's --ck-zoom-scale to the largest step (0.05) between ZOOM_SCALE_MIN and ZOOM_SCALE_MAX at which every
 * .ck-zoom-in fits its cell (and its big-day label has a clear place), and returns it. `spread` (the 1- and 2-week
 * calendar, CK-93): the content is measured stacked at the top, then spread over the cell's height (data-spread on
 * the grid) and the labels placed again.
 */
export function fitZoomScale(el: HTMLElement, spread = false): number {
  if (spread) el.dataset.spread = 'off';
  const inners = [...el.querySelectorAll<HTMLElement>('.ck-zoom-in')];
  const boxFits = (n: HTMLElement) => {
    const cell = n.parentElement!.getBoundingClientRect();
    const r = n.getBoundingClientRect();
    const wide = [...n.querySelectorAll<HTMLElement>('.ck-card, .ck-zoom-more')].every((c) => c.scrollWidth <= c.clientWidth + 0.5);
    return wide && n.scrollWidth <= n.clientWidth + 0.5 && r.bottom <= cell.bottom - 2 && r.right <= cell.right + 0.5;
  };
  // CK-84: a big-day label in the cell's corner where that is clear of every other line, else in the day line. A cell
  // sets its label's place before it is measured, so the search may stop at the first cell that doesn't fit; the last
  // call (`all`) places every cell's label at the chosen size, even when nothing fits.
  const fit = (n: HTMLElement) => {
    const label = n.querySelector<HTMLElement>('.ck-bigday-cell');
    if (!label) return boxFits(n);
    n.dataset.bigday = 'corner';
    if (boxFits(n) && cornerClear(n, label)) return true;
    n.dataset.bigday = 'line';
    return boxFits(n);
  };
  const fits = (all = false) => (all ? inners.map(fit).every(Boolean) : inners.every(fit));
  // the largest step that fits (the fit only gets worse as the text grows): a binary search over the 0.05 steps
  const steps = Math.round((ZOOM_SCALE_MAX - ZOOM_SCALE_MIN) / 0.05);
  const at = (i: number) => Math.round((ZOOM_SCALE_MIN + i * 0.05) * 100) / 100;
  let lo = 0;
  let hi = steps;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    el.style.setProperty('--ck-zoom-scale', String(at(mid)));
    if (fits()) lo = mid;
    else hi = mid - 1;
  }
  el.style.setProperty('--ck-zoom-scale', String(at(lo)));
  if (spread) el.dataset.spread = 'on';
  fits(true); // the labels' places at the chosen size
  return at(lo);
}

export function TeamZoomView({ data, teamId, span, size, now, today, timeZone, gameLink, tvOnly = false, onBack, backLabel = 'Back to month' }: TeamZoomViewProps) {
  const days = useMemo(() => zoomDays(span), [span]);
  const all = useMemo(() => new Map(teamGames(data, teamId).map((g) => [g.dateEt, g])), [data, teamId]);
  const shown = (date: string) => {
    const g = all.get(date);
    return g && (!tvOnly || hasNationalTv(g)) ? g : undefined;
  };
  const games = zoomGames(data, teamId, span, (g) => !tvOnly || hasNationalTv(g)).length;
  const rows = zoomRows(days.length);
  const cols = rows[0]!;
  const b2b = useTeamB2B(data, teamId);
  const tif = teamThreeInFour(data, teamId);
  const runs = teamRuns(data, teamId).byGame;

  const grid = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState({ key: '', s: 1 });
  const key = `${size.width}x${size.height}|${span.from}|${span.to}|${teamId}|${tvOnly}`;
  // eslint-disable-next-line react-hooks/exhaustive-deps -- after every render on purpose: the key guard ends it once measured
  useLayoutEffect(() => {
    const el = grid.current;
    if (!el || scale.key === key) return;
    setScale({ key, s: fitZoomScale(el) });
  });

  return (
    <section className="ck-team-month ck-zoom" aria-label={`${TEAM_BY_ID.get(teamId)?.name ?? 'Team'} schedule, ${days.length} days`} data-testid="zoom-view" data-from={span.from} data-to={span.to}>
      <div className="ck-zoom-head" data-testid="zoom-head">
        <span className="ck-zoom-title" data-testid="zoom-title">
          {zoomTitle(teamId, span, games)}
        </span>
        {onBack && (
          <button type="button" className="ck-zoom-back" data-testid="zoom-back" data-capture-exclude="true" onClick={onBack}>
            ← {backLabel}
          </button>
        )}
      </div>
      <div
        ref={grid}
        className="ck-grid ck-team-grid ck-zoom-grid"
        role="grid"
        data-rows={rows.join('+')}
        data-scale={scale.s}
        style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`, gridTemplateRows: `repeat(${rows.length}, minmax(0, 1fr))`, '--ck-zoom-scale': scale.s, '--ck-team-scale': 1 } as CSSProperties}
      >
        {days.map((date, i) => {
          const g = shown(date);
          const hidden = !g && all.has(date);
          const nights = g && b2b.byGame.get(g.gameId);
          const run = g && runs.get(g.gameId);
          const cls = `ck-cell ck-day-cell ck-zoom-cell${g ? ' ck-cell-game' : ' ck-zoom-restday'}${g && isOver(g, now) ? ' ck-cell-past' : ''}${today === date ? ' ck-cell-today' : ''}${g && hasNationalTv(g) ? ' ck-cell-tv' : ''}`;
          const row = i < cols ? 1 : 2;
          const col = i < cols ? i + 1 : i - cols + 1;
          return (
            <div key={date} className={cls} role="gridcell" data-date={date} data-b2b={nights?.map((n) => n.night).join(' ')} data-testid="zoom-cell" style={{ gridRow: row, gridColumn: col }}>
              <div className="ck-zoom-in">
                <span className="ck-zoom-dayline">
                  <span className="ck-daynum ck-zoom-day" data-testid="zoom-day">
                    {zoomDayHead(date)}
                  </span>
                  {run && <RunLabel kind={run.run.kind} text={runLabel(run.run, run.index)} tip={runTip(run.run, run.index)} days={runTipDays(run.run, run.index)} games={runTipGames(run.run)} />}
                  <BigDayLabel data={data} date={date} className=" ck-bigday-cell" />
                </span>
                <ZoomBody data={data} teamId={teamId} date={date} game={g} hidden={hidden} nights={nights} tif={g && tif.get(g.gameId)} now={now} timeZone={timeZone} gameLink={gameLink} />
              </div>
              {g && PRIVATE_SITE && <CopyButton hover label="Copy day as image" of=".ck-day-cell" testId="copy-day" />}
            </div>
          );
        })}
      </div>
    </section>
  );
}

export interface ZoomBodyProps {
  data: CalendarData;
  teamId: number;
  date: string;
  /** The day's game as shown (none: a day off, or a game the TV filter hides). */
  game?: ScheduleGame;
  /** The day has a game the TV filter hides. */
  hidden: boolean;
  nights?: B2BNight[];
  tif?: ThreeInFour;
  now: number;
  timeZone?: string;
  gameLink?: GameLink;
  /** A day off also says where the team goes next and how far, when it moves (the 1- and 2-week calendar, CK-93). */
  travel?: boolean;
  /** Instead of the day's game: the fullest cell the season can have, for sizing the week ranges' text (weekProbe). */
  probe?: ZoomProbe;
}

/** The fullest zoomed-day cell: the month's probe card, the widest opponent line, series status and miles line. */
export interface ZoomProbe {
  card: Parameters<typeof GameCard>[0];
  opp: OpponentSituation;
  series: SeriesGame;
  trip: { miles: number; from: ScheduleGame };
}

/**
 * A zoomed day's content, under its day line (the zoom view's cells and the 1- and 2-week team calendar's): a game is
 * the month cell with both team lines, then the opponent's record and streak, the season-series game and the miles
 * from the team's previous game; a day off says which one it is in the break and (`travel`), when the team moves
 * before its next game, where to and how far.
 */
export function ZoomBody({ data, teamId, date, game: g, hidden, nights, tif, now, timeZone, gameLink, travel = false, probe }: ZoomBodyProps) {
  if (probe) g = probe.card.game;
  const unit = useDistanceUnit();
  const s = probe ? probe.series : g && leagueSeries(data).get(g.gameId);
  const opp = probe ? probe.opp : g && opponentSituation(data, g, teamId);
  const trip = probe ? probe.trip : g && milesSincePrev(data, teamId, g);
  const rest = !g && !hidden ? restPlace(data, teamId, date) : undefined;
  const move = travel && rest ? restTravel(data, teamId, date) : undefined;
  return (
    <>
        {probe && <GameCard {...probe.card} series={undefined} />}
        {g && !probe && (
          <GameCard
            watch
            game={g}
            teamId={teamId}
            b2b={nights}
            tif={tif}
            opponentB2B={opponentSecondNight(data, g, teamId)}
            opp={opp}
            oppShort={false}
            month={{ fatigue: true, streak: teamStreak(data, g, teamId) }}
            lines={leagueSeasonLines(data).get(g.gameId)}
            now={now}
            timeZone={timeZone}
            gameLink={gameLink}
            teamFirst
            awayHome
            logos
            scores
            tvPill
            size="compact"
          />
        )}
        {g && (
          <div className="ck-zoom-more">
            {opp && (
              <span className="ck-zoom-line" data-testid="zoom-opp" data-record={opp.record ? `${opp.record.wins}-${opp.record.losses}` : undefined}>
                <span className="ck-zoom-key">{opp.tricode}</span>
                {opp.record ? ` ${opp.record.wins}-${opp.record.losses}` : ' no record yet'}
                {opp.streak && ' '}
                {opp.streak && <StreakChip base="ck-streak ck-cstreak" teamId={opp.teamId} gameId={g.gameId} streak={opp.streak} testId="zoom-opp-streak" />}
                <span className="ck-zoom-muted">{opp.now ? ' now' : isOver(g, now) ? ' after' : ' going in'}</span>
              </span>
            )}
            {s && (
              <span className="ck-zoom-line" data-testid="zoom-series" data-series={`${s.n}/${s.series.games.length}`}>
                <SeriesChip s={s} gameId={g.gameId} />
                {/* the probe: the widest status */}
            <span className="ck-zoom-muted"> {probe ? 'No games played yet' : seriesStatus(s.series, tri)}</span>
              </span>
            )}
            {trip && (
              <span className="ck-zoom-line" data-testid="zoom-miles" data-miles={trip.miles} title={`From the previous game, ${fmtDate(trip.from.dateEt, { weekday: 'short', month: 'short', day: 'numeric' })} (${trip.from.arenaCity ?? ''})`}>
                {trip.miles ? distanceText(trip.miles, unit) : 'Same arena'}
                <span className="ck-zoom-muted"> since {tri(trip.from.homeTeam.teamId === teamId ? trip.from.awayTeam.teamId : trip.from.homeTeam.teamId)}</span>
              </span>
            )}
          </div>
        )}
        {!g && (
          <span className="ck-zoom-rest" data-testid="zoom-rest" data-day={rest?.day} data-of={rest?.of}>
            {hidden ? 'Not on national TV' : rest ? 'Rest' : 'No game'}
            {rest && <span className="ck-zoom-muted"> · day {rest.day} of {rest.of}</span>}
          </span>
        )}
        {move && (
          <span className="ck-zoom-rest ck-zoom-travel" data-testid="zoom-rest-travel" data-miles={move.miles} title={`Next game: ${fmtDate(move.next.dateEt, { weekday: 'short', month: 'short', day: 'numeric' })} in ${move.city}`}>
            → {move.city} · {distanceText(move.miles, unit)}
          </span>
        )}
    </>
  );
}
