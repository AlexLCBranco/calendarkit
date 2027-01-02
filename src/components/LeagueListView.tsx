// League → List: one game day at a time, with a week strip; the day changes only by navigation.

import { BigDayLabel, BigDayMark } from '../slate/bigDay';
import { leagueRematches, leagueSeries } from '../data/series';
import { memo, useCallback, useLayoutEffect, useMemo, useRef, type CSSProperties } from 'react';
import type { ScheduleGame } from '../shared/nba-schedule/parse';
import { leagueFatigue } from '../data/fatigue';
import { tripOf } from '../data/runs';
import { addDays, finalScore, hasNationalTv, leagueRecords, leagueSeasonLines, nbaToday, overtime, weekOf, type CalendarData, type SeasonLine, type TeamRecord } from '../data/model';
import { CopyButton } from './CopyButton';
import { PRIVATE_SITE } from '../gate';
import { GameCard, type GameLink } from './GameCard';
import { PeriodNav } from './PeriodNav';
import { WeekStrip } from './WeekStrip';
import { FatigueLegend } from './FatigueMark';
import { conferencePositions } from '../data/standings';
import { fmtDate, isCompact, LEAGUE_LIST_COLUMN, LEAGUE_ROW_HEIGHT, leagueSideBySide, leagueZoom, plural, type WidgetSize } from './widget';

export interface LeagueListViewProps {
  data: CalendarData;
  /** The day shown (the nearest game day on or after it). */
  date: string;
  /** Raised when the week strip picks another day; the host sets `date`. */
  onSelectDate: (date: string) => void;
  tvOnly: boolean;
  size: WidgetSize;
  now: number;
  /** Today's local date for the week strip (CalendarView passes the clock's, so it follows midnight); default: from `now`. */
  today?: string;
  timeZone?: string;
  onOpenGame?: (gameId: string) => void;
  /** The "↗" on each game: raised with its id; the host opens the game's page. */
  gameLink?: GameLink;
  /** Own day title and arrows (default); off when the host shows the navigation (CalendarView's top bar). */
  nav?: boolean;
  /** The fatigue legend under the list (default); off when the host shows it elsewhere (CalendarView: the header's Key). */
  legend?: boolean;
}

/** League List rows get both teams' Fatigue components where the whole LIST_MAX_WIDTH column fits (desktop). */
export const FATIGUE_SLOTS_MIN_WIDTH = 900;

export type ListDay = { date: string; games: ScheduleGame[] };

/** The list's game days (only TV games when filtered; days left without games are dropped). */
export function listDays(data: CalendarData, tvOnly: boolean): ListDay[] {
  // Every calendar day from the season's first game day to its last, game-less days included (they
  // show "No games"), so the arrows, keys, strip and picker never skip a day; nothing before opening night or after the
  // last game
  const out: ListDay[] = [];
  const first = data.dates[0];
  const last = data.dates.at(-1);
  if (!first || !last) return out;
  for (let d = first; d <= last; d = addDays(d, 1)) {
    const all = data.byDate.get(d) ?? [];
    out.push({ date: d, games: tvOnly ? all.filter(hasNationalTv) : all });
  }
  return out;
}

/** The list's day for a date: that day, else the next one with games, else the last. */
export const nearestDay = (days: ListDay[], date: string) => (days.find((d) => d.date >= date) ?? days.at(-1))?.date ?? date;

/** The date box's day (CK-65): short, without the year — "Sun, Dec 13" */
export const dayTitle = (date: string) => fmtDate(date, { weekday: 'short', month: 'short', day: 'numeric' });
export const listTitle = (date: string, compact: boolean) => fmtDate(date, { weekday: compact ? 'short' : 'long', month: compact ? 'short' : 'long', day: 'numeric', year: 'numeric' });

/**
 * The desktop League List's look: zoom (LEAGUE_FONT_* ÷ 14), row height and column width, as inline style on
 * the list and on its copies, so an image has the rows as they are on screen. Tablets and phones: none (centered list,
 * rows as before).
 */
export function leagueListStyle(width: number): CSSProperties | undefined {
  if (!leagueSideBySide(width)) return undefined;
  return { zoom: leagueZoom(width), '--ck-row-h': `${LEAGUE_ROW_HEIGHT}px`, width: LEAGUE_LIST_COLUMN, maxWidth: LEAGUE_LIST_COLUMN } as CSSProperties;
}

/**
 * The league schedule one game day at a time: the day's heading ("Sun, Nov 15 · 9 games") and its games. Only the
 * top bar's ← / →, the arrow keys, the date picker, Today and the week strip change the day; scrolling only
 * scrolls within the day, on busy nights.
 */
export function LeagueListView({ data, date, onSelectDate, tvOnly, size, now, today: todayProp, timeZone, onOpenGame, gameLink, nav = true, legend = true }: LeagueListViewProps) {
  const compact = isCompact(size);
  const days = useMemo(() => listDays(data, tvOnly), [data, tvOnly]);
  const counts = useMemo(() => new Map(days.map((d) => [d.date, d.games.length])), [days]);
  const today = todayProp ?? nbaToday(now, timeZone);
  const shown = nearestDay(days, date);
  const day = days.find((d) => d.date === shown);
  const ti = day ? days.indexOf(day) : -1;

  // a new day starts at its top
  const scroller = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (scroller.current) scroller.current.scrollTop = 0;
  }, [shown]);

  const go = (i: number) => days[i] && onSelectDate(days[i].date);
  const pickRef = useRef(onSelectDate);
  pickRef.current = onSelectDate;
  const pick = useCallback((d: string) => pickRef.current(d), []);
  const strip = useMemo(() => {
    const week = weekOf(shown);
    const before = days.filter((d) => d.date < week[0]!).at(-1)?.date;
    const prevWeekDay = before && days.find((d) => d.date >= weekOf(before)[0]!)?.date;
    const nextWeekDay = days.find((d) => d.date > week[6]!)?.date;
    return {
      // Every day of the season can be picked, a game-less one too ("–" under it); days outside it can't
      days: week.map((d) => ({ date: d, sub: counts.has(d) ? String(counts.get(d) || '–') : '', disabled: !counts.has(d) })),
      // previous / next week: its first day in the season (the strip stays Sun–Sat; it never recenters)
      onPrev: () => prevWeekDay && pickRef.current(prevWeekDay),
      onNext: () => nextWeekDay && pickRef.current(nextWeekDay),
      prevDisabled: !prevWeekDay,
      nextDisabled: !nextWeekDay,
    };
  }, [shown, days, counts]);

  const style = leagueListStyle(size.width);
  return (
    <section className={`ck-league-list${style ? ' ck-league-side' : ''}`} aria-label="League schedule" style={style ? { ...style, maxHeight: size.height / (style.zoom as number) } : { maxHeight: size.height }}>
      {nav && (
        <PeriodNav
          title={dayTitle(shown)}
          unit="day"
          testId="day-title"
          onPrev={() => go(ti - 1)}
          onNext={() => go(ti + 1)}
          prevDisabled={ti <= 0}
          nextDisabled={ti < 0 || ti >= days.length - 1}
        />
      )}
      <WeekStrip {...strip} selected={shown} today={today} onPick={pick} />
      <div className="ck-llist" ref={scroller} data-testid="league-list" data-select-scroller>
        {(!day || !day.games.length) && <NoGames data={data} date={shown} today={today} tvOnly={tvOnly} />}
        {day && day.games.length > 0 && <ListDaySection key={day.date} day={day} data={data} compact={compact} fatigueSlots={size.width >= FATIGUE_SLOTS_MIN_WIDTH} now={now} timeZone={timeZone} onOpenGame={onOpenGame} gameLink={gameLink} series />}
      </div>
      {legend && <FatigueLegend component={size.width >= FATIGUE_SLOTS_MIN_WIDTH} />}
    </section>
  );
}

/** A day of the season without games (or without TV games under the filter), with its big-day label (CK-118: "Christmas Eve"). */
export function NoGames({ data, date, today, tvOnly }: { data: CalendarData; date: string; today: string; tvOnly: boolean }) {
  const what = tvOnly ? 'No national TV games' : 'No games';
  return (
    <p className="ck-empty ck-no-games" data-testid="no-games" data-day={date}>
      {date === today ? `${what} today` : `${what} on ${fmtDate(date, { weekday: 'long', month: 'long', day: 'numeric' })}`}
      <BigDayLabel data={data} date={date} className=" ck-bigday-head" />
    </p>
  );
}

const NO_RECORDS: ReadonlyMap<number, TeamRecord> = new Map();
const NO_LINES: ReadonlyMap<number, SeasonLine> = new Map();
const dayHeading = (date: string, n: number) => `${fmtDate(date, { weekday: 'short', month: 'short', day: 'numeric' })} · ${plural(n)}`;

/** One game day of the league list: heading + its game cards, each with a copy button; the day has one too. */
// memo: a re-render of the list (the strip, the clock) skips the day while its props are the same.
// Cup schedule: its own heading ("Group play · Tue, Nov 10") and a tag per game (cupTag: "West A").
export const ListDaySection = memo(function ListDaySection({ day, data, compact, fatigueSlots = false, now, timeZone, onOpenGame, gameLink, heading, cupTag, series = false }: { series?: boolean; day: ListDay; data: CalendarData; compact: boolean; fatigueSlots?: boolean; now: number; timeZone?: string; onOpenGame?: (gameId: string) => void; gameLink?: GameLink; heading?: string; cupTag?: (g: ScheduleGame) => string | undefined }) {
  const records = compact ? undefined : leagueRecords(data); // once per data set
  const lines = compact ? undefined : leagueSeasonLines(data); // once per data set: the streaks
  const positions = compact ? undefined : conferencePositions(data); // once per data set
  const fatigue = leagueFatigue(data); // once per data set
  const head = heading ?? dayHeading(day.date, day.games.length);
  // A day with any final score keeps the score slots on its other rows too, so every row's names, "@" and records
  // stand in the same columns (a day with none stays tight around the "@")
  const scoreSlots = !compact && day.games.some((g) => !!finalScore(g, g.awayTeam.teamId));
  // a day with an overtime game keeps an "OT" slot after the home score on every row, for the same reason
  const otSlot = !compact && day.games.some((g) => !!finalScore(g, g.awayTeam.teamId) && !!overtime(g));
  return (
    <section className="ck-lday" data-day={day.date} aria-label={head}>
      <h3 className="ck-lday-head">
        {head}
        <BigDayLabel data={data} date={day.date} className=" ck-bigday-head" />
      </h3>
      {PRIVATE_SITE /* @site copy-pictures */ && <CopyButton hover label="Copy day as image" of=".ck-lday" testId="copy-day" />}
      <div className="ck-daylist">
        {day.games.map((g) => (
          <GameCard key={g.gameId} watch game={g} fatigue={fatigue.get(g.gameId)} fatigueSlots={fatigueSlots} tripOf={fatigueSlots ? (teamId) => tripOf(data, teamId, g.gameId) : undefined} scoreSlots={scoreSlots} rail={!compact} otSlot={otSlot} now={now} timeZone={timeZone} size={compact ? 'compact' : 'regular'} onOpenGame={onOpenGame} logos scores={!compact} oneLine={!compact} records={records && (records.get(g.gameId) ?? NO_RECORDS)} positions={positions} lines={lines && (lines.get(g.gameId) ?? NO_LINES)} gameLink={gameLink} linkIcon bigDay={<BigDayMark data={data} date={g.dateEt} />} cupTag={cupTag?.(g)} series={series ? leagueSeries(data).get(g.gameId) : undefined} rematch={series ? leagueRematches(data).get(g.gameId) : undefined} copyable />
        ))}
      </div>
    </section>
  );
});
