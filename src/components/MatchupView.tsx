// The matchup view (CK-62): a game's two teams, one lane each (the away team on top), over the same 14 days, so a date
// is in the same column in both lanes. A lane's cell has the essentials only (CK-155: the time or the score, the opponent),
// the rest in its hover; a day without a game is an empty cell, so rest shows at a glance. Over both layouts, one line
// compares the two teams' situation on the night of the game that opened the page.
// The game that opened the view is highlighted through both lanes; other meetings of the two teams get a lighter mark.

import { Fragment, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import type { ScheduleGame } from '../shared/nba-schedule/parse';
import { finalScore, finalStatusText, markers, matchupText, nationalTv, perspective, teamGames, teamLabel, teamSeason, tipoff, type CalendarData, type SeasonLine } from '../data/model';
import { leagueFatigue, markTipProps } from '../data/fatigue';
import { seriesLine } from '../slate/series';
import { rowRunMarks } from './TeamListView';
import { currentLine, opponentB2BTip, opponentSituation, teamStreak } from '../data/opponent';
import { teamRuns } from '../data/runs';
import { matchupTeams, meetings, situationFacts } from '../data/matchup';
import { TEAM_BY_ID } from '../data/teams';
import { LiveLabel, liveFrom, useLive } from '../slate/live';
import { MatchupAt, oppMark } from '../slate/matchupLink';
import { TeamLink } from '../slate/teamLink';
import { PRIVATE_SITE, triBadge } from '../gate';
import { GameLinkIcon, ScoreLink, TeamLogo, TipTime } from '../slate/parts';
import { FatigueMark, WeekLegend } from './FatigueMark';
import { GameCard, type GameLink } from './GameCard';
import { fmtDate, HALF_WIDTH, isTouch, useTeamB2B, type WidgetSize } from './widget';
import { cardPlaces, NoteMark } from '../slate/NoteMark';

/** The lanes' text: the largest scale (CSS zoom, 0.05 steps) at which every cell on show fits, up to this. */
export const LANE_SCALE_MAX = 3;
export const LANE_SCALE_MIN = 0.8;

export interface MatchupViewProps {
  data: CalendarData;
  /** The game that opened the view. */
  game: ScheduleGame;
  /** The 14 days on show. */
  days: string[];
  size: WidgetSize;
  now: number;
  today: string;
  timeZone?: string;
  gameLink?: GameLink;
}

/** The lane's head: the team's logo, name and record; a click opens its schedule (a team link). */
export function LaneHead({ teamId, className = '' }: { teamId: number; className?: string }) {
  const t = TEAM_BY_ID.get(teamId);
  return (
    <span className={`ck-lane-head${className}`} data-testid="lane-head" data-team-id={teamId}>
      {/* the logo is a team link of its own */}
      {t && <TeamLogo team={{ teamId, teamTricode: t.tricode } as ScheduleGame['homeTeam']} />}
      <TeamLink teamId={teamId} className="ck-lane-name" title={t ? `${t.city} ${t.name} schedule` : undefined} data-testid="lane-name">
        {t?.name ?? teamId}
      </TeamLink>
    </span>
  );
}

/**
 * The line over both layouts (CK-155): the two teams' situation on the night of the game that opened the page, side by
 * side, whichever days are on show.
 */
function MatchupSummary({ data, game }: { data: CalendarData; game: ScheduleGame }) {
  return (
    <p className="ck-matchup-summary" data-testid="matchup-summary">
      {matchupTeams(game).filter((id) => TEAM_BY_ID.has(id)).map((id, i) => (
        <Fragment key={id}>
          {i > 0 && ' · '}
          <span data-team-id={id}>
            <b {...triBadge(id)}>{TEAM_BY_ID.get(id)!.tricode}</b>: {situationFacts(data, game, id).join(', ')}
          </span>
        </Fragment>
      ))}
    </p>
  );
}

const streakText = (s: SeasonLine['streak']) => (s ? `${s.kind}${s.n}` : '');

/**
 * A Calendar cell's hover (CK-155): all the cell leaves out, the lane's team first, then its opponent. The opponent's
 * back-to-back mark names no game: its days follow as squares (CK-178), said whose they are (the lane has its own).
 */
export function laneTip(data: CalendarData, g: ScheduleGame, teamId: number, timeZone?: string): string {
  const side = perspective(g, teamId)!;
  const opp = opponentSituation(data, g, teamId);
  const final = finalScore(g, teamId);
  const rec = opp?.record && `${opp.record.wins}-${opp.record.losses} ${opp.now ? 'now' : final ? 'after the game' : 'going in'}`;
  const tv = nationalTv(g);
  const day = fmtDate(g.dateEt, { weekday: 'short', month: 'short', day: 'numeric' });
  const line = (name: string, facts: (string | undefined)[]) => `${name}: ${facts.filter(Boolean).join(' · ')}`;
  return [
    `${matchupText(g)} · ${day} · ${final ? finalStatusText(g.statusText) : tipoff(g, timeZone).time}`,
    line(teamLabel(side.team), [streakText(teamStreak(data, g, teamId)), ...situationFacts(data, g, teamId)]),
    ...(opp ? [line(opp.tricode, [rec, streakText(opp.streak), ...situationFacts(data, g, opp.teamId)])] : []),
    ...markers(g).map((m) => m.long),
    ...(tv.length ? [`TV: ${tv.join(', ')}`] : []),
    ...(opp && laneDays(data, g, teamId) ? [`${opp.tricode}’s days:`] : []),
  ].join('\n');
}

/** The opponent's days under that hover, on a night of its back-to-back. */
function laneDays(data: CalendarData, g: ScheduleGame, teamId: number) {
  const f = leagueFatigue(data).get(g.gameId)?.get(perspective(g, teamId)!.opponent.teamId);
  return f?.nights.length && f.days ? f : undefined;
}

/** One game in a lane, from the lane team's side: the time or the score, then the opponent, its tiredness on its letters. */
function LaneCard({ data, g, teamId, now, timeZone, gameLink }: { data: CalendarData; g: ScheduleGame; teamId: number; now: number; timeZone?: string; gameLink?: GameLink }) {
  const { game, live } = useLive(g, now);
  const side = perspective(game, teamId)!;
  const tip = tipoff(game, timeZone);
  const result = finalScore(game, teamId);
  const liveScore = live && liveFrom(game, live, teamId);
  const url = gameLink?.(game);
  return (
    <article className={`ck-card ck-card-compact ck-lane-card${result ? ' ck-card-final' : ''}${live ? ' ck-card-live' : ''}`} data-game-id={game.gameId} aria-label={`${teamLabel(game.awayTeam)} at ${teamLabel(game.homeTeam)}, ${tip.label}${result ? `, ${teamLabel(side.team)} ${result.win ? 'won' : 'lost'} ${result.score}–${result.oppScore}` : ''}`}>
      {/* the score in the time's place once there is one (a played game's time no longer matters) */}
      <span className="ck-lane-top">
        {live && (
          <span className="ck-time ck-time-live" data-testid="tipoff">
            <LiveLabel live={live} detail={false} />
          </span>
        )}
        {(result || liveScore) && (
          <span className={`ck-lane-score${result ? (result.win ? ' ck-lane-win' : ' ck-lane-loss') : ' ck-score-live'}`} data-testid="lane-score" data-result={result ? (result.win ? 'W' : 'L') : undefined}>
            <ScoreLink url={url}>
              {(result ?? liveScore)!.score}–{(result ?? liveScore)!.oppScore}
            </ScoreLink>
          </span>
        )}
        {!live && !result && (
          <span className={`ck-time${tip.tbd ? ' ck-tbd' : ''}`} data-testid="tipoff">
            <TipTime tip={tip} />
          </span>
        )}
        {url && <GameLinkIcon url={url} />}
      </span>
      <span className="ck-lane-match">
        <MatchupAt gameId={game.gameId} className="ck-vsat" neutral={game.isNeutral}>
          {oppMark(game, side.home)}
        </MatchupAt>
        <TeamLogo team={side.opponent} beside />
        <TeamLink teamId={side.opponent.teamId} className="ck-team ck-opp" data-testid="lane-opp" {...triBadge(side.opponent.teamId)}>
          <FatigueMark f={leagueFatigue(data).get(game.gameId)?.get(side.opponent.teamId)} essentials quiet>
            {teamLabel(side.opponent)}
          </FatigueMark>
        </TeamLink>
      </span>
      <NoteMark game={game} places={cardPlaces} />
    </article>
  );
}

/** CK-201: in half a screen the lanes are two weeks, one under the other, and the lists one team under the other. */
const stacks = (size: WidgetSize) => size.width < HALF_WIDTH;

/** One team's lane: its head, then a cell per day. */
function Lane({ data, teamId, days, focus, meet, now, today, timeZone, gameLink, row, touch }: { data: CalendarData; teamId: number; days: string[]; focus: string; meet: ReadonlyMap<string, ScheduleGame>; now: number; today: string; timeZone?: string; gameLink?: GameLink; row: number; touch: boolean }) {
  const byDate = useMemo(() => new Map(teamGames(data, teamId).map((g) => [g.dateEt, g])), [data, teamId]);
  const rec = currentLine(data, teamId)?.record;
  return (
    <>
      <div className="ck-lane-side" style={touch ? { gridRow: row - 1, gridColumn: '1 / -1' } : { gridRow: row, gridColumn: 1 }} data-testid="lane" data-team-id={teamId}>
        <LaneHead teamId={teamId} />
        {rec && (
          <TeamLink teamId={teamId} view="list" className="ck-lane-rec" data-testid="lane-rec" title="Record now">
            {rec.wins}-{rec.losses}
          </TeamLink>
        )}
      </div>
      {days.map((d, i) => {
        const g = byDate.get(d);
        const isFocus = d === focus;
        const isMeet = !isFocus && meet.has(d);
        return (
          <div
            key={d}
            className={`ck-cell ck-lane-cell${g ? ' ck-cell-game' : ' ck-lane-empty'}${isFocus ? ' ck-lane-focus' : ''}${isMeet ? ' ck-lane-meet' : ''}${today === d ? ' ck-cell-today' : ''}`}
            style={{ gridRow: row, gridColumn: i + (touch ? 1 : 2) }}
            data-date={d}
            data-team-id={teamId}
            data-testid="lane-cell"
            data-focus={isFocus || undefined}
            data-meet={isMeet || undefined}
            {...(g && markTipProps(laneDays(data, g, teamId), laneTip(data, g, teamId, timeZone)))}
          >
            {g && <LaneCard data={data} g={g} teamId={teamId} now={now} timeZone={timeZone} gameLink={gameLink} />}
          </div>
        );
      })}
    </>
  );
}

export function MatchupLanes({ data, game, days, size, now, today, timeZone, gameLink }: MatchupViewProps) {
  const [away, home] = [game.awayTeam.teamId, game.homeTeam.teamId];
  const meet = useMemo(() => meetings(data, away, home, days), [data, away, home, days]);
  const grid = useRef<HTMLDivElement>(null);
  // the largest scale at which every cell's game fits inside its cell (width and height), measured before paint
  const [scale, setScale] = useState({ key: '', s: 1 });
  const key = `${size.width}x${size.height}|${days[0]}|${game.gameId}`;
  const stacked = stacks(size);
  // CK-202: on a touch screen a team's name is a line over its days, and a week has the whole width
  const touch = isTouch(size.width);
  const rows = touch ? 5 : 3;
  const weeks = stacked ? [days.slice(0, 7), days.slice(7)] : [days];
  // eslint-disable-next-line react-hooks/exhaustive-deps -- after every render on purpose: the key guard ends it once measured
  useLayoutEffect(() => {
    const el = grid.current;
    if (!el || scale.key === key) return;
    const cards = [...el.querySelectorAll<HTMLElement>('.ck-lane-card')];
    const fits = () =>
      cards.every((c) => {
        const cell = c.parentElement!.getBoundingClientRect();
        const r = c.getBoundingClientRect();
        return c.scrollWidth <= c.clientWidth + 0.5 && r.bottom <= cell.bottom - 1.5 && r.right <= cell.right + 0.5;
      });
    let s = LANE_SCALE_MAX;
    for (; s > LANE_SCALE_MIN; s = Math.round((s - 0.05) * 100) / 100) {
      el.style.setProperty('--ck-lane-scale', String(s));
      if (fits()) break;
    }
    setScale({ key, s: Math.max(LANE_SCALE_MIN, s) });
  });
  return (
    <section className="ck-matchup-view" aria-label={`${teamLabel(game.awayTeam)} and ${teamLabel(game.homeTeam)} schedules`} data-testid="matchup-lanes">
      <MatchupSummary data={data} game={game} />
      <div ref={grid} className="ck-lanes" data-scale={scale.s} data-stacked={stacked || undefined} style={{ '--ck-lane-scale': scale.s } as CSSProperties}>
        {weeks.map((days, w) => (
        <Fragment key={days[0]}>
        {!touch && <div className="ck-lane-corner" style={{ gridRow: w * rows + 1, gridColumn: 1 }} />}
        {days.map((d, i) => (
          <div key={d} className={`ck-lane-day${d === game.dateEt ? ' ck-lane-focus' : ''}${d !== game.dateEt && meet.has(d) ? ' ck-lane-meet' : ''}${d === today ? ' ck-lane-today' : ''}`} style={{ gridRow: w * rows + 1, gridColumn: i + (touch ? 1 : 2) }} data-date={d} data-testid="lane-day" role="columnheader">
            <span className="ck-lane-wd">{fmtDate(d, { weekday: 'short' })},</span> {fmtDate(d, { month: 'short', day: 'numeric' })}
          </div>
        ))}
        <Lane data={data} teamId={away} days={days} focus={game.dateEt} meet={meet} now={now} today={today} timeZone={timeZone} gameLink={gameLink} row={w * rows + (touch ? 3 : 2)} touch={touch} />
        <Lane data={data} teamId={home} days={days} focus={game.dateEt} meet={meet} now={now} today={today} timeZone={timeZone} gameLink={gameLink} row={w * rows + (touch ? 5 : 3)} touch={touch} />
        </Fragment>
        ))}
      </div>
      <WeekLegend lead="On the opponent’s letters:" />
    </section>
  );
}

/** The hover text of a cut list row (CK-63): what the row no longer shows. */
export function cutText(data: CalendarData, g: ScheduleGame, game?: number): string {
  const tv = nationalTv(g);
  return [game ? `Game ${game}` : '', seriesLine(data, g) ?? '', ...markers(g).map((m) => m.long), tv.length ? `TV: ${tv.join(', ')}` : ''].filter(Boolean).join('\n');
}

/** A row's own date, where the dates have no column (CK-202, a touch screen). */
const RowDay = ({ date }: { date: string }) => <span className="ck-mlist-day">{fmtDate(date, { weekday: 'short', month: 'short', day: 'numeric' })}</span>;

/** One team's side of the lists (CK-63): its list rows, cut, one per day; "Rest" on a day without a game. */
function ListSide({ data, teamId, days, focus, meet, now, timeZone, gameLink, side, dated }: { data: CalendarData; teamId: number; days: string[]; focus: string; meet: ReadonlyMap<string, ScheduleGame>; now: number; timeZone?: string; gameLink?: GameLink; side: 'away' | 'home'; dated: boolean }) {
  const byDate = useMemo(() => new Map(teamGames(data, teamId).map((g) => [g.dateEt, g])), [data, teamId]);
  const rows = useMemo(() => days.map((d) => byDate.get(d) ?? d), [days, byDate]);
  const b2b = useTeamB2B(data, teamId);
  const season = useMemo(() => teamSeason(data, teamId), [data, teamId]);
  // the short run chip ("Road 3/5", CK-148)
  const runs = useMemo(() => new Map([...rowRunMarks(rows, teamRuns(data, teamId).runs)].map(([k, m]) => [k, m.label ? { ...m, label: { ...m.label, text: m.label.short } } : m])), [rows, data, teamId]);
  const fatigue = leagueFatigue(data);
  const rec = currentLine(data, teamId)?.record;
  const t = TEAM_BY_ID.get(teamId);
  const inDays = new Set(days);
  return (
    <div className={`ck-mlist-side ck-mlist-${side}`} data-testid="list-side" data-team-id={teamId} data-side={side}>
      <div className="ck-mlist-head" data-testid="list-head">
        {t && <TeamLogo team={{ teamId, teamTricode: t.tricode } as ScheduleGame['homeTeam']} />}
        <TeamLink teamId={teamId} className="ck-lane-name" title={t ? `${t.city} ${t.name} schedule` : undefined} data-testid="lane-name">
          {t?.name ?? teamId}
        </TeamLink>
        {rec && (
          <TeamLink teamId={teamId} view="list" className="ck-lane-rec" data-testid="lane-rec" title="Record now">
            {rec.wins}-{rec.losses}
          </TeamLink>
        )}
      </div>
      <div className="ck-daylist ck-team-rows ck-mlist-rows">
        {rows.map((r) => {
          const d = typeof r === 'string' ? r : r.dateEt;
          const mark = `${d === focus ? ' ck-mlist-focus' : meet.has(d) ? ' ck-mlist-meet' : ''}`;
          const run = runs.get(typeof r === 'string' ? r : r.gameId);
          if (typeof r === 'string')
            return (
              <div key={d} className={`ck-rest-row${PRIVATE_SITE /* @site team-days-off */ ? '' : ' ck-rest-tint'}${mark}`} data-rest={d} data-row-date={d} data-run={run?.kind} data-run-pos={run?.pos} data-testid="list-row" aria-label={`${d}, rest day`}>
                {dated && <RowDay date={d} />}
                <span className="ck-rest">Rest</span>
              </div>
            );
          const line = season.get(r.gameId);
          return (
            <div key={d} className={`ck-mlist-game${mark}`} data-row-date={d} data-testid="list-row" data-focus={d === focus || undefined} data-meet={(d !== focus && meet.has(d)) || undefined}>
              {dated && <RowDay date={d} />}
              <GameCard
                game={r}
                teamId={teamId}
                bothTeams
                b2b={b2b.byGame.get(r.gameId)}
                bracketNights={b2b.byGame
                  .get(r.gameId)
                  ?.filter((n) => inDays.has((n.night === 1 ? n.pair.second : n.pair.first).dateEt))
                  .map((n) => n.night)}
                opponentB2B={opponentB2BTip(data, r, teamId)}
                teamFatigue={fatigue.get(r.gameId)}
                fatigueColumns
                scoreSlots
                now={now}
                timeZone={timeZone}
                gameLink={gameLink}
                linkIcon
                logos
                season={line}
                rowDate={d}
                run={run}
                cut={cutText(data, r, line?.game) || ' '}
                noteMark
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** CK-63: the two teams' lists side by side, the dates once in the middle, one row per day across both. */
export function MatchupLists({ data, game, days, size, now, today, timeZone, gameLink }: MatchupViewProps) {
  const [away, home] = [game.awayTeam.teamId, game.homeTeam.teamId];
  const meet = useMemo(() => meetings(data, away, home, days), [data, away, home, days]);
  const stacked = stacks(size);
  const touch = isTouch(size.width);
  const dates = (
      <div className="ck-mlist-dates">
        <div className="ck-mlist-head" />
        <div className="ck-mlist-rows">
          {days.map((d) => (
            <div key={d} className={`ck-mlist-date${d === game.dateEt ? ' ck-mlist-focus' : meet.has(d) ? ' ck-mlist-meet' : ''}${d === today ? ' ck-lane-today' : ''}`} data-date={d} data-testid="list-date">
              <span className="ck-lane-wd">{fmtDate(d, { weekday: 'short' })},</span> {fmtDate(d, { month: 'short', day: 'numeric' })}
            </div>
          ))}
        </div>
      </div>
  );
  return (
    <section data-stacked={stacked || undefined} className="ck-matchup-view ck-mlists" aria-label={`${teamLabel(game.awayTeam)} and ${teamLabel(game.homeTeam)} lists`} data-testid="matchup-lists">
      <MatchupSummary data={data} game={game} />
      <ListSide data={data} teamId={away} days={days} focus={game.dateEt} meet={meet} now={now} timeZone={timeZone} gameLink={gameLink} side="away" dated={touch} />
      {!touch && dates}
      <ListSide data={data} teamId={home} days={days} focus={game.dateEt} meet={meet} now={now} timeZone={timeZone} gameLink={gameLink} side="home" dated={touch} />
      {stacked && !touch && dates}
    </section>
  );
}
