// A Slate card's game button (CK-15) and its pop-up of outside links — links only, no betting in the app:
// FanDuel's NBA player props, each team's ESPN injury page and the NBA's official injury report.
// ESPN's team abbreviations and page slugs come from ESPN's own team list
// (site.api.espn.com/apis/site/v2/sports/basketball/nba/teams, read 2026-11-18); every injury page was opened once and
// showed its team ("Boston Celtics Injury Status - ESPN"). FanDuel's page for one game needs FanDuel's own event ID,
// which nothing in the schedule gives, so "Player props" is FanDuel's NBA player-props tab.

import type { ReactNode } from 'react';
import { PRIVATE_SITE } from '../gate';
import { TEAM_BY_ID } from '../data/teams';
import type { CalendarData } from '../data/model';
import { useHoverPopup } from './hoverPopup';
import { COLD_ATTRIBUTION, COLD_ATTRIBUTION_URL, fmtTemp, isCold } from '../data/cold';
import { arenaOf } from '../data/geo';
import type { SlateCold } from './weather';
import type { ScheduleGame } from '../shared/nba-schedule/parse';

/** Tricode → [ESPN abbreviation, ESPN page slug]. */
const ESPN: Record<string, [string, string]> = {
  ATL: ['atl', 'atlanta-hawks'],
  BOS: ['bos', 'boston-celtics'],
  BKN: ['bkn', 'brooklyn-nets'],
  CHA: ['cha', 'charlotte-hornets'],
  CHI: ['chi', 'chicago-bulls'],
  CLE: ['cle', 'cleveland-cavaliers'],
  DAL: ['dal', 'dallas-mavericks'],
  DEN: ['den', 'denver-nuggets'],
  DET: ['det', 'detroit-pistons'],
  GSW: ['gs', 'golden-state-warriors'],
  HOU: ['hou', 'houston-rockets'],
  IND: ['ind', 'indiana-pacers'],
  LAC: ['lac', 'la-clippers'],
  LAL: ['lal', 'los-angeles-lakers'],
  MEM: ['mem', 'memphis-grizzlies'],
  MIA: ['mia', 'miami-heat'],
  MIL: ['mil', 'milwaukee-bucks'],
  MIN: ['min', 'minnesota-timberwolves'],
  NOP: ['no', 'new-orleans-pelicans'],
  NYK: ['ny', 'new-york-knicks'],
  OKC: ['okc', 'oklahoma-city-thunder'],
  ORL: ['orl', 'orlando-magic'],
  PHI: ['phi', 'philadelphia-76ers'],
  PHX: ['phx', 'phoenix-suns'],
  POR: ['por', 'portland-trail-blazers'],
  SAC: ['sac', 'sacramento-kings'],
  SAS: ['sa', 'san-antonio-spurs'],
  TOR: ['tor', 'toronto-raptors'],
  UTA: ['utah', 'utah-jazz'],
  WAS: ['wsh', 'washington-wizards'],
};

/** The team's ESPN injury page; undefined for an undecided team. */
export function injuryUrl(teamId: number): string | undefined {
  const e = ESPN[TEAM_BY_ID.get(teamId)?.tricode ?? ''];
  return e && `https://www.espn.com/nba/team/injuries/_/name/${e[0]}/${e[1]}`;
}
export const PLAYER_PROPS_URL = 'https://sportsbook.fanduel.com/navigation/nba?tab=player-props';
export const NBA_INJURY_REPORT_URL = 'https://official.nba.com/nba-injury-report/';

/** The pop-up's links for a game, in order: player props, the away team's injuries, the home team's, the official report. */
export function gameLinks(away: number, home: number): { label: string; url: string }[] {
  const tri = (id: number) => TEAM_BY_ID.get(id)?.tricode;
  const team = (id: number) => {
    const url = injuryUrl(id);
    return url ? [{ label: `${tri(id)} injuries`, url }] : [];
  };
  return [{ label: 'Player props', url: PLAYER_PROPS_URL }, ...team(away), ...team(home), { label: 'Official NBA injury report', url: NBA_INJURY_REPORT_URL }];
}

/** The button's icon: its own element, so a host can put a count before it with CSS (`.ck-game-menu::before`). */
const Chevron = () => (
  <svg className="ck-game-menu-icon" data-testid="game-menu-chevron" width="10" height="6" viewBox="0 0 10 6" aria-hidden="true">
    <polyline points="1,1 5,5 9,1" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/** The public site's icon (CK-122): the pop-up holds only the game's Share lines. */
const ShareIcon = () => (
  <svg className="ck-game-menu-icon" data-testid="game-menu-share" width="12" height="13" viewBox="0 0 12 13" aria-hidden="true">
    <path d="M6 8.2V1.2M3.2 3.8L6 1L8.8 3.8M3 6H1.2V12H10.8V6H9" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/** The card's game button (public: the share icon), a small down arrow in a box: a control (never in an image); it sits in the away row's empty "@" cell, so no width is added. */
export function GameMenuButton({ gameId, label, cold }: { gameId: string; label: string; /** feels-like °C at tip-off: "❄" instead of the arrow when it is cold (CK-16) */ cold?: number }) {
  const c = isCold(cold);
  return (
    <button type="button" className={`ck-game-menu${c ? ' ck-cold' : ''}`} data-game-links={gameId} data-testid="game-menu" data-cold={c ? Math.round(cold!) : undefined} data-capture-exclude="true" aria-label={`${PRIVATE_SITE ? `Links for ${label}: player props, injuries` : `Share ${label} or add it to your calendar`}${c ? `. Very cold at tip-off: feels like ${fmtTemp(cold!)}` : ''}`} title={c ? `Very cold at tip-off (feels like ${fmtTemp(cold!)})${PRIVATE_SITE ? ' · player props · injuries' : ' · share · add to my calendar'}` : PRIVATE_SITE ? 'Player props · injuries' : 'Share · add to my calendar'}>
      {c ? '❄' : PRIVATE_SITE ? <Chevron /> : <ShareIcon />}
    </button>
  );
}

/** The cold-weather mark where there is no button (images, a copy shown live without gameMenu): "❄", its temperature in the tooltip; nothing when not cold. */
export function ColdMark({ cold }: { cold?: number }) {
  if (!isCold(cold)) return null;
  return (
    <span className="ck-cold-mark" data-testid="cold-mark" data-tip={`Very cold at tip-off: feels like ${fmtTemp(cold!)}. ${COLD_ATTRIBUTION}`}>
      ❄
    </span>
  );
}

/** One external link, the rule everywhere here: a new tab. */
export const OutLink = ({ url, children, className }: { url: string; children: ReactNode; className?: string }) => (
  <a className={className} href={url} target="_blank" rel="noopener noreferrer">
    {children}
  </a>
);

/** The widget's game-links pop-up (on useHoverPopup): spread `handlers` on the wrapper, render `node` inside it. */
export function useGameLinksPopup(data: CalendarData | undefined, opts: { cold?: SlateCold; /** The host's own lines under the links (calendarkit: the game's Share lines, CK-103) */ extra?: (game: ScheduleGame) => ReactNode } = {}) {
  return useHoverPopup(
    'data-game-links',
    (gameId) => {
      const g = data?.games.find((x) => x.gameId === gameId);
      if (!g) return null;
      const t = opts.cold?.get(g.dateEt)?.get(gameId);
      return (
        <>
          {isCold(t) && (
            <div className="ck-cold-line" data-testid="cold-line">
              ❄ Feels like {fmtTemp(t!)} at tip-off in {arenaOf(g)?.city ?? g.arenaCity} ·{' '}
              <a className="ck-cold-credit" href={COLD_ATTRIBUTION_URL} target="_blank" rel="noopener noreferrer">
                {COLD_ATTRIBUTION}
              </a>
            </div>
          )}
          {/* links that are not the public site's: betting, injuries (CK-121) */}
          {PRIVATE_SITE && <ul className="ck-game-links">
            {gameLinks(g.awayTeam.teamId, g.homeTeam.teamId).map((l) => (
              <li key={l.label}>
                <OutLink url={l.url} className="ck-game-link">
                  {l.label} ↗
                </OutLink>
              </li>
            ))}
          </ul>}
          {opts.extra?.(g)}
        </>
      );
    },
    { className: 'ck-series-pop ck-game-links-pop', label: 'Game links', testId: 'game-links-popup' },
  );
}
