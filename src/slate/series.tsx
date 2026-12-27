// The season-series chip ("G2/4": this is the 2nd of 4 regular-season meetings) and its popup — one
// square per meeting in order (played: winner, score, date; to come: muted, date only; this game outlined), the series'
// state on top ("DET leads 1–0"). A square's click raises `onPick(game)` (calendarkit: that day in the League List, the
// game highlighted); its "↗" is the game's hoopsjunkie page (the Slate cards' link rule), in a new tab.
// One popup per widget, like the tooltip: `useSeriesPopup()` gives handlers for the wrapper and the node to render. It
// stays open while the pointer is on the chip or on the popup, so its squares can be clicked; Escape closes it. It
// starts no timer at rest (only the short close delay after the pointer leaves).

import { dateFormat, finalScore, overtime, type CalendarData } from '../data/model';
import { leagueRematches, leagueSeries, rematchesShown, seriesChip, seriesStatus, type Rematch, type SeriesGame } from '../data/series';
import { GAME_LINK_TIP, LogoImg, PRIVATE_SITE, triBadge } from '../gate';
import { TEAM_BY_ID, TEAMS } from '../data/teams';
import { useEffect, useState } from 'react';
import { loadPastSeasons, pastMeetings, pastStatus, PAST_SEASONS_BACK, seasonBefore, type PastGame, type PastSeasons } from '../data/pastSeries';
import { espnGameUrl, loadSeason, pastPlayoffs, playInLabel, playoffLine, seriesKey, type HistGame, type HistSeason, type PastPlayoffs } from '../data/nbaHistory';
import { playoffRound } from '../data/model';
import type { ScheduleGame } from '../shared/nba-schedule/parse';
import type { GameLink } from './links';
import { useHoverPopup } from './hoverPopup';
import { TeamLink } from './teamLink';
import { useLive } from './live';
import { NoteMark } from './NoteMark';

const fmtDate = (date: string, opts: Intl.DateTimeFormatOptions) => dateFormat('en-US', { ...opts, timeZone: 'UTC' }).format(Date.parse(`${date}T12:00:00Z`));
const tri = (id: number) => TEAM_BY_ID.get(id)?.tricode ?? '?';

const dayShort = (date: string) => fmtDate(date, { weekday: 'short', month: 'short', day: 'numeric' });

/** "BOS: back-to-back meeting, also played Tue, Nov 18" (and / or "plays again Fri, Nov 21"). */
export const rematchLine = (r: Rematch) =>
  `${tri(r.teamId)}: back-to-back meeting, ${[r.prev && `also played ${dayShort(r.prev.dateEt)}`, r.next && `plays again ${dayShort(r.next.dateEt)}`].filter(Boolean).join(', ')}`;

/**
 * The lines for a game's back-to-back meetings (CK-86): one per team, or a single "Both: back-to-back meeting, play
 * again Fri, Dec 18" when both teams' lines name the same games (the same "also played" and the same "plays again").
 */
export function rematchLines(rs: readonly Rematch[] | undefined): string[] {
  if (!rs?.length) return [];
  const [a, b] = rs;
  if (rs.length === 2 && a && b && a.prev?.gameId === b.prev?.gameId && a.next?.gameId === b.next?.gameId)
    return [`Both: back-to-back meeting, ${[a.prev && `also played ${dayShort(a.prev.dateEt)}`, a.next && `play again ${dayShort(a.next.dateEt)}`].filter(Boolean).join(', ')}`];
  return rs.map(rematchLine);
}

/**
 * The chip for a game (leagueSeries(data).get(gameId)), or nothing when it isn't in a series. `rematch`: the game's
 * back-to-back meetings (leagueRematches); the chip is marked (its look only, never its size) when a team counted has
 * one — `focus`: a team's own views, where only that team counts.
 */
export function SeriesChip({ s, gameId, rematch, focus }: { s?: SeriesGame; gameId: string; rematch?: Rematch[]; focus?: number }) {
  if (!s) return null;
  const marked = rematchesShown(rematch, focus);
  return (
    <span className={`ck-series${marked.length ? ' ck-series-rematch' : ''}`} data-series-game={gameId} data-testid="series-chip" data-rematch={marked.length ? marked.map((r) => tri(r.teamId)).join(' ') : undefined} tabIndex={0} aria-label={`Meeting ${s.n} of ${s.series.games.length} this season. ${seriesStatus(s.series, tri)}${rematchLines(marked).map((l) => `. ${l}`).join('')}`}>
      {seriesChip(s)}
    </span>
  );
}

/** Plain text of a game's series, for tooltips in views too tight for the chip ("Season series: G2/4 · DET leads 1–0"). */
export const seriesLine = (data: CalendarData, game: ScheduleGame) => {
  const s = leagueSeries(data).get(game.gameId);
  return s ? `Season series: ${seriesChip(s)} · ${seriesStatus(s.series, tri)}` : undefined;
};

/**
 * One meeting of the season series. The whole
 * square is the game's hoopsjunkie page (a new tab); it was a button that showed that day in the League List, with a
 * small "↗" beside it for the page. Without a URL (undecided teams, no host link) it is plain, not clickable-looking.
 */
function Square({ g: snapshotGame, current, gameLink }: { g: ScheduleGame; current: boolean; gameLink?: GameLink }) {
  // live scores (CK-21): final once ESPN has it finished; LIVE and the score so far while it is being played
  const { game: g, live } = useLive(snapshotGame);
  const r = finalScore(g, g.awayTeam.teamId);
  const ot = r && overtime(g);
  const url = gameLink?.(g);
  const date = fmtDate(g.dateEt, { month: 'short', day: 'numeric' });
  const where = `${tri(g.awayTeam.teamId)} @ ${tri(g.homeTeam.teamId)}`;
  const label = r ? `${date}, ${where}: ${r.win ? tri(g.awayTeam.teamId) : tri(g.homeTeam.teamId)} won ${Math.max(r.score, r.oppScore)}–${Math.min(r.score, r.oppScore)}${ot ? ` (${ot})` : ''}` : live ? `${date}, ${where}: live ${live.away}–${live.home}` : `${date}, ${where}: to come`;
  // where it is played, as the day strips say it: the home team's logo, "BOS @ DEN"
  const body = (
    <>
      <span className="ck-series-match" data-testid="series-match">
        {TEAM_BY_ID.has(g.homeTeam.teamId) && (
          <span className="ck-sq-logo">
            <LogoImg teamId={g.homeTeam.teamId} size={16} beside />
          </span>
        )}
        <span>
          {tri(g.awayTeam.teamId)} @ <span {...triBadge(g.homeTeam.teamId)}>{tri(g.homeTeam.teamId)}</span>
        </span>
      </span>
      {r && <span className="ck-series-win">{r.win ? tri(g.awayTeam.teamId) : tri(g.homeTeam.teamId)}</span>}
      {r && (
        <span className="ck-series-score">
          {Math.max(r.score, r.oppScore)}–{Math.min(r.score, r.oppScore)}
          {ot ? ` ${ot}` : ''}
        </span>
      )}
      {live && (
        <span className="ck-series-score ck-series-live" data-testid="series-live">
          <span className="ck-live-tag">LIVE</span> {live.away}–{live.home}
        </span>
      )}
      <span className="ck-series-date">{date}</span>
    </>
  );
  return (
    <div className={`ck-series-sq${r ? ' ck-series-played' : ' ck-series-next'}${current ? ' ck-series-current' : ''}`} data-game-id={g.gameId} data-testid="series-square">
      {url ? (
        <a className="ck-series-pick" href={url} target="_blank" rel="noopener noreferrer" title={GAME_LINK_TIP} aria-label={`${label}. ${GAME_LINK_TIP}`} data-testid="series-link">
          {body}
        </a>
      ) : (
        <span className="ck-series-pick ck-series-plain" aria-label={label}>
          {body}
        </span>
      )}
      {/* the game's note mark (CK-106) in the top-left corner; "+" on hover without a note */}
      <NoteMark game={g} add className=" ck-note-sq" />
    </div>
  );
}

/**
 * An earlier season's meeting: "BOS @ DEN", the winner, the score, the date. The past-season data has ESPN's ids, not
 * NBA's, so there is no hoopsjunkie page to point to: the whole square opens ESPN's page of that game (a new tab).
 */
function PastSquare({ g, tag, playoff = false }: { g: PastGame; /** "G1" (a series game), "Play-in" */ tag?: string; playoff?: boolean }) {
  const [date, away, home, as, hs, ot, id] = g;
  const homeId = TEAMS.find((t) => t.tricode === home)?.id;
  const day = fmtDate(date, { month: 'short', day: 'numeric', year: 'numeric' });
  return (
    <div className={`ck-series-sq ck-series-played ck-series-past${playoff ? ' ck-series-po-sq' : ''}`} data-testid={playoff ? 'series-po-square' : 'series-square'} data-date={date}>
      {tag && <span className="ck-series-po-tag">{tag}</span>}
      <a className="ck-series-pick" href={espnGameUrl(id)} target="_blank" rel="noopener noreferrer" title="Open the game on ESPN" aria-label={`${day}, ${away} @ ${home}: ${as > hs ? away : home} won ${Math.max(as, hs)}–${Math.min(as, hs)}${ot ? ` (${ot})` : ''}. Open the game on ESPN`} data-testid="series-past-link">
        <span className="ck-series-match" data-testid="series-match">
          {homeId && (
            <span className="ck-sq-logo">
              <LogoImg teamId={homeId} size={16} />
            </span>
          )}
          {away} @ {home}
        </span>
        <span className="ck-series-win">{as > hs ? away : home}</span>
        <span className="ck-series-score">
          {Math.max(as, hs)}–{Math.min(as, hs)}
          {ot ? ` ${ot}` : ''}
        </span>
        <span className="ck-series-date">{day}</span>
      </a>
    </div>
  );
}

/** A history game as the popup's square data. */
const asPast = (g: HistGame): PastGame => [g.date, g.away, g.home, g.as, g.hs, g.ot ?? '', g.id];

/** Where "View series" goes: the season's bracket on that series (the host's page, or a URL for a new tab). */
export interface ViewSeries {
  href?: (year: number, series: string) => string;
  open?: (year: number, series: string) => void;
}

/**
 * Two teams' playoff games of a past season (CK-31), under the regular-season squares and in their own colour: the
 * play-in game, then the series with its line ("Playoffs · West semis · DEN won 4-2") and "View series".
 */
function PastPlayoffRows({ po, games, view }: { po: PastPlayoffs; games: HistGame[]; view?: ViewSeries }) {
  if (!po.series && !po.playIn.length) return null;
  const key = po.series && seriesKey(po.series);
  const href = key && view?.href?.(po.year, key);
  return (
    <div className="ck-series-po" data-testid="series-playoffs">
      {po.playIn.length > 0 && (
        <>
          <div className="ck-series-po-line">
            <span data-testid="series-playin-line">Play-in · {playInLabel(games, po.playIn[0]!)}</span>
          </div>
          <div className="ck-series-row">
            {po.playIn.map((g) => (
              <PastSquare key={g.id} g={asPast(g)} tag="Play-in" playoff />
            ))}
          </div>
        </>
      )}
      {po.series && (
        <>
          <div className="ck-series-po-line">
            <span data-testid="series-po-line">{playoffLine(po.series)}</span>
            {(href || view?.open) && (
              <a
                className="ck-series-view"
                href={href || undefined}
                role={href ? undefined : 'button'}
                tabIndex={0}
                data-testid="series-view"
                title="Open this series in the season's bracket"
                onClick={(e) => {
                  if (!view?.open || e.ctrlKey || e.metaKey || e.shiftKey || e.button !== 0) return;
                  e.preventDefault();
                  view.open(po.year, key!);
                }}
              >
                View series
              </a>
            )}
          </div>
          <div className="ck-series-row">
            {po.series.games.map((g, i) => (
              <PastSquare key={g.id} g={asPast(g)} tag={`G${i + 1}`} playoff />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

/** This season's play-in and playoff games between the two teams (once the feed has them), in their own colour. */
function PlayoffRows({ games, current, gameLink }: { games: ScheduleGame[]; current: string; gameLink?: GameLink }) {
  if (!games.length) return null;
  const round = games.map(playoffRound).find(Boolean);
  return (
    <div className="ck-series-po" data-testid="series-playoffs">
      <div className="ck-series-po-line">
        <span data-testid="series-po-line">{round ? `Playoffs · ${round.long}` : 'Play-in'}</span>
      </div>
      <div className="ck-series-row ck-series-po-now">
        {games.map((g) => (
          <Square key={g.gameId} g={g} current={g.gameId === current} gameLink={gameLink} />
        ))}
      </div>
    </div>
  );
}

function Popup({ s, current, gameLink, rematch, season, playoffs, view }: { s: SeriesGame; current: string; gameLink?: GameLink; rematch?: Rematch[]; /** This season ("2026-27") */ season: string; /** This season's play-in / playoff games between the two */ playoffs: ScheduleGame[]; view?: ViewSeries }) {
  const [a, b] = s.series.teams;
  // ◀ season ▶: 0 = this season, up to PAST_SEASONS_BACK back (loaded on the first switch); private only (CK-121: the
  // older seasons are ESPN's), so on the public site `back` stays 0
  const [back, setBack] = useState(0);
  const [past, setPast] = useState<PastSeasons | 'failed'>();
  useEffect(() => {
    // @site series-past private: Past seasons in the season-series pop-up: the two teams' games and playoff series of other years
    if (PRIVATE_SITE /* @site series-past */ && back > 0 && !past) loadPastSeasons().then(setPast, () => setPast('failed'));
  }, [back, past]);
  const shown = back ? seasonBefore(season, back) : season;
  // that season's playoffs (the history file of the year it ended), loaded with the first look at it
  const endYear = Number(shown.slice(0, 4)) + 1;
  const [hist, setHist] = useState<HistSeason>();
  useEffect(() => {
    let live = true;
    if (PRIVATE_SITE /* @site series-past */ && back) loadSeason(endYear).then((x) => live && setHist(x), () => {});
    return () => void (live = false);
  }, [back, endYear]);
  const po = PRIVATE_SITE /* @site series-past */ && back && hist?.year === endYear ? pastPlayoffs(hist, tri(a), tri(b)) : undefined;
  const old = PRIVATE_SITE /* @site series-past */ && back && past && past !== 'failed' ? pastMeetings(past, shown, tri(a), tri(b)) : undefined;
  const count = back ? old?.length : s.series.games.length;
  return (
    <>
      <div className="ck-series-head">
        <span className="ck-series-title">
          <TeamLink teamId={a}>{tri(a)}</TeamLink> – <TeamLink teamId={b}>{tri(b)}</TeamLink>
          <span data-testid="series-count">{count === undefined ? '' : ` · ${count} meeting${count === 1 ? '' : 's'}`}</span>
        </span>
        {PRIVATE_SITE /* @site series-past */ && <span className="ck-series-seasons" role="group" aria-label="Season">
          <button type="button" className="ck-series-season-step" disabled={back >= PAST_SEASONS_BACK} onClick={() => setBack(back + 1)} aria-label="Earlier season" data-testid="series-prev-season">
            ◀
          </button>
          <span className="ck-series-season" data-testid="series-season">
            {shown}
          </span>
          <button type="button" className="ck-series-season-step" disabled={back === 0} onClick={() => setBack(back - 1)} aria-label="Later season" data-testid="series-next-season">
            ▶
          </button>
        </span>}
        <span className="ck-series-status" data-testid="series-status">
          {!PRIVATE_SITE /* @site series-past */ || !back ? seriesStatus(s.series, tri) : old ? pastStatus(old, tri(a), tri(b)) : past === 'failed' ? 'Not available' : 'Loading…'}
        </span>
      </div>
      {!back &&
        rematchLines(rematch).map((line) => (
          <div key={line} className="ck-series-rematch-line" data-testid="rematch-line">
            {line}
          </div>
        ))}
      <div className="ck-series-row">
        {!PRIVATE_SITE /* @site series-past */ || !back
          ? s.series.games.map((g) => <Square key={g.gameId} g={g} current={g.gameId === current} gameLink={gameLink} />)
          : old?.map((g) => <PastSquare key={g[0] + g[1]} g={g} />)}
      </div>
      {!back && <PlayoffRows games={playoffs} current={current} gameLink={gameLink} />}
      {PRIVATE_SITE /* @site series-past */ && po && hist && <PastPlayoffRows po={po} games={hist.playIn} view={view} />}
    </>
  );
}

/** The widget's one series popup: spread `handlers` on the wrapper, render `node` inside it (on useHoverPopup). */
export function useSeriesPopup(data: CalendarData | undefined, opts: { gameLink?: GameLink; /** "View series" on a past season's playoff line */ viewSeries?: ViewSeries } = {}) {
  return useHoverPopup(
    'data-series-game',
    (gameId) => {
      const s = data ? leagueSeries(data).get(gameId) : undefined;
      if (!s) return null;
      const [a, b] = s.series.teams;
      const playoffs = data!.games.filter((g) => (g.gameType === 'playoffs' || g.gameType === 'play-in') && [g.homeTeam.teamId, g.awayTeam.teamId].includes(a) && [g.homeTeam.teamId, g.awayTeam.teamId].includes(b));
      return <Popup key={gameId} s={s} current={gameId} gameLink={opts.gameLink} rematch={leagueRematches(data!).get(gameId)} season={data!.seasonYear} playoffs={playoffs} view={opts.viewSeries} />;
    },
    { className: 'ck-series-pop', label: 'Season series', testId: 'series-popup' },
  );
}
