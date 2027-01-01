// Shared pieces of the calendar widgets: widget size, date formatting, the clock, back-to-back lookups.

import { createContext, useEffect, useMemo, useState } from 'react';
import type { ScheduleGame } from '../shared/nba-schedule/parse';
import { dateFormat, teamB2BPairs, type CalendarData } from '../data/model';
import type { Team } from '../data/teams';
import { leagueFatigue } from '../data/fatigue';
import type { B2BNight } from './GameCard';
import { PRIVATE_SITE } from '../gate';

export interface WidgetSize {
  width: number;
  height: number;
}

// @site phone-sizes public: The site also works on a phone and a tablet (from 360 px wide): one column, bigger things to tap, and a tap opens what a mouse shows on hover
/** CK-202: the public site's pages go on down to a phone (docs/NARROW.md); the private one's stop at half of a 1280 px monitor. */
export const FITS_PHONE = !PRIVATE_SITE /* @site phone-sizes */;
/** The widths (px, the view's) those pages give way at: a small monitor, half a big screen, half a small one. */
export const SMALL_WIDTH = 1540;
export const HALF_WIDTH = 1200;
export const SLIM_WIDTH = 760;
export const PHONE_WIDTH = FITS_PHONE ? 620 : 560;
/** The root's classes at this width (narrow.css); none on the private site's phones (the compact layout). ck-w-touch: a tablet or a phone, what is tapped is 40 px. */
export const sizeClasses = (width: number) =>
  width < COMPACT_WIDTH || width >= SMALL_WIDTH
    ? ''
    : ` ck-w-small${width < HALF_WIDTH ? ' ck-w-half' : ''}${width < SLIM_WIDTH ? ` ck-w-slim${isTouch(width) ? ' ck-w-touch' : ''}` : ''}${width < PHONE_WIDTH ? ' ck-w-phone' : ''}`;

/** CK-202: a tablet or a phone on the public site: a day's box or a game's line is one tap, what is in it opens under it or in its pop-up. */
export const isTouch = (width: number) => FITS_PHONE && width < SLIM_WIDTH;

/** The same classes for a picture of the view, drawn off the page (CaptureStage): a picture looks like its window. */
export const SizeClassContext = createContext('');

/** Below this width the widgets switch to their compact layout (phones, small board widgets). */
export const COMPACT_WIDTH = FITS_PHONE ? 0 : PHONE_WIDTH;
export const isCompact = (size: WidgetSize) => size.width < COMPACT_WIDTH;

/** List layouts: content column width cap (centered); calendars use the full width. */
export const LIST_MAX_WIDTH = 960;
/**
 * League List rows on desktop: one day at a time, bigger, left-aligned, the map beside them. The whole
 * list (strip, day header, rows) is drawn at a CSS zoom of `font ÷ 14` (14 px = the rows' base font everywhere else),
 * so every per-row part grows together. Tune here:
 * - LEAGUE_FONT_MIN / _MAX: the rows' base font (px) at a widget LEAGUE_ZOOM_FROM / _TO wide (1280 / 1920 windows
 *   minus the page padding); linear between, clamped outside. Alex (2026-10-30): "scale rows by width".
 * - LEAGUE_ROW_HEIGHT: a row's height at the 14 px base (before the zoom); was 35 px.
 * - LEAGUE_LIST_COLUMN: the list column at the 14 px base. The widest row of the season measured 844 px (GSW @ DEN
 *   Oct 23, played), and an unplayed 836 px row gains ~66 px of score slots when it's played: 910 keeps every row on
 *   one line. CK-49 (2026-12-09): rows never wrap (short competition labels, the TV pill, 6 px between the parts, 7 px
 *   side padding); 925 fits every row of the season (measured: the Cup knockout nights are the widest). The map gets
 *   what's left of the width. CK-95 (2026-12-16): the row's hover copy button moved inside the row (31 px right
 *   padding), paid for by tighter gaps (layout.css); e2e ck95 sweeps every day for a sideways scroll.
 */
export const LEAGUE_FONT_MIN = 14;
export const LEAGUE_FONT_MAX = 18.2;
export const LEAGUE_ZOOM_FROM = 1248;
export const LEAGUE_ZOOM_TO = 1840;
export const LEAGUE_ROW_HEIGHT = 40;
export const LEAGUE_LIST_COLUMN = 925;
/** The League List's zoom for a widget this wide (1 on tablets/phones: they keep their rows). */
export function leagueZoom(width: number): number {
  const t = Math.min(1, Math.max(0, (width - LEAGUE_ZOOM_FROM) / (LEAGUE_ZOOM_TO - LEAGUE_ZOOM_FROM)));
  return Math.round(((LEAGUE_FONT_MIN + t * (LEAGUE_FONT_MAX - LEAGUE_FONT_MIN)) / 14) * 1000) / 1000;
}
/** Room beside the list for the map: LEAGUE_MAP_MIN px at least, after a LEAGUE_MAP_GAP gap. */
export const LEAGUE_MAP_MIN = 260;
export const LEAGUE_MAP_GAP = 24;
/** What the pinned header (92 px on every page) and the gap under it take of the page's height: the rest is the list's, and its map's (CK-146). */
export const HEAD_ROOM = 98;
/** Desktop League List: left-aligned column with the map on its right, when the map gets LEAGUE_MAP_MIN; else (tablets) the centered list. */
export const leagueSideBySide = (width: number) => width >= LEAGUE_LIST_COLUMN * leagueZoom(width) + LEAGUE_MAP_GAP + LEAGUE_MAP_MIN;

/**
 * Team List column cap: wider than the League List so a row with the fatigue columns stays on one line with every
 * part at a fixed x. Measured 2026-10-24 over every row of all 30 teams at 1920 px: widest tags 239.7 px (DAL @ DEN
 * Nov 24: Cup group label + "NBC · Peacock"), widest matchup 211.0 px ("MEM 111 @ GSW 108"), season line 110.6 px;
 * with the fixed columns and 7 gaps of 8 px a row needs 1055 px (+ the 10 px bracket gutter): 1080 left ~15 px.
 * 2026-10-28: 1110, so the matchup slot fits an overtime marker ("MEM 188 @ MEM 188 2OT", 242.5 px; slot 214 → 244).
 */
export const TEAM_LIST_MAX_WIDTH = 1110;
/** The Team List keeps its 1110 px column; the map comes where LEAGUE_MAP_MIN is left beside it (1920: ~706 px; 1280: none). */
export const teamMapFits = (width: number) => width >= TEAM_LIST_MAX_WIDTH + LEAGUE_MAP_GAP + LEAGUE_MAP_MIN;

export const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/** Calendar-date formatting (the date is already an NBA game date; no time zone conversion). */
export const fmtDate = (date: string, opts: Intl.DateTimeFormatOptions) => dateFormat('en-US', { ...opts, timeZone: 'UTC' }).format(Date.parse(`${date}T12:00:00Z`));
export const fmtMonth = (month: string) => fmtDate(`${month}-01`, { month: 'long', year: 'numeric' });
export const plural = (n: number) => `${n} game${n === 1 ? '' : 's'}`;

/** "Nov 15 – 21, 2026", "Nov 29 – Dec 5, 2026", "Dec 27, 2026 – Jan 2, 2027". */
export function fmtRange(from: string, to: string): string {
  const md = (d: string) => fmtDate(d, { month: 'short', day: 'numeric' });
  if (from.slice(0, 4) !== to.slice(0, 4)) return `${md(from)}, ${from.slice(0, 4)} – ${md(to)}, ${to.slice(0, 4)}`;
  const end = from.slice(0, 7) === to.slice(0, 7) ? String(Number(to.slice(8))) : md(to);
  return `${md(from)} – ${end}, ${to.slice(0, 4)}`;
}

/** The Grid's week (CK-197): "Dec 14 – 20", "Nov 30 – Dec 6"; the year only where the week crosses into another: "Dec 28 – Jan 3, 2027". */
export function fmtWeek(from: string, to: string): string {
  const md = (d: string) => fmtDate(d, { month: 'short', day: 'numeric' });
  const end = from.slice(0, 7) === to.slice(0, 7) ? String(Number(to.slice(8))) : md(to);
  return `${md(from)} – ${end}${from.slice(0, 4) === to.slice(0, 4) ? '' : `, ${to.slice(0, 4)}`}`;
}

/** A range's title for the page's room: the short one in half a screen (CK-201). */
export const fmtSpan = (width: number) => (width < HALF_WIDTH ? fmtWeek : fmtRange);

/** The given clock, or a live one ticking every minute. */
export function useNow(fixed?: number): number {
  const [now, setNow] = useState(() => fixed ?? Date.now());
  useEffect(() => {
    if (fixed !== undefined) return setNow(fixed);
    const t = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(t);
  }, [fixed]);
  return fixed ?? now;
}


/** A team's back-to-back nights by gameId (a game can in theory be night 2 of one pair and night 1 of the next). */
export function useTeamB2B(data: CalendarData, teamId: number) {
  return useMemo(() => {
    const pairs = teamB2BPairs(data, teamId);
    const byGame = new Map<string, B2BNight[]>();
    const add = (g: ScheduleGame, n: B2BNight) => byGame.set(g.gameId, [...(byGame.get(g.gameId) ?? []), { ...n, tip: leagueFatigue(data).get(g.gameId)?.get(teamId) }]);
    for (const pair of pairs) {
      add(pair.first, { pair, night: 1 });
      add(pair.second, { pair, night: 2 });
    }
    return { pairs, byGame };
  }, [data, teamId]);
}

/** Clamp a fixed-position popup/tooltip of width `w` into the viewport. */
export { clampX } from '../slate/tooltip';

export const fullName = (t: Team) => `${t.city} ${t.name}`;
