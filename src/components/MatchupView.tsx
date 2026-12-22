// The matchup view (CK-62): a game's two teams, one lane each (the away team on top), over the same 14 days, so a date
// is in the same column in both lanes. A lane's cell is the team's calendar cell (the opponent, the score or the time,
// the team's own marks and the opponent's line); a day without a game is an empty cell, so rest shows at a glance.
// The game that opened the view is highlighted through both lanes; other meetings of the two teams get a lighter mark.

import { useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import type { ScheduleGame } from '../shared/nba-schedule/parse';
import { finalScore, markers, nationalTv, opponentSecondNight, overtime, perspective, teamGames, teamLabel, teamSeason, tipoff, type CalendarData } from '../data/model';
import { leagueFatigue } from '../data/fatigue';
import { seriesLine } from '../slate/series';
import { rowRunMarks } from './TeamListView';
import { currentLine, opponentSituation } from '../data/opponent';
import { teamThreeInFour } from '../data/scheduleTags';
import { runTip, runTipDays, runTipGames, teamRuns, type RunKind } from '../data/runs';
import { meetings } from '../data/matchup';
import { TEAM_BY_ID } from '../data/teams';
import { LiveLabel, liveFrom, useLive } from '../slate/live';
import { MatchupAt, oppMark } from '../slate/matchupLink';
import { TeamLink } from '../slate/teamLink';
import { CupLabel } from '../slate/cupLink';
import { StreakChip } from '../slate/streakPopup';
import { triBadge } from '../gate';
import { ScoreLink, TeamLogo, TipTime } from '../slate/parts';
import { B2BLabel, GameCard, OpponentLine, RunLabel, TifChip, type B2BNight, type GameLink } from './GameCard';
import { fmtDate, useTeamB2B, type WidgetSize } from './widget';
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

/** A road trip / homestand label short enough for a lane's column ("Home · 2/5"; its tooltip names it in full). */
export const laneRunLabel = (kind: RunKind, index: number, n: number) => `${kind === 'road' ? 'Road' : 'Home'} · ${index + 1}/${n}`;

/** One game in a lane, from the lane team's side. */
function LaneCard({ data, g, teamId, now, timeZone, gameLink, b2b }: { data: CalendarData; g: ScheduleGame; teamId: number; now: number; timeZone?: string; gameLink?: GameLink; b2b?: B2BNight[] }) {
  const { game, live } = useLive(g, now);
  const side = perspective(game, teamId)!;
  const tip = tipoff(game, timeZone);
  const result = finalScore(game, teamId);
  const liveScore = live && liveFrom(game, live, teamId);
  // the lane team's own situation is its opponent's opponent's
  const own = side.opponent.teamId ? opponentSituation(data, game, side.opponent.teamId) : undefined;
  const opp = opponentSituation(data, game, teamId);
  const tif = teamThreeInFour(data, teamId).get(game.gameId);
  const run = teamRuns(data, teamId).byGame.get(game.gameId);
  const tv = nationalTv(game);
  const ot = result && overtime(game);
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
            <ScoreLink url={gameLink?.(game)}>
              {(result ?? liveScore)!.score}–{(result ?? liveScore)!.oppScore}
            </ScoreLink>
          </span>
        )}
        {!live && !result && (
          <span className={`ck-time${tip.tbd ? ' ck-tbd' : ''}`} data-testid="tipoff">
            <TipTime tip={tip} />
          </span>
        )}
        {markers(game).map((m) =>
          m.kind === 'cup' || m.kind === 'cup-final' ? (
            <CupLabel key={m.kind + m.short} game={game} className={`ck-tag ck-${m.kind}`} long={m.long}>
              {m.short}
            </CupLabel>
          ) : (
            <span key={m.kind + m.short} className={`ck-tag ck-${m.kind}`} title={m.long}>
              {m.short}
            </span>
          ),
        )}
        {ot && (
          <span className="ck-ot" title="Overtime">
            {ot}
          </span>
        )}
        {tv.length > 0 && (
          <span className="ck-tag ck-tv ck-tv-short" data-tip={tv.join(' · ')} aria-label={`US national TV: ${tv.join(', ')}`} role="img" tabIndex={0} data-testid="tv-badge">
            TV
          </span>
        )}
      </span>
      <span className="ck-lane-match">
        {oppMark(game, side.home) && (
          <MatchupAt gameId={game.gameId} className="ck-vsat" neutral={game.isNeutral}>
            {oppMark(game, side.home)}
          </MatchupAt>
        )}
        <TeamLogo team={side.opponent} beside />
        <TeamLink teamId={side.opponent.teamId} className="ck-team ck-opp" data-testid="lane-opp" {...triBadge(side.opponent.teamId)}>
          {teamLabel(side.opponent)}
        </TeamLink>
      </span>
      {(own?.streak || b2b?.length || tif || own?.rest) && (
        <span className="ck-lane-marks" data-testid="lane-marks">
          {own?.streak && <StreakChip base="ck-streak ck-cstreak" teamId={teamId} gameId={game.gameId} streak={own.streak} testId="cell-streak" />}
          {b2b?.map((n) => <B2BLabel key={n.night} night={n} short />)}
          {tif && <TifChip tif={tif} />}
          {own?.rest && (
            <span className={`ck-opp-rest ck-lane-rest${own.rest.tier === 'short' ? ' ck-opp-rest-short' : ''}`} data-testid="lane-rest" data-days={own.rest.days} data-tip={own.rest.tip}>
              {own.rest.days}d
            </span>
          )}
        </span>
      )}
      {opp && <OpponentLine o={opp} gameId={game.gameId} final={!!result} short />}
      <NoteMark game={game} places={cardPlaces} />
      {run && <RunLabel kind={run.run.kind} text={laneRunLabel(run.run.kind, run.index, run.run.games.length)} tip={runTip(run.run, run.index)} days={runTipDays(run.run, run.index)} games={runTipGames(run.run)} />}
    </article>
  );
}

/** One team's lane: its head, then a cell per day. */
function Lane({ data, teamId, days, focus, meet, now, today, timeZone, gameLink, row }: { data: CalendarData; teamId: number; days: string[]; focus: string; meet: ReadonlyMap<string, ScheduleGame>; now: number; today: string; timeZone?: string; gameLink?: GameLink; row: number }) {
  const byDate = useMemo(() => new Map(teamGames(data, teamId).map((g) => [g.dateEt, g])), [data, teamId]);
  const b2b = useTeamB2B(data, teamId);
  const rec = currentLine(data, teamId)?.record;
  return (
    <>
      <div className="ck-lane-side" style={{ gridRow: row, gridColumn: 1 }} data-testid="lane" data-team-id={teamId}>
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
            style={{ gridRow: row, gridColumn: i + 2 }}
            data-date={d}
            data-team-id={teamId}
            data-testid="lane-cell"
            data-focus={isFocus || undefined}
            data-meet={isMeet || undefined}
          >
            {g && <LaneCard data={data} g={g} teamId={teamId} now={now} timeZone={timeZone} gameLink={gameLink} b2b={b2b.byGame.get(g.gameId)} />}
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
      <div ref={grid} className="ck-lanes" data-scale={scale.s} style={{ '--ck-lane-scale': scale.s } as CSSProperties}>
        <div className="ck-lane-corner" style={{ gridRow: 1, gridColumn: 1 }} />
        {days.map((d, i) => (
          <div key={d} className={`ck-lane-day${d === game.dateEt ? ' ck-lane-focus' : ''}${d !== game.dateEt && meet.has(d) ? ' ck-lane-meet' : ''}${d === today ? ' ck-lane-today' : ''}`} style={{ gridRow: 1, gridColumn: i + 2 }} data-date={d} data-testid="lane-day" role="columnheader">
            <span className="ck-lane-wd">{fmtDate(d, { weekday: 'short' })},</span> {fmtDate(d, { month: 'short', day: 'numeric' })}
          </div>
        ))}
        <Lane data={data} teamId={away} days={days} focus={game.dateEt} meet={meet} now={now} today={today} timeZone={timeZone} gameLink={gameLink} row={2} />
        <Lane data={data} teamId={home} days={days} focus={game.dateEt} meet={meet} now={now} today={today} timeZone={timeZone} gameLink={gameLink} row={3} />
      </div>
    </section>
  );
}

/** The hover text of a cut list row (CK-63): what the row no longer shows. */
export function cutText(data: CalendarData, g: ScheduleGame, game?: number): string {
  const tv = nationalTv(g);
  return [game ? `Game ${game}` : '', seriesLine(data, g) ?? '', ...markers(g).map((m) => m.long), tv.length ? `TV: ${tv.join(', ')}` : ''].filter(Boolean).join('\n');
}

/** One team's side of the lists (CK-63): its list rows, cut, one per day; "Rest" on a day without a game. */
function ListSide({ data, teamId, days, focus, meet, now, timeZone, gameLink, side }: { data: CalendarData; teamId: number; days: string[]; focus: string; meet: ReadonlyMap<string, ScheduleGame>; now: number; timeZone?: string; gameLink?: GameLink; side: 'away' | 'home' }) {
  const byDate = useMemo(() => new Map(teamGames(data, teamId).map((g) => [g.dateEt, g])), [data, teamId]);
  const rows = useMemo(() => days.map((d) => byDate.get(d) ?? d), [days, byDate]);
  const b2b = useTeamB2B(data, teamId);
  const season = useMemo(() => teamSeason(data, teamId), [data, teamId]);
  const runs = useMemo(() => rowRunMarks(rows, teamRuns(data, teamId).runs), [rows, data, teamId]);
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
              <div key={d} className={`ck-rest-row${mark}`} data-rest={d} data-row-date={d} data-run={run?.kind} data-run-pos={run?.pos} data-testid="list-row" aria-label={`${d}, rest day`}>
                <span className="ck-rest">Rest</span>
              </div>
            );
          const line = season.get(r.gameId);
          return (
            <div key={d} className={`ck-mlist-game${mark}`} data-row-date={d} data-testid="list-row" data-focus={d === focus || undefined} data-meet={(d !== focus && meet.has(d)) || undefined}>
              <GameCard
                game={r}
                teamId={teamId}
                bothTeams
                b2b={b2b.byGame.get(r.gameId)}
                bracketNights={b2b.byGame
                  .get(r.gameId)
                  ?.filter((n) => inDays.has((n.night === 1 ? n.pair.second : n.pair.first).dateEt))
                  .map((n) => n.night)}
                opponentB2B={opponentSecondNight(data, r, teamId)}
                teamFatigue={fatigue.get(r.gameId)}
                fatigueColumns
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
export function MatchupLists({ data, game, days, now, today, timeZone, gameLink }: MatchupViewProps) {
  const [away, home] = [game.awayTeam.teamId, game.homeTeam.teamId];
  const meet = useMemo(() => meetings(data, away, home, days), [data, away, home, days]);
  return (
    <section className="ck-matchup-view ck-mlists" aria-label={`${teamLabel(game.awayTeam)} and ${teamLabel(game.homeTeam)} lists`} data-testid="matchup-lists">
      <ListSide data={data} teamId={away} days={days} focus={game.dateEt} meet={meet} now={now} timeZone={timeZone} gameLink={gameLink} side="away" />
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
      <ListSide data={data} teamId={home} days={days} focus={game.dateEt} meet={meet} now={now} timeZone={timeZone} gameLink={gameLink} side="home" />
    </section>
  );
}
