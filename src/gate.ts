// CK-120: the one gate to the private code (src/private/). Everything outside src/private/ that needs a private thing
// imports it from here, never from src/private/ itself (an ESLint rule). The public build (vite.config.ts) swaps this
// file for src/gate.public.tsx, the empty stand-ins, so the private code is left out of its files, not just hidden.
// Private until proven public: a new feature goes behind this gate unless its spec says `**Sites:** both` or `public only`.

export { PRIVATE_SITE, SITE_NAME, PrivateMark, openGameHandler } from './private';
