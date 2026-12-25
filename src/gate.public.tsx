// CK-120: the public build's stand-ins for src/gate.ts (vite.config.ts swaps them in). Same names, same types, nothing
// private: the public site's name, no mark, no "Rotations ↗".

import type * as Gate from './gate';
import * as badge from './public/TeamBadge';
import * as link from './public/gameLink';
import * as addCal from './public/AddToCalendar';
import * as foot from './public/SiteFooter';
import * as stacked from './public/StackedTeams';

export const PRIVATE_SITE: typeof Gate.PRIVATE_SITE = false;
/** Working name (GO_PUBLIC.md). */
export const SITE_NAME: typeof Gate.SITE_NAME = 'Hoops Calendar';
export const PrivateMark: typeof Gate.PrivateMark = () => null;
/** The bottom line: credits, feedback, the version (CK-123). */
export const SiteFooter: typeof Gate.SiteFooter = foot.SiteFooter;
export const PAGE_FOOT: typeof Gate.PAGE_FOOT = foot.PAGE_FOOT;
/** "Add to my calendar" in a game's menu (CK-130). */
export const AddToCalendar: typeof Gate.AddToCalendar = addCal.AddToCalendar;
/** This season only (CK-121, CK-158). */
export const SeasonMenu: typeof Gate.SeasonMenu = () => null;
/** The browser's own menu on a right-click (CK-167). */
export const RightClick: typeof Gate.RightClick = () => null;
/** No link beside today's date on the Slate (CK-177). */
export const NightlyLink: typeof Gate.NightlyLink = () => null;
export const openGameHandler: typeof Gate.openGameHandler = () => undefined;
/** The Slate's game menu has only its Share lines (CK-165). */
export const gameLinks: typeof Gate.gameLinks = () => [];
/** Tricode badges on the team's color instead of the logos (CK-121). */
export const LogoImg: typeof Gate.LogoImg = badge.LogoImg;
export const triBadge: typeof Gate.triBadge = badge.triBadge;
/** The team calendar's cell: the two teams stacked, the "@" in its own column (CK-169). */
export const StackedTeams: typeof Gate.StackedTeams = stacked.StackedTeams;
/** A game's link is a Google search for it (CK-122). */
export const appGameLink: typeof Gate.appGameLink = link.appGameLink;
export const GAME_LINK_TIP: typeof Gate.GAME_LINK_TIP = link.GAME_LINK_TIP;
export const MATCHUP_TIP: typeof Gate.MATCHUP_TIP = link.MATCHUP_TIP;
export const SCORE_TIP: typeof Gate.SCORE_TIP = link.SCORE_TIP;
