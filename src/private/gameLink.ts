// A game's page on the private site: hoopsjunkie (CK-122: the public site searches Google, src/public/gameLink.ts).

import { hoopsjunkieLink, type GameLink } from '../slate/links';

/** The widgets' game links, or none when not configured. */
export const appGameLink: GameLink | undefined = hoopsjunkieLink;

/** What the links say on hover: a "↗" or a square, a matchup, a final score. */
export const GAME_LINK_TIP: string = 'Open on hoopsjunkie';
export const MATCHUP_TIP: string = 'Game page: injury report, win probability, box score';
export const SCORE_TIP: string = 'Game page: box score, win probability';
