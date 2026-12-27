// CK-170: hovering a team's name or logo on a Slate card opens that team's seven games in one row: three before this game,
// this game framed in the middle, three after. Each: date, "vs" / "@" and the opponent, the score with W / L (or LIVE, or
// the start time), the team's fatigue chips; a thin dashed sliver per rest day between two games. A game is its page (new
// tab), as in the other pop-ups; the name's own click stays the team's calendar. No request: the schedule is loaded.
// Private site only (PRIVATE_SITE folds to false in the public build, so none of this is in its files). A name or logo
// carries data-team-around="<teamId>|<gameId>".

import { leagueFatigue, type TeamFatigue } from '../data/fatigue';
import { dateFormat, finalScore, overtime, teamLabel, tipoff, type CalendarData } from '../data/model';
import { gamesAround, type AroundGame } from '../data/teamAround';
import { TEAM_BY_ID } from '../data/teams';
import { GAME_LINK_TIP, LogoImg, PRIVATE_SITE } from '../gate';
import { Fatigue } from './Fatigue';
import { useHoverPopup } from './hoverPopup';
import type { GameLink } from './links';
import { liveFrom, useLive } from './live';
import { neutralProps, oppMark } from './matchupLink';
import { NoteMark } from './NoteMark';

const ATTR = 'data-team-around';

// @site slate-team-games private: On a Slate card, a team's name or logo shows its seven games around that one when you point at it
/** The attribute for a team's name or logo on a game (none for an undecided team, or on the public site). */
export const teamAroundProps = (teamId: number, gameId: string): { [ATTR]?: string } => (PRIVATE_SITE /* @site slate-team-games */ && TEAM_BY_ID.has(teamId) ? { [ATTR]: `${teamId}|${gameId}` } : {});

const fmtDay = (date: string) => dateFormat('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' }).format(Date.parse(`${date}T12:00:00Z`));

function Cell({ a, teamId, f, gameLink, timeZone }: { a: AroundGame; teamId: number; f?: TeamFatigue; gameLink?: GameLink; timeZone?: string }) {
  const { game, live } = useLive(a.game);
  const opp = a.home ? game.awayTeam : game.homeTeam;
  const r = finalScore(game, teamId);
  const ot = r && overtime(game);
  const now = live && liveFrom(game, live, teamId);
  const mark = oppMark(game, a.home);
  const day = fmtDay(game.dateEt);
  const time = tipoff(game, timeZone).time;
  const score = r && `${r.win ? 'W' : 'L'} ${Math.max(r.score, r.oppScore)}–${Math.min(r.score, r.oppScore)}`;
  const url = gameLink?.(game);
  const label = `${day}, ${mark === '@' ? 'at' : mark === 'N' ? 'neutral court,' : 'home to'} ${teamLabel(opp)}, ${score ? `${score}${ot ? ` ${ot}` : ''}` : now ? `live ${now.score}–${now.oppScore}` : time}`;
  const body = (
    <>
      <span className="ck-around-date">{day}</span>
      <span className="ck-around-opp">
        <span className="ck-around-at" {...neutralProps(game.isNeutral)}>
          {mark}
        </span>
        {TEAM_BY_ID.has(opp.teamId) && (
          <span className="ck-sq-logo">
            <LogoImg teamId={opp.teamId} size={16} beside />
          </span>
        )}
        {teamLabel(opp)}
      </span>
      {score ? (
        <span className={`ck-around-res ck-streak-${r.win ? 'w' : 'l'}`} data-score="" data-result={r.win ? 'win' : 'loss'}>
          {score}
          {ot && <span className="ck-ot"> {ot}</span>}
        </span>
      ) : now ? (
        <span className="ck-around-res" data-score="">
          <span className="ck-live-tag">LIVE</span> {now.score}–{now.oppScore}
        </span>
      ) : (
        <span className="ck-around-res ck-around-time">{time}</span>
      )}
      <Fatigue f={f} team={teamLabel(a.home ? game.homeTeam : game.awayTeam)} shortChip tips={false} />
    </>
  );
  return (
    <div className="ck-around-game" data-game-id={game.gameId} data-current={a.current || undefined} aria-current={a.current || undefined} data-testid="around-game">
      {url ? (
        <a className="ck-around-pick" href={url} target="_blank" rel="noopener noreferrer" title={GAME_LINK_TIP} aria-label={`${label}. ${GAME_LINK_TIP}`}>
          {body}
        </a>
      ) : (
        <span className="ck-around-pick" aria-label={label}>
          {body}
        </span>
      )}
      <NoteMark game={game} className=" ck-note-sq" />
    </div>
  );
}

/** The strip (exported for the tests); null for a game the team doesn't play. */
export function TeamAround({ data, teamId, gameId, gameLink, timeZone }: { data: CalendarData; teamId: number; gameId: string; gameLink?: GameLink; timeZone?: string }) {
  const games = gamesAround(data, teamId, gameId);
  if (!games.length) return null;
  const fatigue = leagueFatigue(data);
  return (
    <div className="ck-around" data-testid="around-games">
      {games.flatMap((a) => [
        ...Array.from({ length: a.restBefore }, (_, i) => <i key={`${a.game.gameId}r${i}`} className="ck-around-rest" data-testid="around-rest" aria-hidden="true" />),
        <Cell key={a.game.gameId} a={a} teamId={teamId} f={fatigue.get(a.game.gameId)?.get(teamId)} gameLink={gameLink} timeZone={timeZone} />,
      ])}
    </div>
  );
}

/**
 * The widget's one such pop-up: spread `handlers` on the wrapper, render `node` inside it, `close` when the host opens a
 * team's page. It sits by the team's name (from its logo too): over the away team's row, under the home team's, so it
 * never covers the other team.
 */
export function useTeamAroundPopup(data: CalendarData | undefined, opts: { gameLink?: GameLink; /** IANA zone for the start times; default: the browser's */ timeZone?: string } = {}) {
  return useHoverPopup(
    ATTR,
    (value) => {
      if (!PRIVATE_SITE /* @site slate-team-games */ || !data) return null;
      const [team, gameId] = value.split('|');
      return <TeamAround data={data} teamId={Number(team)} gameId={gameId!} gameLink={opts.gameLink} timeZone={opts.timeZone} />;
    },
    {
      className: 'ck-series-pop ck-around-pop',
      label: 'The games around this one',
      testId: 'around-popup',
      place: (el) => {
        const row = el.closest('.ck-slate-row');
        return { anchor: row?.querySelector(`.ck-slate-name[${ATTR}]`) ?? el, above: row?.getAttribute('data-side') === 'away' };
      },
    },
  );
}
