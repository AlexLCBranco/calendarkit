// CK-120: the one gate to the private code (src/private/). Everything outside src/private/ that needs a private thing
// imports it from here, never from src/private/ itself (an ESLint rule). The public build (vite.config.ts) swaps this
// file for src/gate.public.tsx, the empty stand-ins, so the private code is left out of its files, not just hidden.
// Private until proven public: a new feature goes behind this gate unless its spec says `**Sites:** both` or `public only`.

// A small private piece inside shared code may also sit behind `PRIVATE_SITE && …`: the public build folds the constant
// and drops the piece from its files (e2e/public/ reads every built file for it).

export { PRIVATE_SITE, SITE_NAME, PrivateMark, RightClick, NightlyLink, SeasonMenu, SiteFooter, PAGE_FOOT, AddToCalendar, openGameHandler, gameLinks, LogoImg, triBadge, StackedTeams, appGameLink, GAME_LINK_TIP, MATCHUP_TIP, SCORE_TIP } from './private';
