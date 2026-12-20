// CK-120: the public build's stand-ins for src/gate.ts (vite.config.ts swaps them in). Same names, same types, nothing
// private: the public site's name, no mark, no "Rotations ↗".

import type * as Gate from './gate';

export const PRIVATE_SITE: typeof Gate.PRIVATE_SITE = false;
/** Working name (GO_PUBLIC.md). */
export const SITE_NAME: typeof Gate.SITE_NAME = 'Hoops Calendar';
export const PrivateMark: typeof Gate.PrivateMark = () => null;
export const openGameHandler: typeof Gate.openGameHandler = () => undefined;
