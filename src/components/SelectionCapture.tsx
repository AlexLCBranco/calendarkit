// What "Copy selected games" renders off-screen: only the selected games, drawn by the same components as the view
// they were selected in, in on-screen order, without the gaps of the games left out. Lists: the rows stacked (League
// List: under each game's day header). Calendars (Team Calendar in any span, League week view): the games grouped
// under their day header, days in order, as a compact list of day cells (no empty cells).

import { useLayoutEffect, useRef, type CSSProperties } from 'react';
import type { ScheduleGame } from '../shared/nba-schedule/parse';
import { cupTag, hasNationalTv, leagueSeasonLines, type CalendarData } from '../data/model';
import { opponentB2BTip, opponentSituation, teamStreak } from '../data/opponent';
import { useFatigueInfo } from './fatigueInfo';
import { cupNightHeading, cupNights, cupTeamTag } from '../data/cupSchedule';
import { teamThreeInFour } from '../data/scheduleTags';
import { busiestDayHeight, monthCellInner, timeGroups, weekScale } from './dayflow';
import { GameCard } from './GameCard';
import { StretchCard } from './TeamStretchView';
import { leagueRematches, leagueSeries } from '../data/series';
import { listDays } from './LeagueListView';
import { FATIGUE_SLOTS_MIN_WIDTH, leagueListStyle, ListDaySection } from './LeagueListView';
import { MonthGameLine, weekLineVars } from './LeagueWeekView';
import { TeamListView } from './TeamListView';
import { fmtDate, plural, useTeamB2B, type WidgetSize } from './widget';

/** League → Slate selections are copied by CalendarView itself (SlateCopy: transparent, its own layout). */
export type SelectionKind = 'team-list' | 'league-list' | 'team-calendar' | 'league-week' | 'league-slate';

export interface SelectionCaptureProps {
  kind: SelectionKind;
  data: CalendarData;
  ids: ReadonlySet<string>;
  teamId: number;
  tvOnly: boolean;
  size: WidgetSize;
  now: number;
  timeZone?: string;
  /** Calendars: the on-screen day cell width (px), so each day looks as it does in the grid. */
  cellWidth?: number;
  /** Team Calendar: the on-screen content scale. */
  teamScale?: number;
  /** Team Calendar, 1 week, 2 weeks or a cut stretch: where the cards' rail is on screen ("side" or "top"). None: the month's cells. */
  stretchRail?: string;
  /** League week view: the on-screen line variables (`style` of .ck-week-view), so lines are drawn at the same size. None (the Grid, CK-181): the week view's own at this width. */
  weekStyle?: string;
  /** Cup schedule: only its rows' Cup tags and night headings, as on screen. */
  cup?: boolean;
}

/** "Fri 23 Oct · 2 games" */
const dayHead = (date: string, n: number) => `${fmtDate(date, { weekday: 'short', month: 'short', day: 'numeric' })} · ${plural(n)}`;

/** The selected games grouped by day, days in order (the shown games are already in date and tip-off order). */
function byDay(games: ScheduleGame[]): [string, ScheduleGame[]][] {
  const out = new Map<string, ScheduleGame[]>();
  for (const g of games) out.set(g.dateEt, [...(out.get(g.dateEt) ?? []), g]);
  return [...out];
}

export function SelectionCapture(p: SelectionCaptureProps) {
  const { kind, data, ids, teamId, tvOnly, size, now, timeZone } = p;
  const { cup } = p;
  if (kind === 'team-list') return <TeamListView data={data} teamId={teamId} tvOnly={tvOnly} size={{ width: size.width, height: 1e6 }} now={now} timeZone={timeZone} only={ids} markNext={!cup} series={!cup} cupTag={cup ? cupTeamTag(data, teamId) : undefined} />;
  if (kind === 'league-list') {
    const nights = cup ? new Map(cupNights(data).map((n) => [n.date, n])) : undefined;
    const days = (nights ? [...nights.values()] : listDays(data, tvOnly))
      .map((d) => ({ date: d.date, games: d.games.filter((g) => ids.has(g.gameId)) }))
      .filter((d) => d.games.length);
    return (
      // the rows as on screen (the desktop list's zoom and column)
      <section className={`ck-league-list${leagueListStyle(size.width) ? ' ck-league-side' : ''}`} aria-label="Selected games" style={leagueListStyle(size.width)}>
        <div className="ck-llist">
          {days.map((d) => (
            <ListDaySection key={d.date} day={d} data={data} compact={false} fatigueSlots={size.width >= FATIGUE_SLOTS_MIN_WIDTH} now={now} timeZone={timeZone} heading={nights && cupNightHeading(nights.get(d.date)!)} cupTag={cup ? cupTag : undefined} series={!cup} />
          ))}
        </div>
      </section>
    );
  }
  const games = data.games.filter((g) => ids.has(g.gameId) && (!tvOnly || hasNationalTv(g)));
  return kind === 'team-calendar' ? <TeamDays {...p} games={games} /> : <WeekDays {...p} games={games} />;
}

/** Team Calendar: each day with selected games as its cell (same card), header instead of the day number. */
function TeamDays({ data, teamId, now, timeZone, games, cellWidth, teamScale = 1, stretchRail }: SelectionCaptureProps & { games: ScheduleGame[] }) {
  const b2b = useTeamB2B(data, teamId);
  const tif = teamThreeInFour(data, teamId);
  const fatigue = useFatigueInfo();
  return (
    // the week ranges and a zoomed stretch have their own cards (CK-150), at their scale; no run chip: it belongs to the run, not the game
    <div className="ck-team-grid ck-sel-days" data-rail={stretchRail} style={(!stretchRail ? { '--ck-team-scale': teamScale } : { '--ck-team-scale': 1, '--ck-zoom-scale': teamScale }) as unknown as CSSProperties}>
      {byDay(games).map(([date, gs]) => (
        <div key={date} className="ck-cell ck-day-cell ck-sel-day" data-date={date} style={{ width: cellWidth }}>
          <span className="ck-sel-dayhead">{dayHead(date, gs.length)}</span>
          {gs.map((g) =>
            !stretchRail ? (
              <GameCard key={g.gameId} game={g} teamId={teamId} b2b={b2b.byGame.get(g.gameId)} tif={tif.get(g.gameId)} tvPill opponentB2B={opponentB2BTip(data, g, teamId)} lines={leagueSeasonLines(data).get(g.gameId)} opp={opponentSituation(data, g, teamId)} oppShort month={{ fatigue, streak: teamStreak(data, g, teamId) }} series={leagueSeries(data).get(g.gameId)} rematch={leagueRematches(data).get(g.gameId)} now={now} timeZone={timeZone} bothTeams logos scores size="compact" />
            ) : (
              <div key={g.gameId} className="ck-zoom-in">
                <StretchCard data={data} teamId={teamId} game={g} nights={b2b.byGame.get(g.gameId)} tif={tif.get(g.gameId)} now={now} timeZone={timeZone} />
              </div>
            ),
          )}
        </div>
      ))}
    </div>
  );
}

/** League week view: each day with selected games as its cell (same lines, time groups), at the on-screen size. */
function WeekDays({ data, size, timeZone, games, cellWidth, weekStyle }: SelectionCaptureProps & { games: ScheduleGame[] }) {
  const ref = useRef<HTMLElement>(null);
  // the live view's line variables (set before the capture waits its two frames)
  useLayoutEffect(() => {
    if (ref.current && weekStyle) ref.current.style.cssText = weekStyle;
  }, [weekStyle]);
  return (
    <section ref={ref} className="ck-week-view ck-sel-days" aria-label="Selected games" style={weekStyle ? undefined : weekLineVars(weekScale(monthCellInner(size.width), size.height, busiestDayHeight(data.byDate, timeZone)))}>
      {byDay(games).map(([date, gs]) => (
        <div key={date} className="ck-cell ck-month-cell ck-sel-day" data-date={date} style={{ width: cellWidth }}>
          <span className="ck-sel-dayhead">{dayHead(date, gs.length)}</span>
          <div className="ck-month-day" style={{ gridTemplateColumns: 'var(--ck-line)' }}>
            <div className="ck-mcol">
              {timeGroups(gs, timeZone).map((grp) => (
                <div key={grp.label} className="ck-tgroup">
                  <div className="ck-tlabel"><span title={grp.full}>{grp.label}</span></div>
                  <ul className="ck-tgames">
                    {grp.games.map((g) => (
                      <MonthGameLine key={g.gameId} data={data} game={g} />
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </div>
      ))}
    </section>
  );
}
