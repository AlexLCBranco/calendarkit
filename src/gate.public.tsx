// CK-120: the public build's stand-ins for src/gate.ts (vite.config.ts swaps them in). Same names, same types, nothing
// private: the public site's name, no mark, no "Rotations ↗".

import type * as Gate from './gate';
import * as badge from './public/TeamBadge';
import * as link from './public/gameLink';

export const PRIVATE_SITE: typeof Gate.PRIVATE_SITE = false;
/** Working name (GO_PUBLIC.md). */
export const SITE_NAME: typeof Gate.SITE_NAME = 'Hoops Calendar';
export const PrivateMark: typeof Gate.PrivateMark = () => null;
export const openGameHandler: typeof Gate.openGameHandler = () => undefined;
/** Tricode badges on the team's color instead of the logos (CK-121). */
export const LogoImg: typeof Gate.LogoImg = badge.LogoImg;
export const triBadge: typeof Gate.triBadge = badge.triBadge;
/** A game's link is a Google search for it (CK-122). */
export const appGameLink: typeof Gate.appGameLink = link.appGameLink;
export const GAME_LINK_TIP: typeof Gate.GAME_LINK_TIP = link.GAME_LINK_TIP;
export const MATCHUP_TIP: typeof Gate.MATCHUP_TIP = link.MATCHUP_TIP;
export const SCORE_TIP: typeof Gate.SCORE_TIP = link.SCORE_TIP;
