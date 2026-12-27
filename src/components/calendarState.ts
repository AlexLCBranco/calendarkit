// The widget's state and page types, and the pure helpers the shell (CalendarView) and its destinations share. Kept
// apart from CalendarView.tsx so the destination files and the shell can import them without importing each other.

import { addDays, dateFormat, hasNationalTv, isOver, teamGames, type CalendarData } from '../data/model';
import type { StandingsSet } from './standingsSets';
import type { ZoomSpan } from '../data/zoom';
import type { SpotFlag } from '../data/spots';
import type { ValueStore } from './valueStore';
import { fmtMonth } from './widget';

/** League, Team, or (desktop) Cup: the NBA Cup group standings, or (desktop) Standings. */
export type CalendarMode = 'team' | 'league' | 'cup' | 'standings' | 'matchup';
/** List, Calendar, or (League, desktop) Grid (CK-154: teams by days, the Calendar's seven days) or Slate: a day of games as cards, its Spots page (CK-100: rest and travel per
 * team), or the Notes page (CK-107: every game with a note). */
export type CalendarLayout = 'list' | 'calendar' | 'grid' | 'slate' | 'spots' | 'notes';
/** The Slate section's pages: the cards, Spots (both one league day) and Notes. */
export const isSlateLayout = (l: CalendarLayout) => l === 'slate' || l === 'spots' || l === 'notes';
/** Team → Calendar: a month grid (default) or 1 or 2 week rows. */
export type TeamSpan = 'month' | 1 | 2;

export interface CalendarState {
  mode: CalendarMode;
  /** List, Calendar or Slate; kept when switching League ↔ Team (Team shows its List while it is Slate). */
  layout: CalendarLayout;
  teamId: number;
  /** League views: the day at the top of the list; the week view's first day (leagueWeek). */
  date: string;
  tvOnly: boolean;
  /** Team → List: a quiet row for each day without a game. On by default; the app shell never stores it. */
  showRest: boolean;
  /** Team → Calendar: month, 1 week or 2 weeks; kept across teams and List ↔ Calendar. */
  teamSpan: TeamSpan;
}

/** The top bar's destinations; Schedule is League or Team by the scope picker. */
export type Destination = 'schedule' | 'cup' | 'standings' | 'matchup';
export type CupState = { tab: 'standings' | 'bracket' | 'schedule' | 'simulator' | 'history'; /** The History season (none: the summary) */ hs?: number; /** A History season's view (CK-43): the full-screen bracket, or its Groups layout (none) */ hv?: 'bracket'; list: 'league' | 'team'; by: 'group' | 'date'; teamId?: number; night?: string; /** A Cup label's target: the group brought into view ("West Group A") or "bracket" */ focus?: string };
export const CUP_START: CupState = { tab: 'standings', list: 'league', by: 'group' };

/** Everything a page of the widget is — enough to put it back as it was. */
export interface ViewSnapshot {
  state: CalendarState;
  leagueMonth: string;
  teamMonth: string;
  teamWeek: string;
  teamListMonth: string;
  /** The Team List's last loaded month. */
  teamListTo?: string;
  cup: CupState;
  /** Standings: the column set (none: Main). */
  st?: StandingsSet;
  /** Standings: the past season on show (its end year); none: this season. */
  sy?: number;
  /** Standings: the team highlighted (CK-145: its place was clicked). */
  hl?: number;
  /** Team List: the row at the top. */
  top?: string;
  /** The view's scroller (by its data-testid) and how far it was scrolled. */
  scroll?: { id: string; top: number };
  /** The Team Calendar's zoomed stretch (CK-79). */
  zm?: ZoomSpan;
  /** Spots: the count filtering the list (CK-103: it goes in a shared link). */
  sf?: SpotFlag;
  /** The matchup page (CK-62): its game and first day on show. */
  mu?: { game: string; from: string };
  /** The date looked at (YYYY-MM-DD), for the address. */
  at: string;
  /** All teams, Calendar and Grid: seven days from the state's date are on show (not a phone's month). */
  week?: boolean;
  /** The app's today when this was taken, and the league day a visit without a date opens on (seasonDay), CK-186. */
  now?: PageNow;
  /** For the ← → tooltips: "Boston Celtics, Oct 2026". */
  label: string;
}

export interface PageNow {
  today: string;
  home: string;
}

/** The league day a Schedule page shows (its first one, for seven days), or the date looked at in a team's. */
const shownDay = (snap: ViewSnapshot) => (snap.state.mode === 'league' && snap.week ? snap.state.date : snap.at);

/** CK-186: the Schedule page on show is today's: the league's day (or seven days from) today, a team's months or weeks that hold it. A zoomed stretch never is. */
export function showsToday(snap: ViewSnapshot): boolean {
  const { state: s, now } = snap;
  if (!now) return false;
  if (s.mode !== 'team') return shownDay(snap) === now.today;
  if (snap.zm) return false;
  const month = now.today.slice(0, 7);
  if (s.layout !== 'calendar') return snap.teamListMonth <= month && month <= (snap.teamListTo ?? snap.teamListMonth);
  if (s.teamSpan === 'month') return snap.teamMonth === month;
  return snap.teamWeek <= now.today && now.today < addDays(snap.teamWeek, 7 * s.teamSpan);
}

/**
 * CK-186: the day a Schedule page's address names — none on today, so a bookmark made then opens on the day it is
 * opened. Nor where today leads: with the season over (or no TV game today) a visit without a date opens on the same day.
 */
export function addressDay(snap: ViewSnapshot): string | undefined {
  const s = snap.state;
  const opensHere = s.mode === 'league' && (snap.week || s.layout !== 'calendar') && s.date === snap.now?.home;
  return showsToday(snap) || opensHere ? undefined : shownDay(snap);
}

export interface CalendarHandle {
  restore: (snap: ViewSnapshot) => void;
  /** The page on screen now, with the scroll position and the Team List's row at the top (the host keeps it for a reload). */
  snap: () => ViewSnapshot;
}

/** A page snapshot read back from storage (a reloaded tab's history entry): usable only if it has the fields a page needs. */
export function isViewSnapshot(x: unknown): x is ViewSnapshot {
  const s = x as ViewSnapshot | undefined;
  const day = (v: unknown) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);
  const month = (v: unknown) => typeof v === 'string' && /^\d{4}-\d{2}$/.test(v);
  return !!s && !!s.state && typeof s.state.mode === 'string' && day(s.state.date) && month(s.leagueMonth) && month(s.teamMonth) && day(s.teamWeek) && month(s.teamListMonth) && !!s.cup && typeof s.cup.tab === 'string';
}

/** The in-app ← →: the labels of the pages before / after (undefined: nothing there), in a store only the buttons read. */
export interface PageHistoryLabels {
  back?: string;
  forward?: string;
}
export interface PageHistory {
  labels: ValueStore<PageHistoryLabels>;
  onBack: () => void;
  onForward: () => void;
}

/** Team List or Team Calendar (a team link opens the Calendar: CalendarView TEAM_LINK_LAYOUT). */
export type TeamLayout = 'list' | 'calendar';

/** Where a team link goes: the team, in a Team mode, on the date being looked at; `state` for the rest of the URL. */
export interface TeamTarget {
  teamId: number;
  /** 'standings': a place's link — the Standings with the team highlighted. */
  layout: TeamLayout | 'standings';
  date: string;
  state: CalendarState;
}

/** Older than this, the "Data updated" stamp turns orange: the daily update (~11:00 UTC) may have failed. */
export const STALE_AFTER_MS = 36 * 3_600_000;

/** The width under which the one-row bar uses its short labels (it fits one row down to ~1240 px). */
export const BAR_SHORT_BELOW = 1560;

/**
 * League → Calendar: the seven days on show, `start` first (the state's date: today when the page opens, the day picked
 * in the date picker, ± 7 days with the arrows), so the week is for planning ahead instead of a fixed Sunday–Saturday.
 */
export const leagueWeek = (start: string): string[] => Array.from({ length: 7 }, (_, i) => addDays(start, i));

/** The league views' day for the local date `today` (the page always opens on it): today, kept inside the season. */
export function seasonDay(data: CalendarData, today: string): string {
  const first = data.dates[0];
  const last = data.dates.at(-1);
  return !first || !last ? today : today < first ? first : today > last ? last : today;
}

/**
 * The Team List row a team link opens at for `date`: that day (a game, or a rest day while rest days show and it
 * is inside the team's season), else the team's next game after it, else its last game.
 */
export function teamListTarget(data: CalendarData, teamId: number, tvOnly: boolean, showRest: boolean, date: string): string {
  const games = teamGames(data, teamId).filter((g) => !tvOnly || hasNationalTv(g));
  const first = games[0]?.dateEt;
  const last = games.at(-1)?.dateEt;
  if (!first || !last) return date;
  if (showRest && date >= first && date <= last) return date;
  return games.find((g) => g.dateEt >= date)?.dateEt ?? last;
}

/** Team view opens on the month of the team's next game not over yet (else its last game). */
export function teamDefaultDate(data: CalendarData, teamId: number, now: number): string | undefined {
  const games = teamGames(data, teamId);
  return (games.find((g) => !isOver(g, now)) ?? games.at(-1))?.dateEt;
}

/** "November 2026", "October – November 2026", "December 2026 – January 2027". */
export function fmtMonthSpan(from: string, to: string): string {
  if (from === to) return fmtMonth(from);
  const [a, b] = [fmtMonth(from), fmtMonth(to)];
  return from.slice(0, 4) === to.slice(0, 4) ? `${a.replace(/ \d{4}$/, '')} – ${b}` : `${a} – ${b}`;
}

/** "Nov 2026". */
export const fmtShortMonth = (month: string) => dateFormat('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' }).format(Date.parse(`${month}-15T12:00:00Z`));
