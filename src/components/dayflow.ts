// League calendar day cells: game-line geometry, time groups and the lines' scale. Pure (no React, no DOM), so the layout maths can be checked and measured outside a browser.

import type { ScheduleGame } from '../shared/nba-schedule/parse';
import { tipoff } from '../data/model';

/**
 * Game line geometry in px. Widths are fixed rather than measured at runtime: the text is the bundled Inter font,
 * so they are the same on every OS. `tri` fits the widest tricode (MEM, 26.95 px at 11 px semibold).
 * Line (aligned columns, logos always): logo · gap · AWAY · sgap · score · sep (the "@",
 * `atFont` px: 8.69 px wide at 9 px) · score · sgap · HOME · gap · logo · pillGap · TV. Logos on the outside, each
 * tricode against its logo, each score in its own slot against the "@" (empty before the game), so every column — logos,
 * tricodes, scores, "@" — is at one x down a day. `labelGap`: below a time label; `dot`: the old B2B dot (unused
 * here since the fatigue marks). `scoreFont`: the score in its `score` slot (largest 0.1 px step where 3 tabular
 * digits, SCORE3_EM wide, fit: 8.2 px → 15.91 px of 16). `fxRow` / `fxGap` / `fxFont`: the second row under a game
 * whose teams have fatigue (the compact Fatigue component under each team; its font ≈ 0.72 × `font`).
 */
/** The widest tricode at the line's 11 px (MEM, semibold, the bundled Inter). */
export const WIDEST_TRI_PX = 26.95;
/** Room (px, at the drawn size) the tricode slot keeps beyond the widest tricode: Chrome on Linux rounds each glyph's
 * width to a whole px at small sizes, up to +0.5 px per letter, so a 3-letter code can draw ~1.5 px wider than here. */
export const TRI_ROUNDING_ROOM = 1.5;
export const MONTH_LINE = { logo: 16, gap: 1, tri: 28, sgap: 2, score: 16, sep: 12, atFont: 9, pillGap: 2, pill: 15, font: 11, labelFont: 10, rowGap: 3, groupGap: 7, labelGap: 2, dot: 5, scoreFont: 8.2, fxRow: 11, fxGap: 1, fxFont: 7.9, labelLine: 1.25 } as const;
/** Width of the widest 3-digit score in em: tabular digits, bundled Inter, weight 500–700 (measured: 15.52 px at 8 px). */
export const SCORE3_EM = 1.94;

/**
 * Largest score font (0.1 px steps) whose 3 digits fit a logo slot of `slot` px both as measured (fractional widths:
 * Windows, Mac) and with each digit's width rounded to whole pixels (Linux Chromium: 8.2 px → 15 px, 8.61 px → 18 px,
 * 12.3 px → 24 px), with 0.1 px of margin before a digit rounds up. 16 px → 8.2, 16.8 px (1-week scale 1.05) → 8.3,
 * 24 px (scale 1.5) → 12.3. Not simply scoreFont × scale: 8.61 px overflowed the 16.8 px slot by 1.2 px on Linux.
 */
export function scoreFontFor(slot: number): number {
  const digit = SCORE3_EM / 3;
  let f = Math.floor((slot / SCORE3_EM) * 10 + 1e-9) / 10;
  while (f > 1 && 3 * Math.round(digit * f + 0.1) > slot + 1e-9) f = Math.round((f - 0.1) * 10) / 10;
  return f;
}
export type MonthLine = { [K in keyof typeof MONTH_LINE]: number } & { fxSide?: number };
export const lineWidth = (L: MonthLine) => 2 * (L.logo + L.gap + L.tri + L.sgap + L.score) + L.sep + L.pillGap + L.pill;
export const MONTH_LINE_WIDTH = lineWidth(MONTH_LINE);
/** MONTH_LINE with every length (fonts included) times `s` (`labelLine` is a ratio: kept). */
export const scaleLine = (s: number): MonthLine => Object.fromEntries(Object.entries(MONTH_LINE).map(([k, v]) => [k, k === 'labelLine' ? v : v * s])) as MonthLine;
/** Below this widget width the day grid uses 2 px gaps and cell padding (instead of 4 px). */
export const ROOMY_WIDTH = 1000;

/** Inner width of one day cell for a given widget width (matches the grid gap, cell padding and border in CSS). */
export function monthCellInner(width: number): number {
  const roomy = width >= ROOMY_WIDTH;
  const gridGap = roomy ? 4 : 2;
  const pad = roomy ? 4 : 2;
  return (width - 6 * gridGap) / 7 - 2 * pad - 2;
}

/**
 * Smallest widget width where a full-size game line fits a 7-column day cell (monthCellInner ≥ the line). Below it,
 * League → Calendar shows the count grid. 155 px line: (width − 24) / 7 − 10 ≥ 155 → 1179 (887 with the 119 px
 * line); a 1280 px window (1248 px content, cell 164.9 px) still shows the week view.
 */
export const WEEK_MIN_WIDTH = (() => {
  // monthCellInner drops at ROOMY_WIDTH (wider gaps), so search rather than invert the formula
  let w = 1;
  while (monthCellInner(w) < MONTH_LINE_WIDTH) w++;
  return w;
})();

export type TimeGroup = { label: string; /** the label's hover: the full local date and time */ full?: string; games: ScheduleGame[] };

/** A day's games grouped by local tip-off time ("20:00", "00:30", "TBD"), keeping tip-off order. */
export function timeGroups(games: ScheduleGame[], timeZone?: string): TimeGroup[] {
  const out: TimeGroup[] = [];
  for (const g of games) {
    const { time: label, full, tbd } = tipoff(g, timeZone);
    const last = out.at(-1);
    if (last && last.label === label) last.games.push(g);
    else out.push({ label, ...(!tbd && { full }), games: [g] });
  }
  return out;
}

/** Games that get the fatigue row (MONTH_LINE.fxRow). */
export type FxRows = (g: ScheduleGame) => boolean;

/** Estimated height (px) of one column of time groups at line geometry `L` (what the CSS lays out). */
export const columnHeight = (c: TimeGroup[], L: MonthLine = MONTH_LINE, fx?: FxRows) =>
  c.reduce((h, grp, i) => h + (i ? L.groupGap : 0) + L.labelFont * L.labelLine + L.labelGap + grp.games.reduce((s, g) => s + L.logo + L.rowGap + (fx?.(g) ? L.fxRow + L.fxGap : 0), 0) - L.rowGap, 0);

// ---------------------------------------------------------------- 1-week mode: larger lines

/**
 * Line width (scale 1) if a final game kept both logos and added each score after its tricode at the tricode's size
 * (11 px): the option checked for 1-week mode. It only allows 1.2 at 1920 × 1080 (< 1.3), so 1-week mode puts the
 * score in the logo slot like 2-week mode instead (docs/HISTORY.md, "Week view, 1 week").
 */
export const LINE_WITH_SCORES = MONTH_LINE_WIDTH + 2 * (MONTH_LINE.gap + SCORE3_EM * MONTH_LINE.font);

/** Largest game-line scale in 1-week mode (about 1.5×, see docs/HISTORY.md). */
export const WEEK_SCALE_MAX = 1.5;
/** Share of a day cell's inner width, and of its height below the day header, that the scaled content may use. */
export const WEEK_SCALE_FILL = 0.8;
/** Day header (12 px text + padding) and the space above the games; not scaled (.ck-wday, .ck-month-day). */
export const WEEK_HEAD_H = 24;

/** The season's tallest day in one column at scale 1 (px): every game, grouped by tip-off time in `timeZone`; `fx`: the
 * games with a fatigue row (1-week mode). `L`: the line geometry (ONE_LINE has no fatigue row). */
export function busiestDayHeight(byDate: Map<string, ScheduleGame[]>, timeZone?: string, fx?: FxRows, L: MonthLine = MONTH_LINE): number {
  let max = 0;
  for (const games of byDate.values()) max = Math.max(max, columnHeight(timeGroups(games, timeZone), L, fx));
  return max;
}

// ---------------------------------------------------------------- one line per game

/** Width of the compact Fatigue component in em of its font (fatigue.css, .ck-fx-compact: 2.6 + 0.15 + 2.8, the B2B badge and "3in4"). */
export const FX_COMPACT_EM = 5.55;

/**
 * One line per game, as wide as the day column: logo · gap · AWAY · fxSide · away chips · sgap · score · "@" · score ·
 * sgap · home chips · fxSide · HOME · gap · logo · pillGap · TV/OT. Every slot is reserved (an empty chip set keeps its
 * width), so the "@" is at one x down a day and the widest real line is this one. The score is at the tricodes' size (`score`: 3 tabular digits at 11 px, 21.3 px, plus
 * rounding room; see scoreFontFor). Logos a little smaller than the two-row line's, since the line is width-bound.
 * `tri`: wider than the two-row line's, so the widest tricode keeps TRI_ROUNDING_ROOM at the drawn size.
 */
export const ONE_LINE: MonthLine = { ...MONTH_LINE, logo: 14, score: 22, fxSide: 2, tri: 30 };
/** The one-line game's width (px) at geometry `L` (scaleLine of ONE_LINE); `scores`: the score slots are there. */
export const oneLineWidth = (L: MonthLine, scores = true) => 2 * (L.logo + L.gap + L.tri + (L.fxSide ?? 0) + FX_COMPACT_EM * L.fxFont + L.sgap + (scores ? L.score : 0)) + L.sep + L.pillGap + L.pill;
/** Below this tricode size (px) the one-line game is too small to read: narrower windows keep the two-row line. */
export const ONE_LINE_MIN_FONT = 8;
/** The tricode size (px) the column's width must allow for the one-line game. Since CK-117 the line is shorter; with
 * ONE_LINE_MIN_FONT alone, windows of 1500–1650 px would go from the two-row line's 11.5 px down to a one-line 8.5 px. */
export const ONE_LINE_MIN_WIDTH_FONT = 9.35;

/** ONE_LINE with every length times `s` (`labelLine` is a ratio: kept). */
export const scaleOneLine = (s: number): MonthLine => Object.fromEntries(Object.entries(ONE_LINE).map(([k, v]) => [k, k === 'labelLine' ? v : v * s])) as MonthLine;

/**
 * One-line scale for a day cell's inner size (px): the largest (0.01 steps, at most WEEK_SCALE_MAX) where the widest line
 * fills the cell's width (1 px kept for rounding) and the season's busiest day (`busiest`, at ONE_LINE, scale 1) fits the
 * height below the day header. Undefined when that puts the tricodes under ONE_LINE_MIN_FONT, or the width alone under
 * ONE_LINE_MIN_WIDTH_FONT (the two-row line then).
 */
export function oneLineScale(innerWidth: number, innerHeight: number, busiest: number): number | undefined {
  const byWidth = (innerWidth - 1) / oneLineWidth(ONE_LINE);
  const byHeight = busiest > 0 ? (innerHeight - WEEK_HEAD_H) / busiest : Infinity;
  const s = Math.min(WEEK_SCALE_MAX, Math.floor(Math.min(byWidth, byHeight) * 100 + 1e-9) / 100);
  return s * ONE_LINE.font >= ONE_LINE_MIN_FONT && (Math.floor(byWidth * 100 + 1e-9) / 100) * ONE_LINE.font >= ONE_LINE_MIN_WIDTH_FONT ? s : undefined;
}

/**
 * 1-week game-line scale for a day cell's inner size (px, inside padding and border): as large as possible up to
 * WEEK_SCALE_MAX while one line uses at most WEEK_SCALE_FILL of the width and the season's busiest day at most
 * WEEK_SCALE_FILL of the height below the header. Never below 1; 0.05 steps.
 */
export function weekScale(innerWidth: number, innerHeight: number, busiest: number, lineW = MONTH_LINE_WIDTH): number {
  const byWidth = (innerWidth * WEEK_SCALE_FILL) / lineW;
  const byHeight = busiest > 0 ? ((innerHeight - WEEK_HEAD_H) * WEEK_SCALE_FILL) / busiest : Infinity;
  return Math.max(1, Math.min(WEEK_SCALE_MAX, Math.floor(Math.min(byWidth, byHeight) * 20 + 1e-9) / 20));
}

const heightsCache = new WeakMap<Map<string, ScheduleGame[]>, Map<string, { two: number; one: number }>>();
/**
 * The season's busiest day at scale 1 for both lines — `two`: the two-row line (fatigue rows from `fx`), `one`: ONE_LINE —
 * in one pass over the days (timeGroups formats every tip-off), kept per data set and time zone so opening the view
 * again costs nothing. `fx` must depend on the data set only (it does: leagueFatigue).
 */
export function seasonHeights(byDate: Map<string, ScheduleGame[]>, timeZone: string | undefined, fx: FxRows): { two: number; one: number } {
  let byZone = heightsCache.get(byDate);
  if (!byZone) heightsCache.set(byDate, (byZone = new Map()));
  const hit = byZone.get(timeZone ?? '');
  if (hit) return hit;
  const out = { two: 0, one: 0 };
  for (const games of byDate.values()) {
    const groups = timeGroups(games, timeZone);
    out.two = Math.max(out.two, columnHeight(groups, MONTH_LINE, fx));
    out.one = Math.max(out.one, columnHeight(groups, ONE_LINE));
  }
  byZone.set(timeZone ?? '', out);
  return out;
}
