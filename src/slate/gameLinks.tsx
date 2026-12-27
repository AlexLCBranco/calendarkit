// A Slate card's game button (CK-15) and its pop-up: the links to that very game and to each team's last 10 games (CK-165, CK-190: private, src/private/gameMenuLinks.ts)
// and the host's own lines; and each team's ESPN injury page, for the team pages' and the streak pop-up's "Injuries ↗".
// ESPN's team abbreviations and page slugs come from ESPN's own team list
// (site.api.espn.com/apis/site/v2/sports/basketball/nba/teams, read 2026-11-18); every injury page was opened once and
// showed its team ("Boston Celtics Injury Status - ESPN").

import type { ReactNode } from 'react';
import { gameLinks, PRIVATE_SITE } from '../gate';
import { TEAM_BY_ID } from '../data/teams';
import type { CalendarData } from '../data/model';
import { useHoverPopup } from './hoverPopup';
import { COLD_ATTRIBUTION, COLD_ATTRIBUTION_URL, fmtTemp, isCold } from '../data/cold';
import { arenaOf } from '../data/geo';
import type { SlateCold } from './weather';
import { useTempUnit } from './tempUnit';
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

// @site slate-game-button different: The small button on a Slate card: a down arrow on the private site, a share icon on the public one
/** The card's game button (public: the share icon), a small down arrow in a box: a control (never in an image); it sits in the away row's empty "@" cell, so no width is added. */
export function GameMenuButton({ gameId, label, cold }: { gameId: string; label: string; /** feels-like °C at tip-off: "❄" instead of the arrow when it is cold (CK-16) */ cold?: number }) {
  const c = isCold(cold);
  const unit = useTempUnit();
  return (
    <button type="button" className={`ck-game-menu${c ? ' ck-cold' : ''}`} data-game-links={gameId} data-testid="game-menu" data-cold={c ? Math.round(cold!) : undefined} data-capture-exclude="true" aria-label={`${PRIVATE_SITE /* @site slate-game-button */ ? `Links for ${label}: Hoop Rotations after the game, NBA.com, each team's last 10 games` : `Share ${label} or add it to your calendar`}${c ? `. Very cold at tip-off: feels like ${fmtTemp(cold!, unit)}` : ''}`} title={c ? `Very cold at tip-off (feels like ${fmtTemp(cold!, unit)})${PRIVATE_SITE /* @site slate-cold, slate-game-button */ ? ' · Hoop Rotations after the game · NBA.com · each team’s last 10 games' : ' · share · add to my calendar'}` : PRIVATE_SITE /* @site slate-game-button */ ? 'Hoop Rotations after the game · NBA.com · each team’s last 10 games' : 'Share · add to my calendar'}>
      {c ? '❄' : PRIVATE_SITE /* @site slate-game-button */ ? <Chevron /> : <ShareIcon />}
    </button>
  );
}

/** The cold-weather mark where there is no button (images, a copy shown live without gameMenu): "❄", its temperature in the tooltip; nothing when not cold. */
export function ColdMark({ cold }: { cold?: number }) {
  const unit = useTempUnit();
  if (!isCold(cold)) return null;
  return (
    <span className="ck-cold-mark" data-testid="cold-mark" data-tip={`Very cold at tip-off: feels like ${fmtTemp(cold!, unit)}. ${COLD_ATTRIBUTION}`}>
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
  const unit = useTempUnit();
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
              ❄ Feels like {fmtTemp(t!, unit)} at tip-off in {arenaOf(g)?.city ?? g.arenaCity} ·{' '}
              <a className="ck-cold-credit" href={COLD_ATTRIBUTION_URL} target="_blank" rel="noopener noreferrer">
                {COLD_ATTRIBUTION}
              </a>
            </div>
          )}
          {/* the owner's links to this game (CK-165); the public site has none (CK-121) */}
          {PRIVATE_SITE /* @site slate-game-menu */ && <ul className="ck-game-links">
            {gameLinks(g, Date.now()).map((l) => (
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
