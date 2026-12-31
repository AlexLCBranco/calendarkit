// Team → List: every game of one team, one row each, opened at the next game.

import { BigDayLabel, BigDayMark } from '../slate/bigDay';
import { leagueRematches, leagueSeries } from '../data/series';
import { memo, useLayoutEffect, useMemo, useRef, type RefObject } from 'react';
import { opponentB2BTip } from '../data/opponent';
import { addDays, addMonths, finalScore, hasNationalTv, isOver, monthOf, overtime, teamGames, teamRestDays, teamSeason, type CalendarData } from '../data/model';
import type { ScheduleGame } from '../shared/nba-schedule/parse';
import { leagueFatigue } from '../data/fatigue';
import { TEAM_BY_ID } from '../data/teams';
import { GameCard, type GameLink, type RunMark } from './GameCard';
import { runChip, runLabel, runOn, runTip, runTipDays, runTipGames, teamRuns, type Run } from '../data/runs';
import type { ValueStore } from './valueStore';
import { FITS_SMALL, fmtDate, fmtMonth as fmtMonthLong, isCompact, TEAM_LIST_MAX_WIDTH, useTeamB2B, type WidgetSize } from './widget';
import { PRIVATE_SITE } from '../gate';

export interface TeamListViewProps {
  data: CalendarData;
  teamId: number;
  tvOnly: boolean;
  /** One quiet line per stretch of days without a game ("Mon 21 – Tue 22 · 2 days off"), between the team's first and last game. */
  showRest?: boolean;
  /** Selection image: only these games (no rest rows); a B2B bracket only where both nights are in. */
  only?: ReadonlySet<string>;
  /** The season-series chip on each row (default); off in the Cup schedule. */
  series?: boolean;
  size: WidgetSize;
  now: number;
  timeZone?: string;
  onOpenGame?: (gameId: string) => void;
  /** The "↗" on each game: raised with its id; the host opens the game's page. */
  gameLink?: GameLink;
  /** Set to a handle that scrolls back to the next game (the host's "Today" button). */
  handle?: RefObject<TeamListHandle | null>;
  /** Told whether the next game is at the top (true after opening and after `toNext`, false once scrolled away). */
  onAtNext?: (at: boolean) => void;
  /**
   * The date of the row at the top goes here while scrolling (only on a change). Only the host reads it (the title,
   * the date block, the reload snapshot): scrolling never re-renders the rows (Rule #1).
   */
  topStore?: ValueStore<string>;
  /**
   * Only this month's rows ("YYYY-MM"); undefined = the whole season. Numbers, records, streaks and B2B nights
   * still come from the whole season; a B2B whose other night is in another month keeps its marks but no bracket.
   */
  month?: string;
  /**
   * The last month shown (default `month`): "Load earlier games" / "Load more games" add a month
   * before `month` / after it, one at a time, a thin line with the month's name between months (CK-173).
   */
  monthTo?: string;
  /** The buttons asked for a range of months (`from`–`to`); none: no buttons. */
  onLoadMonths?: (from: string, to: string) => void;
  /** Open at this row (a team link) instead of the next game. */
  openAt?: TeamListOpen;
  /** The picker or "Today" asked for a row in another month: the host shows that month (then the row is put at the top). */
  onMonthChange?: (month: string) => void;
  /** Mark the next game not over (accent border; default). The Cup Team list's "Played" section has none to mark. */
  markNext?: boolean;
  /** Cup schedule: the Cup tag's text per game ("Group play · West A"). */
  cupTag?: (g: ScheduleGame) => string | undefined;
  /** Road trips and homestands as a band down the rows, a label on each of their games (Team views). */
  runs?: boolean;
}

/** A row asked for by a team link (put at the top once, on the render that brings it). */
export interface TeamListOpen {
  date: string;
  /** set by the list once it has scrolled there (a remount or a later change of rows doesn't go back to it) */
  done?: boolean;
}

export interface TeamListHandle {
  toNext: () => void;
  /**
   * Scrolls the row of this date (game or rest day), or the next row after it, to the top (as far as the list goes); `flash`: outline that row
   * for a moment (CK-96: a day picked in the calendar).
   */
  toDate: (date: string, opts?: { flash?: boolean }) => void;
}

/** How long a picked day's row stays outlined (CK-96), ms. */
export const FLASH_MS = 1600;

/** While scrolling, the title and the date block catch up with the row at the top at most this often (ms). */
export const FOLLOW_MS = 120;

/** Team list rows get the fatigue columns where the whole TEAM_LIST_MAX_WIDTH column fits (desktop). */
export const FATIGUE_COLUMNS_MIN_WIDTH = FITS_SMALL ? 900 : TEAM_LIST_MAX_WIDTH;

/** "Sun, Nov 15" (CK-137) */
export const rowDate = (date: string) => fmtDate(date, { weekday: 'short', month: 'short', day: 'numeric' });

/**
 * One team's games in order, one row each ("CHI @ BOS", both logos). Opens scrolled to the next game not over
 * (marked); the earlier games are above it. Back-to-back nights are bracketed on the left.
 * memo — the date picker's open state lives in CalendarView, and each open / close redrew the whole month
 * (tests/teamlist-rerender.test.tsx).
 */
export const TeamListView = memo(function TeamListView({ data, teamId, tvOnly, showRest = false, only, size, now, timeZone, onOpenGame, gameLink, handle, openAt, onAtNext, topStore, month, monthTo, onLoadMonths, onMonthChange, markNext = true, cupTag, series = true, runs = false }: TeamListViewProps) {
  const compact = isCompact(size);
  const games = useMemo(() => teamGames(data, teamId).filter((g) => (!tvOnly || hasNationalTv(g)) && (!only || only.has(g.gameId))), [data, teamId, tvOnly, only]);
  // rest days come from all the team's games, so with the TV filter a non-TV game day is neither a row nor rest
  const allRows = useMemo(() => (showRest && !only ? withRest(games, teamRestDays(data, teamId)) : games), [games, showRest, only, data, teamId]);
  const last = monthTo ?? month;
  const inRange = (m: string) => !month || (m >= month && m <= last!);
  // a stretch of rest days is one row, under its first day (`off`: how far it goes)
  const { rows, off } = useMemo(() => foldRest(month ? allRows.filter((r) => monthOf(rowDateOf(r)) >= month && monthOf(rowDateOf(r)) <= last!) : allRows), [allRows, month, last]);
  // the team's first and last month with a game (TV filter applied): no button past them
  const firstMonth = games[0] && monthOf(games[0].dateEt);
  const lastMonth = games.at(-1) && monthOf(games.at(-1)!.dateEt);
  const b2b = useTeamB2B(data, teamId);
  const season = useMemo(() => teamSeason(data, teamId), [data, teamId]);
  const fatigue = leagueFatigue(data); // once per data set: both teams' Fatigue columns
  const cols = !compact && size.width >= FATIGUE_COLUMNS_MIN_WIDTH;
  // Where any shown row has a score, the matchup's column has room for it on every row (and for "OT" where any game had
  // one), so the "@" and what follows stand in the same columns; a row without a score closes up around its "@" (CK-176)
  const slots = useMemo(() => {
    const done = rows.filter((r) => typeof r !== 'string').filter((g) => !!finalScore(g, teamId));
    return { score: done.length > 0, ot: done.some((g) => !!overtime(g)) };
  }, [rows, teamId]);
  const nextGame = games.find((g) => !isOver(g, now)) ?? games.at(-1);
  const next = nextGame?.gameId;
  const scroller = useRef<HTMLDivElement>(null);
  // scroll offset that puts the next game at the top (as far as the list can scroll); undefined while its row is in
  // another month
  const nextTop = () => {
    const el = scroller.current;
    const row = el?.querySelector<HTMLElement>('[data-next]');
    return el && row ? Math.min(scrollPos(el, row), el.scrollHeight - el.clientHeight) : undefined;
  };
  const nextAt = useRef<number | undefined>(0); // nextTop(), as of the last measure
  const report = () => onAtNext?.(nextAt.current !== undefined && Math.abs((scroller.current?.scrollTop ?? 0) - nextAt.current) < 1);
  // Row tops (px into the list) and dates (a rest row's first and last), measured after layout; the scroll handler only reads them.
  const tops = useRef<{ top: number; date: string; to: string }[]>([]);
  // The list ends with its content, so a row near the end can't reach the top: the row asked for (the next game, a picked
  // date) is still the one the title and a reload go by, until the list is scrolled.
  const asked = useRef<{ date: string; at: number }>(undefined);
  const measure = () => {
    const el = scroller.current;
    const list = el?.querySelector<HTMLElement>('.ck-daylist');
    if (!el || !list) return;
    const rows = [...list.querySelectorAll<HTMLElement>(':scope > [data-row-date]')];
    // From the scroller's own top (a "Load earlier games" button or "Season start" sits above the rows)
    tops.current = rows.map((r) => ({ top: scrollPos(el, r), date: r.dataset.rowDate!, to: r.dataset.restTo ?? r.dataset.rowDate! }));
    nextAt.current = nextTop();
  };
  /** The date of the row at the top → the store (a no-op while it stays the same row's date). */
  const track = () => {
    const t = tops.current;
    const y = scroller.current?.scrollTop ?? 0;
    if (!topStore || !t.length) return;
    const a = asked.current;
    if (a && Math.abs(a.at - y) < 1 && t.some((r) => r.date === a.date)) return topStore.set(a.date);
    asked.current = undefined;
    let lo = 0;
    let hi = t.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (t[mid]!.top <= y + 1) lo = mid;
      else hi = mid - 1;
    }
    topStore.set(t[lo]!.date);
  };
  const scrollTo = (top: number, date?: string) => {
    const el = scroller.current;
    if (el) el.scrollTop = Math.min(top, el.scrollHeight - el.clientHeight);
    asked.current = el && date ? { date, at: el.scrollTop } : undefined;
    report();
    track();
  };
  // A row in another month: the host switches months first, then the layout effect below puts it at the top.
  const pending = useRef<{ next: true } | { date: string; flash?: boolean }>(undefined);
  /** Outlines the row of this date for FLASH_MS (an attribute on the row, no re-render). */
  const flashTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const flash = (date: string) => {
    const el = scroller.current;
    clearTimeout(flashTimer.current);
    el?.querySelectorAll('[data-flash]').forEach((r) => r.removeAttribute('data-flash'));
    const row = el?.querySelector<HTMLElement>(`.ck-daylist > [data-row-date="${date}"]`);
    if (!row) return;
    row.setAttribute('data-flash', '');
    flashTimer.current = setTimeout(() => row.removeAttribute('data-flash'), FLASH_MS);
  };
  const otherMonth = (date: string) => !!month && !!onMonthChange && !inRange(monthOf(date));
  // A month added above or below keeps the row on screen where it was (the row at the top and how far
  // into it the list was scrolled, put back after the new rows are laid out)
  const anchor = useRef<{ date: string; at: number }>(undefined);
  /** A row's top on screen, relative to the scroller's top (what must not change). */
  const screenTop = (el: HTMLElement, row: HTMLElement) => row.getBoundingClientRect().top - el.getBoundingClientRect().top;
  const load = (from: string, to: string) => {
    const el = scroller.current;
    const rowsNow = el ? [...el.querySelectorAll<HTMLElement>('.ck-daylist > [data-row-date]')] : [];
    const row = rowsNow.find((r) => screenTop(el!, r) >= -1) ?? rowsNow[0];
    anchor.current = el && row ? { date: row.dataset.rowDate!, at: screenTop(el, row) } : undefined;
    onLoadMonths!(from, to);
  };
  /** The next game's row; a month without it: the list's start. */
  const toNextRow = () => {
    const top = nextTop();
    scrollTo(top ?? 0, top === undefined ? undefined : nextGame?.dateEt);
  };
  const toNext = () => {
    if (nextGame && otherMonth(nextGame.dateEt)) {
      pending.current = { next: true };
      onMonthChange!(monthOf(nextGame.dateEt));
    } else toNextRow();
  };
  /** The row of this date, or the next row after it (a day without a game → the next game). */
  const toDate = (date: string, opts?: { flash?: boolean }) => {
    const target = allRows.map(rowDateOf).find((d) => d >= date);
    if (!target) return;
    if (otherMonth(target)) {
      pending.current = { date: target, flash: opts?.flash };
      onMonthChange!(monthOf(target));
      return;
    }
    const row = tops.current.find((r) => r.to >= date);
    if (row) scrollTo(row.top, row.date);
    if (row && opts?.flash) flash(row.date);
  };
  if (handle) handle.current = { toNext, toDate };
  // While scrolling, the title and the date block follow at most every FOLLOW_MS, and once more when the list stops: every change
  // costs the page a main-thread frame during an otherwise compositor-only scroll (following every row doubled the
  // gesture's main-thread time; docs/HISTORY.md). Reads happen in a frame callback, after layout.
  const timer = useRef<{ last: number; trailing?: ReturnType<typeof setTimeout>; frame: number }>({ last: 0, frame: 0 });
  const follow = () => {
    const t = timer.current;
    if (t.frame) return;
    t.frame = requestAnimationFrame((now) => {
      t.frame = 0;
      t.last = now;
      report();
      track();
    });
  };
  const onScroll = () => {
    const t = timer.current;
    clearTimeout(t.trailing);
    t.trailing = setTimeout(follow, FOLLOW_MS);
    if (performance.now() - t.last >= FOLLOW_MS) follow();
  };
  useLayoutEffect(
    () => () => {
      cancelAnimationFrame(timer.current.frame);
      clearTimeout(timer.current.trailing);
      clearTimeout(flashTimer.current);
    },
    [],
  );
  // reopen at the next game only when the list changes (not every minute as `now` ticks), rest rows included; after a
  // month change asked for by the picker or Today, at that row. A month without the next game opens at its 1st.
  useLayoutEffect(() => {
    measure();
    const a = anchor.current;
    anchor.current = undefined;
    if (a) {
      const el = scroller.current;
      const row = el?.querySelector<HTMLElement>(`.ck-daylist > [data-row-date="${a.date}"]`);
      if (el && row) {
        el.scrollTop += screenTop(el, row) - a.at;
        report();
        track();
        return;
      }
    }
    const p = pending.current;
    pending.current = undefined;
    const open = openAt && !openAt.done ? openAt : undefined;
    if (open) open.done = true;
    const date = p && 'date' in p ? p.date : open?.date;
    if (date) {
      const row = tops.current.find((r) => r.to >= date) ?? tops.current.at(-1);
      scrollTo(row?.top ?? 0, row?.date);
      if (row && p && 'flash' in p && p.flash) flash(row.date);
    } else toNextRow();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only when the list changes, not on every render (`now` ticks); the helpers read refs
  }, [rows, openAt]);
  // rows change size after the first layout (the font arriving, another width): measure again whenever the list does;
  // and when the scroller does (the window resizes)
  useLayoutEffect(() => {
    const list = scroller.current?.querySelector('.ck-daylist');
    if (!list || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => {
      measure();
      track();
    });
    ro.observe(list);
    ro.observe(scroller.current!);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- one observer for the list's life; measure and track read refs
  }, []);

  const runMarks = useMemo(() => (runs && !only ? rowRunMarks(rows, teamRuns(data, teamId).runs) : undefined), [runs, only, rows, data, teamId]);

  return (
    <section className="ck-team-list" aria-label={`${TEAM_BY_ID.get(teamId)?.name ?? 'Team'} games`} style={{ maxHeight: size.height }}>
      <div className="ck-llist" ref={scroller} data-testid="team-list" onScroll={onScroll} data-select-scroller>
        {games.length === 0 && <p className="ck-empty">No games.</p>}
        {onLoadMonths && month && games.length > 0 &&
          (firstMonth && month > firstMonth ? (
            <button type="button" className="ck-button ck-load-more" data-testid="load-earlier" data-capture-exclude="true" onClick={() => load(addMonths(month, -1), last!)}>
              Load earlier games
            </button>
          ) : (
            <p className="ck-list-edge" data-testid="season-start">
              Season start
            </p>
          ))}
        <div className="ck-daylist ck-team-rows">
          {rows.map((g, i) => [
            month !== last && i > 0 && monthOf(rowDateOf(g)) !== monthOf(rowDateOf(rows[i - 1]!)) && (
              <div key={`m-${rowDateOf(g).slice(0, 7)}`} className="ck-month-divider" data-month={rowDateOf(g).slice(0, 7)} role="separator" aria-label={fmtMonthLong(rowDateOf(g).slice(0, 7))}>
                <span className="ck-month-name">{fmtMonthLong(rowDateOf(g).slice(0, 7))}</span>
              </div>
            ),
            typeof g === 'string' ? (
              <RestRow key={g} data={data} from={g} off={off.get(g)!} run={runMarks?.get(g)} />
            ) : (
              <GameCard
                key={g.gameId}
                watch
                game={g}
                teamId={teamId}
                bothTeams
                b2b={b2b.byGame.get(g.gameId)}
                bracketNights={
                  only || month
                    ? b2b.byGame
                        .get(g.gameId)
                        ?.filter((n) => {
                          const other = n.night === 1 ? n.pair.second : n.pair.first;
                          return only ? only.has(other.gameId) : inRange(monthOf(other.dateEt));
                        })
                        .map((n) => n.night)
                    : undefined
                }
                opponentB2B={opponentB2BTip(data, g, teamId)}
                series={!series ? undefined : leagueSeries(data).get(g.gameId)}
                rematch={!series ? undefined : leagueRematches(data).get(g.gameId)}
                teamFatigue={cols ? fatigue.get(g.gameId) : undefined}
                fatigueColumns={cols}
                rail={cols}
                scoreSlots={cols && slots.score}
                otSlot={cols && slots.ot}
                now={now}
                timeZone={timeZone}
                size={compact ? 'compact' : 'regular'}
                onOpenGame={onOpenGame}
                gameLink={gameLink}
                linkIcon
                logos
                dateLabel={rowDate(g.dateEt)}
                next={markNext && g.gameId === next}
                cupTag={cupTag?.(g)}
                bigDay={<BigDayMark data={data} date={g.dateEt} />}
                season={season.get(g.gameId)}
                copyable
                rowDate={g.dateEt}
                run={runMarks?.get(g.gameId)}
              />
            ),
          ])}
        </div>
        {onLoadMonths && month && games.length > 0 &&
          (lastMonth && last! < lastMonth ? (
            <button type="button" className="ck-button ck-load-more" data-testid="load-more" data-capture-exclude="true" onClick={() => load(month, addMonths(last!, 1))}>
              Load more games
            </button>
          ) : (
            <p className="ck-list-edge" data-testid="schedule-end">
              End of schedule
            </p>
          ))}
      </div>
    </section>
  );
});

/**
 * The scrollTop that puts `row` at the scroller's top: its place in the list (offsetTop) plus where
 * the list starts inside the scroller (below "Load earlier games" / "Season start").
 */
const scrollPos = (el: HTMLElement, row: HTMLElement) => {
  const list = row.parentElement!;
  const box = el.getBoundingClientRect();
  // (no layout at all — jsdom — : the list starts at the top)
  const start = box.height ? list.getBoundingClientRect().top - box.top + el.scrollTop : 0;
  return row.offsetTop - list.offsetTop + start;
};

const rowDateOf = (r: ScheduleGame | string) => (typeof r === 'string' ? r : r.dateEt);

/**
 * Each shown row's part of a road trip / homestand band (key: gameId, or the date of a rest row), so the stripe runs
 * unbroken from the run's first shown row to its last; every game row gets its label (its place in the run).
 */
export function rowRunMarks(rows: readonly (ScheduleGame | string)[], runs: readonly Run[]): Map<string, RunMark> {
  const out = new Map<string, RunMark>();
  const runAt = rows.map((r) => runOn(runs, rowDateOf(r)));
  rows.forEach((r, i) => {
    const run = runAt[i];
    if (!run) return;
    const joinedUp = runAt[i - 1] === run;
    const joinedDown = runAt[i + 1] === run;
    const mark: RunMark = { kind: run.kind, pos: joinedUp && joinedDown ? 'mid' : joinedUp ? 'last' : joinedDown ? 'first' : 'only' };
    if (typeof r !== 'string') {
      const index = run.games.findIndex((g) => g.gameId === r.gameId);
      if (index >= 0) mark.label = { text: runLabel(run, index), short: runChip(run, index), tip: runTip(run, index), days: runTipDays(run, index), games: runTipGames(run) };
    }
    out.set(typeof r === 'string' ? r : r.gameId, mark);
  });
  return out;
}

/** "Mon 21" (the month is the rows' around it) */
const shortDay = (date: string) => `${fmtDate(date, { weekday: 'short' })} ${Number(date.slice(8))}`;

// @site team-days-off different: In a team's List and in two teams' schedules, the days off inside a road trip or homestand: plain on the private site, tinted like the games on the public one
/** A stretch of days off on one line: "Mon 21 – Tue 22 · 2 days off", with a holiday's label when one falls in it. */
function RestRow({ data, from, off, run }: { data: CalendarData; from: string; off: { to: string; days: number }; run?: RunMark }) {
  const text = off.days > 1 ? `${shortDay(from)} – ${shortDay(off.to)}` : shortDay(from);
  const count = `${off.days} day${off.days === 1 ? '' : 's'} off`;
  return (
    <div className={PRIVATE_SITE /* @site team-days-off */ ? 'ck-rest-row' : 'ck-rest-row ck-rest-tint'} data-rest={from} data-rest-to={off.to} data-row-date={from} data-run={run?.kind} data-run-pos={run?.pos} aria-label={`${text}, ${count}`}>
      <span className="ck-date">{text}</span>
      <span className="ck-rest"> · {count}</span>
      {Array.from({ length: off.days }, (_, i) => addDays(from, i)).map((d) => (
        <BigDayLabel key={d} data={data} date={d} />
      ))}
    </div>
  );
}

/**
 * Rest days that follow each other in one month become the first one's row; `off`: its last day and how many. (Not across
 * a month's edge: the months load one at a time, with a divider between them.)
 */
export function foldRest(all: readonly (ScheduleGame | string)[]): { rows: (ScheduleGame | string)[]; off: Map<string, { to: string; days: number }> } {
  const rows: (ScheduleGame | string)[] = [];
  const off = new Map<string, { to: string; days: number }>();
  for (const r of all) {
    const open = rows.at(-1);
    const cur = typeof r === 'string' && typeof open === 'string' ? off.get(open) : undefined;
    if (typeof r === 'string' && cur && addDays(cur.to, 1) === r && monthOf(cur.to) === monthOf(r)) {
      cur.to = r;
      cur.days++;
      continue;
    }
    rows.push(r);
    if (typeof r === 'string') off.set(r, { to: r, days: 1 });
  }
  return { rows, off };
}

/** Games and rest days (dates) merged in date order. */
function withRest(games: ScheduleGame[], rest: string[]): (ScheduleGame | string)[] {
  const out: (ScheduleGame | string)[] = [];
  let r = 0;
  for (const g of games) {
    while (r < rest.length && rest[r]! < g.dateEt) out.push(rest[r++]!);
    out.push(g);
  }
  return out.concat(rest.slice(r));
}
