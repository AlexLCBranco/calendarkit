// App configuration. One place for values that differ per deployment.
// Which site is built (private CalendarKit or public Hoops Calendar, CK-120): src/gate.ts and scripts/site.ts.
// "Rotations ↗" (rotationkit) is private: src/private/rotationkit.ts.

// The hoopsjunkie link rule lives with the Slate's part (src/slate/links.ts)
export { gameLinkUrl, HOOPSJUNKIE_BASE_URL, isGameLinkConfigured } from './slate/links';

export { SCHEDULE_DATA_URL } from './data/address';
