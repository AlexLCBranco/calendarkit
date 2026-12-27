// Standings column sets: West and East are side by side, so both tables show one set of columns at a time,
// switched together. Every set shows seed and team first. Kept out of the Standings chunk: the top bar's toggle needs
// the labels before that chunk loads.

import { PRIVATE_SITE } from '../gate';

export type StandingsSet = 'games' | 'main' | 'splits' | 'extended' | 'form' | 'schedule' | 'ratings';

/** Label and column keys (`Standings.tsx`'s columns), left to right, in toggle order. */
export const COLUMN_SETS: Record<StandingsSet, { label: string; keys: string[]; /** no headings over the columns (their width is needed) */ plain?: boolean; /** its columns take the whole width (CK-157: the others sit at their own width beside the team) */ wide?: boolean }> = {
  // CK-156: the set Standings opens on; `squares`: the last 5 and next 3 games (StandingsSquares.tsx)
  games: { label: 'Games', keys: ['w', 'l', 'pct', 'gb', 'l10', 'streak', 'diff', 'squares'], plain: true, wide: true },
  main: { label: 'Main', keys: ['w', 'l', 'pct', 'gb', 'conf', 'home', 'road', 'l10', 'streak', 'diff'], wide: true },
  splits: { label: 'Splits', keys: ['wl', 'home', 'road', 'conf', 'div', 'over500', 'close', 'ot'] },
  extended: { label: 'Extended', keys: ['wl', 'close3', 'ten', 'over500', 'under500', 'ot', 'close'] },
  form: { label: 'Form & scoring', keys: ['wl', 'l10', 'streak', 'ppg', 'oppg', 'diff'] },
  schedule: { label: 'Schedule & B2B', keys: ['wl', 'left', 'leftHome', 'leftRoad', 'leftB2b', 'b2b1', 'b2b2'] },
  // private only (CK-121: ESPN's numbers): the public site has no `ratings` key at all
  ...((PRIVATE_SITE /* @site standings-ratings */ ? { ratings: { label: 'Ratings', keys: ['wl', 'ortg', 'drtg', 'net'] } } : {}) as { ratings: { label: string; keys: string[] } }),
};

/** The set a plain visit opens on (no `set=` in the address). */
export const FIRST_SET: StandingsSet = 'games';

export const SET_OPTIONS = Object.entries(COLUMN_SETS).map(([k, v]) => [k, v.label]) as [StandingsSet, string][];
