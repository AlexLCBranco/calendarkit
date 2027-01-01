// League week view (CK-153): the game line's geometry, the time groups and the lines' scale. Pure (no React, no DOM), so the layout maths can be checked and measured outside a browser.

import type { ScheduleGame } from '../shared/nba-schedule/parse';
import { tipoff } from '../data/model';
import { COMPACT_WIDTH, isTouch, PHONE_WIDTH } from './widget';

/** The widest tricode at the line's 11 px (MEM, semibold, the bundled Inter). */
export const WIDEST_TRI_PX = 26.95;
/** Room (px, at the drawn size) the tricode slot keeps beyond the widest tricode: Chrome on Linux rounds each glyph's
 * width to a whole px at small sizes, up to +0.5 px per letter, so a 3-letter code can draw ~1.5 px wider than here. */
export const TRI_ROUNDING_ROOM = 1.5;
/** Width of the widest 3-digit score in em: tabular digits, bundled Inter, weight 500–700 (measured: 15.52 px at 8 px). */
export const SCORE3_EM = 1.94;

/**
 * One game line at scale 1, in px. Widths are fixed rather than measured at runtime: the text is the bundled Inter font,
 * so they are the same on every OS.
 * logo · gap · AWAY · sep (the "@") · HOME · gap · logo · sgap · score · dash · score · pillGap · TV / OT / LIVE.
 * The two tricodes stand against the "@" on every line, played or not (CK-153), so the scores come after the teams:
 * between them they would push the teams apart, and leave a hole on a game still to come. Every slot is reserved, so
 * each part is at one x down a day. `tri` fits the widest tricode with TRI_ROUNDING_ROOM; `score`: see scoreFontFor;
 * `labelGap`: below a time label; `labelLine`: a line-height ratio, not a length.
 */
export const WEEK_LINE = { logo: 14, gap: 1, tri: 30, sep: 12, atFont: 9, sgap: 3, score: 20.4, dash: 5, pillGap: 1, pill: 15, font: 11, labelFont: 10, labelLine: 1.25, labelGap: 2, rowGap: 3, groupGap: 7 } as const;
export type WeekLine = { [K in keyof typeof WEEK_LINE]: number };
/** WEEK_LINE with every length (fonts included) times `s` (`labelLine` is a ratio: kept). */
export const scaleLine = (s: number): WeekLine => Object.fromEntries(Object.entries(WEEK_LINE).map(([k, v]) => [k, k === 'labelLine' ? v : v * s])) as WeekLine;
/** The line's width (px) at geometry `L`; `scores`: the score slots are there (not on a day without a score yet). */
export const lineWidth = (L: WeekLine, scores = true) => 2 * (L.logo + L.gap + L.tri) + L.sep + (scores ? L.sgap + 2 * L.score + L.dash : 0) + L.pillGap + L.pill;

/**
 * Largest score font (0.1 px steps) whose 3 digits fit a slot of `slot` px both as measured (fractional widths:
 * Windows, Mac) and with each digit's width rounded to whole pixels (Linux Chromium: 8.2 px → 15 px, 8.61 px → 18 px,
 * 12.3 px → 24 px), with 0.1 px of margin before a digit rounds up.
 */
export function scoreFontFor(slot: number): number {
  const digit = SCORE3_EM / 3;
  let f = Math.floor((slot / SCORE3_EM) * 10 + 1e-9) / 10;
  while (f > 1 && 3 * Math.round(digit * f + 0.1) > slot + 1e-9) f = Math.round((f - 0.1) * 10) / 10;
  return f;
}

/** Below this widget width the day grid uses 2 px gaps and cell padding (instead of 4 px). */
export const ROOMY_WIDTH = 1000;

/** Inner width of one day cell for a given widget width (matches the grid gap, cell padding and border in CSS). */
export function monthCellInner(width: number, days = 7): number {
  const roomy = width >= ROOMY_WIDTH;
  const gridGap = roomy ? 4 : 2;
  const pad = roomy ? 4 : 2;
  return (width - (days - 1) * gridGap) / days - 2 * pad - 2;
}

/** Smallest widget width with the week view's seven days side by side (a day cell of 155 px inside: letters of 10 px). */
export const WEEK_ROW_WIDTH = 1179;
/** Smallest widget width with the week view; below it, League → Calendar shows the count grid. */
export const WEEK_MIN_WIDTH = COMPACT_WIDTH;
/** The days in one row of the week (CK-201): all seven, or fewer where their lines would not fit; two, then one where they are tapped (CK-202). */
export const weekColumns = (width: number) => (width >= WEEK_ROW_WIDTH ? 7 : isTouch(width) ? (width < PHONE_WIDTH ? 1 : 2) : width >= 700 ? 4 : 3);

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

/** Height (px) of a day's time groups at line geometry `L` (what the CSS lays out). */
export const columnHeight = (c: TimeGroup[], L: WeekLine = WEEK_LINE) =>
  c.reduce((h, grp, i) => h + (i ? L.groupGap : 0) + L.labelFont * L.labelLine + L.labelGap + grp.games.length * (L.logo + L.rowGap) - L.rowGap, 0);

/** Largest and smallest line scale: letters of 16.5 px, about one and a half times CK-117's, down to 8.25 px. */
export const WEEK_SCALE_MAX = 1.5;
export const WEEK_SCALE_MIN = 0.75;
/** Day header (12 px text + padding) and the space above the games; not scaled (.ck-wday, .ck-month-day). */
export const WEEK_HEAD_H = 24;

/**
 * The line scale for a day cell's inner size (px, inside padding and border): the largest (0.01 steps, WEEK_SCALE_MIN to
 * WEEK_SCALE_MAX) where the line fits the cell's width (1 px kept for rounding) and the season's busiest day
 * (`busiest`, at scale 1) the height below the day header.
 */
export function weekScale(innerWidth: number, innerHeight: number, busiest: number): number {
  const byWidth = (innerWidth - 1) / lineWidth(WEEK_LINE);
  const byHeight = busiest > 0 ? (innerHeight - WEEK_HEAD_H) / busiest : Infinity;
  return Math.max(WEEK_SCALE_MIN, Math.min(WEEK_SCALE_MAX, Math.floor(Math.min(byWidth, byHeight) * 100 + 1e-9) / 100));
}

const heightsCache = new WeakMap<Map<string, ScheduleGame[]>, Map<string, number>>();
/**
 * The season's tallest day at scale 1 (px): every game, grouped by tip-off time in `timeZone`. Kept per data set and time
 * zone (timeGroups formats every tip-off), so opening the view again costs nothing.
 */
export function busiestDayHeight(byDate: Map<string, ScheduleGame[]>, timeZone?: string): number {
  let byZone = heightsCache.get(byDate);
  if (!byZone) heightsCache.set(byDate, (byZone = new Map()));
  const hit = byZone.get(timeZone ?? '');
  if (hit !== undefined) return hit;
  let max = 0;
  for (const games of byDate.values()) max = Math.max(max, columnHeight(timeGroups(games, timeZone)));
  byZone.set(timeZone ?? '', max);
  return max;
}
