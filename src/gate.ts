// CK-120: the one gate to the private code (src/private/). Everything outside src/private/ that needs a private thing
// imports it from here, never from src/private/ itself (an ESLint rule). The public build (vite.config.ts) swaps this
// file for src/gate.public.tsx, the empty stand-ins, so the private code is left out of its files, not just hidden.
// Private until proven public: a new feature goes behind this gate unless its spec says `**Sites:** both` or `public only`.

// A small private piece inside shared code may also sit behind `PRIVATE_SITE && …`: the public build folds the constant
// and drops the piece from its files (e2e/public/ reads every built file for it).

// The "@site" comments make SITES.md, the owner's list of what differs between the two sites (CK-188, scripts/sites.ts):
// every name here, and every place that asks PRIVATE_SITE, says which difference it is about; a new one needs its line.

export {
  PRIVATE_SITE,
  SITE_NAME, // @site site-name different: The name: CalendarKit on the private site, Hoops Calendar on the public one
  PrivateMark, // @site site-mark private: "PRIVATE" in small type at the left end of the header
  RightClick, // @site menu-right-click private: A right-click on a game, a team, a day or a note opens a short menu for it
  NightlyLink, // @site slate-nightly private: On today's Slate, the "NBA Nightly ↗" link beside the date
  SeasonMenu, // @site standings-seasons private: Past seasons in Standings, back to 2001-02: the "Season" menu, and the search box finds them
  SiteFooter, // @site site-bottom-line public: In the line at the bottom of every page: where the data comes from, and that the site has nothing to do with the NBA
  PAGE_FOOT, // @site site-bottom-line
  AddToCalendar, // @site game-add-to-calendar public: "Add to my calendar" in a game's menu: Google Calendar, or a file for any other calendar
  openGameHandler, // @site game-rotations private: "Rotations ↗" on finished games (switched off for now)
  gameLinks, // @site slate-game-menu private: In a Slate card's small menu, that game on NBA.com and, once it is over, on Hoop Rotations, and each team's last 10 games on the StatMuse builder
  LogoImg, // @site team-logos different: Teams: their logos on the private site, their three letters on the team's color on the public one
  triBadge, // @site team-logos
  StackedTeams, // @site team-calendar-cells different: A team's calendar by month: on the public site the two teams stand one above the other in each day, on the private one side by side
  appGameLink, // @site game-link different: A game's "↗" opens it on Hoops Junkie on the private site, and searches it on Google on the public one
  GAME_LINK_TIP, // @site game-link
  MATCHUP_TIP, // @site game-link
  SCORE_TIP, // @site game-link
} from './private';
