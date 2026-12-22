// Calendar model: everything the views derive from the parsed schedule. Pure functions, no React, no globals.
// Parsing itself is the shared module's job (src/shared/nba-schedule/parse.ts); this file never re-reads raw fields
// the module already derives (gameType, dateEt, startTimeUtc, timeTbd, teamsTbd, Cup flags).

import type { GameType, Schedule, ScheduleGame } from '../shared/nba-schedule/parse';
import { metroOf } from './metro';
import type { RegulationTotals } from './regulation';

/** Game types shown in v1. Preseason, All-Star and unknown types are dropped. */
export const SHOWN_GAME_TYPES: ReadonlySet<GameType> = new Set<GameType>(['regular', 'cup-final', 'play-in', 'playoffs']);

/** A game counts as over this long after tip-off (for the default day and the rotationkit link). */
export const GAME_LENGTH_MS = 3 * 60 * 60 * 1000;

export interface CalendarData {
  seasonYear: string;
  /** Shown games, sorted by game date, then tip-off (TBD last), then gameId. Full game objects. */
  games: ScheduleGame[];
  /** Game dates (ET, "YYYY-MM-DD") that have at least one shown game, ascending. */
  dates: string[];
  byDate: Map<string, ScheduleGame[]>;
  /** teamId → game dates the team plays on. */
  teamDates: Map<number, Set<string>>;
  /** When the feed was generated (its own `meta.time`, ISO); set by the loader. */
  updatedAt?: string;
  /** Regulation totals of finished Cup group games (snapshot's `calendarkit.regulation`); set by the loader. */
  regulation?: RegulationTotals;
}

export function isShown(g: ScheduleGame): boolean {
  return SHOWN_GAME_TYPES.has(g.gameType);
}

const tipSortKey = (g: ScheduleGame) => (g.startTimeUtc ? Date.parse(g.startTimeUtc) : Number.MAX_SAFE_INTEGER);

export function buildCalendarData(schedule: Schedule): CalendarData {
  const games = schedule.games
    .filter(isShown)
    .sort((a, b) => a.dateEt.localeCompare(b.dateEt) || tipSortKey(a) - tipSortKey(b) || a.gameId.localeCompare(b.gameId));
  const byDate = new Map<string, ScheduleGame[]>();
  const teamDates = new Map<number, Set<string>>();
  for (const g of games) {
    const list = byDate.get(g.dateEt) ?? [];
    list.push(g);
    byDate.set(g.dateEt, list);
    for (const id of [g.homeTeam.teamId, g.awayTeam.teamId]) {
      if (!id) continue;
      const set = teamDates.get(id) ?? new Set<string>();
      set.add(g.dateEt);
      teamDates.set(id, set);
    }
  }
  return { seasonYear: schedule.seasonYear, games, dates: [...byDate.keys()], byDate, teamDates };
}

export const teamGames = (data: CalendarData, teamId: number) =>
  data.games.filter((g) => g.homeTeam.teamId === teamId || g.awayTeam.teamId === teamId);

// ---------------------------------------------------------------- calendar-date helpers (no time zone involved)

/** "YYYY-MM-DD" + n days. Pure calendar arithmetic in UTC, so the local time zone can't shift it. */
export function addDays(date: string, n: number): string {
  const [y, m, d] = date.split('-').map(Number) as [number, number, number];
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}

export function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);
}

/** 0 = Sunday … 6 = Saturday, for a calendar date. */
export const weekday = (date: string) => new Date(`${date}T00:00:00Z`).getUTCDay();

/** "YYYY-MM" of a date. */
export const monthOf = (date: string) => date.slice(0, 7);

export function addMonths(month: string, n: number): string {
  const [y, m] = month.split('-').map(Number) as [number, number];
  return new Date(Date.UTC(y, m - 1 + n, 1)).toISOString().slice(0, 7);
}

/** Months from the first to the last game date, inclusive. */
export function seasonMonths(data: CalendarData): string[] {
  const first = data.dates[0];
  const last = data.dates.at(-1);
  if (!first || !last) return [];
  const out: string[] = [];
  for (let m = monthOf(first); m <= monthOf(last); m = addMonths(m, 1)) out.push(m);
  return out;
}

/** Calendar cells for a month grid: leading/trailing nulls so weeks start on Sunday. */
export function monthCells(month: string): (string | null)[] {
  const first = `${month}-01`;
  const days = daysBetween(first, `${addMonths(month, 1)}-01`);
  const cells: (string | null)[] = Array.from({ length: weekday(first) }, () => null);
  for (let i = 0; i < days; i++) cells.push(addDays(first, i));
  while (cells.length % 7) cells.push(null);
  return cells;
}

/**
 * Every box of a month grid filled (CK-77): the same weeks as monthCells, the boxes before the 1st and after the last
 * day holding the days of the months next door.
 */
export function monthGridDays(month: string): string[] {
  const cells = monthCells(month);
  const first = `${month}-01`;
  const lead = weekday(first);
  return cells.map((_, i) => addDays(first, i - lead));
}

/** The 7 dates (Sunday–Saturday) of the week containing `date`. */
export const weekOf = (date: string) => Array.from({ length: 7 }, (_, i) => addDays(date, i - weekday(date)));

// ---------------------------------------------------------------- times (local time zone of the browser)

const formatters = new Map<string, Intl.DateTimeFormat>();
/**
 * A shared Intl.DateTimeFormat per locale + options. Building one is costly: building them per call was half the CPU
 * while scrolling the League List (profiled 2026-10-24, headed Chrome). Formatting with a shared one is cheap.
 */
export function dateFormat(locale: string, opts: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
  const key = `${locale}|${JSON.stringify(opts)}`;
  let f = formatters.get(key);
  if (!f) formatters.set(key, (f = new Intl.DateTimeFormat(locale, opts)));
  return f;
}

/** Calendar date of an instant in a time zone (undefined = the runtime's local zone). */
export function localDate(ms: number, timeZone?: string): string {
  return dateFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(ms);
}

/** The hour (local) at which "today" turns over: NBA nights end long after midnight, so until then it is still last night. */
export const DAY_TURNS_AT = 6;

/**
 * "Today" everywhere in the app (today's cell, the day a fresh visit opens on, the Today buttons, the Slate's day, the
 * gauntlet's new Slate widget): the local date, except that before DAY_TURNS_AT (06:00) it is still yesterday.
 */
export function nbaToday(ms: number, timeZone?: string): string {
  const parts = dateFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23' }).formatToParts(ms);
  const part = (t: Intl.DateTimeFormatPartTypes) => parts.find((p) => p.type === t)!.value;
  const date = `${part('year')}-${part('month')}-${part('day')}`;
  return Number(part('hour')) < DAY_TURNS_AT ? addDays(date, -1) : date;
}

const WEEKDAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTH = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export interface Tipoff {
  tbd: boolean;
  /** "19:30", or "TBD". */
  time: string;
  /** Local calendar day of tip-off minus the game's NBA (ET) date: usually 0, +1 for late games east of ET. */
  dayOffset: number;
  /** The full local date and time, for the time's hover: "Mon Dec 21, 00:30" (CK-136); "TBD". */
  full: string;
  /** For tooltips and labels that already say the NBA date: `time`, or `full` when tip-off is on another local day. */
  label: string;
}

/** Tip-off in the local time zone, from the real UTC start (never the ET strings). */
export function tipoff(g: ScheduleGame, timeZone?: string): Tipoff {
  if (!g.startTimeUtc) return { tbd: true, time: 'TBD', dayOffset: 0, full: 'TBD', label: 'TBD' };
  const ms = Date.parse(g.startTimeUtc);
  const time = dateFormat('en-GB', { timeZone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(ms);
  const local = localDate(ms, timeZone);
  const dayOffset = daysBetween(g.dateEt, local);
  const full = `${WEEKDAY[weekday(local)]} ${MONTH[Number(local.slice(5, 7)) - 1]} ${Number(local.slice(8))}, ${time}`;
  return { tbd: false, time, dayOffset, full, label: dayOffset ? full : time };
}

/**
 * When a game is assumed over: tip-off + 3 h. A game whose time is still TBD has no tip-off; it counts as over
 * at 12:00 UTC the day after its game date (the morning after, US time).
 */
export function gameOverAt(g: ScheduleGame): number {
  if (g.startTimeUtc) return Date.parse(g.startTimeUtc) + GAME_LENGTH_MS;
  return Date.parse(`${addDays(g.dateEt, 1)}T12:00:00Z`);
}

export const isOver = (g: ScheduleGame, now: number) => gameOverAt(g) < now;

/**
 * Default day for the league view: the earliest game date that still has a game not over yet (so at 1 am the
 * previous night's games stay up until they finish). After the season's last game: the last game date.
 */
export function defaultDay(data: CalendarData, now: number): string | undefined {
  for (const date of data.dates) {
    if (data.byDate.get(date)!.some((g) => !isOver(g, now))) return date;
  }
  return data.dates.at(-1);
}

// ---------------------------------------------------------------- per-game facts for the card

/** The team also plays on the previous calendar day (game dates are ET). */
export function isBackToBack(data: CalendarData, teamId: number, date: string): boolean {
  return !!teamId && !!data.teamDates.get(teamId)?.has(addDays(date, -1));
}

/**
 * A team's rest days: every calendar day between its first and last game with no game of the team (ET game dates,
 * same rule as back-to-backs). Always from all its games, never a filter (a filter would invent rest days).
 */
export function teamRestDays(data: CalendarData, teamId: number): string[] {
  const dates = data.teamDates.get(teamId);
  if (!dates?.size) return [];
  const sorted = [...dates].sort();
  const out: string[] = [];
  for (let d = sorted[0]!; d < sorted.at(-1)!; d = addDays(d, 1)) if (!dates.has(d)) out.push(d);
  return out;
}

/**
 * NBA TV is in the feed's nationalBroadcasters, but NBA.com's "National broadcasters" filter leaves its games out
 * (it's the league's own channel, "Watch with League Pass"), so it isn't national TV here.
 */
const NOT_NATIONAL = new Set(['NBA TV']);

/** US national TV broadcaster names (feed field broadcasters.nationalBroadcasters minus NBA TV), de-duplicated, feed order. */
export function nationalTv(g: ScheduleGame): string[] {
  const names = (g.broadcasters?.nationalBroadcasters ?? [])
    .map((b) => String(b.broadcasterDisplay ?? '').trim())
    .filter((n) => n && !NOT_NATIONAL.has(n));
  return [...new Set(names)];
}

export const hasNationalTv = (g: ScheduleGame) => nationalTv(g).length > 0;

const PLAYOFF_ROUNDS: Record<string, { short: string; long: string }> = {
  '1': { short: 'R1', long: 'First Round' },
  '2': { short: 'R2', long: 'Conf. Semifinals' },
  '3': { short: 'CF', long: 'Conf. Finals' },
  '4': { short: 'Finals', long: 'NBA Finals' },
};

/**
 * Playoff round from the gameId (004 YY 00 R S G: R = round). The shared module doesn't expose this yet;
 * requested in PROJECT.md. Undefined for non-playoff games or an unexpected ID.
 */
export function playoffRound(g: ScheduleGame): { round: number; short: string; long: string } | undefined {
  if (g.gameType !== 'playoffs') return undefined;
  const r = g.gameId.charAt(7);
  const names = PLAYOFF_ROUNDS[r];
  return names && { round: Number(r), ...names };
}

export type Marker = { kind: 'cup' | 'cup-final' | 'play-in' | 'playoffs'; short: string; long: string };

/**
 * A marker as the Slate card's chips show it: its strip is 68 px wide, two lines, so a Cup knockout round is "QF" /
 * "SF" there (gold, the Cup's colour; "NBA Cup Quarterfinal" in its tooltip) — "Cup QF" beside "TV" would make a
 * third line, below the team rows.
 */
export const slateMarkerText = (m: Marker) => (m.kind === 'cup' ? m.short.replace(/^Cup (QF|SF)$/, '$1') : m.short);

/** Competition markers for a game: NBA Cup (group/knockout/final), Play-In, Playoffs with round. */
export function markers(g: ScheduleGame): Marker[] {
  const out: Marker[] = [];
  if (g.gameType === 'cup-final') out.push({ kind: 'cup-final', short: 'Cup Final', long: 'NBA Cup Final' });
  else if (g.isCupKnockout) {
    const sub = g.gameSubLabel?.trim();
    const short = /quarter/i.test(sub) ? 'Cup QF' : /semi/i.test(sub) ? 'Cup SF' : 'Cup';
    out.push({ kind: 'cup', short, long: sub ? `NBA Cup ${sub}` : 'NBA Cup' });
  } else if (g.isCupGroupGame) out.push({ kind: 'cup', short: 'Cup', long: 'NBA Cup' }); // the group shows only inside the Cup section (cupTag)
  if (g.gameType === 'play-in') out.push({ kind: 'play-in', short: 'Play-In', long: 'Play-In Tournament' });
  if (g.gameType === 'playoffs') {
    const r = playoffRound(g);
    out.push({ kind: 'playoffs', short: r?.short ?? 'Playoffs', long: r ? `Playoffs · ${r.long}` : 'Playoffs' });
  }
  return out;
}

/** NBA Cup rounds (the Cup schedule): group play, quarterfinals, semifinals, the Final. */
export type CupRound = 'group' | 'qf' | 'sf' | 'final';

/** A Cup game's round from the feed's own fields; undefined for every other game. "Semifinal" is checked before "final". */
export function cupRound(g: ScheduleGame): CupRound | undefined {
  if (g.isCupGroupGame) return 'group';
  if (g.gameType === 'cup-final') return 'final';
  if (!g.isCupKnockout) return undefined;
  const sub = g.gameSubLabel ?? '';
  return /quarter/i.test(sub) ? 'qf' : /semi/i.test(sub) ? 'sf' : 'final';
}

/**
 * The Cup schedule's tag for a game: the group ("West A", from the feed's "West Group A") for group games, the round
 * ("Quarterfinal", "Semifinal", "Final") for knockout games; `withRound` puts the round before the group ("Group play ·
 * West A", the Cup Team list). Undefined for a game that isn't a Cup game.
 */
export function cupTag(g: ScheduleGame, withRound = false): string | undefined {
  const r = cupRound(g);
  if (r === 'group') {
    const group = (g.gameSubLabel ?? '').replace(/\s+Group\s+/i, ' ').trim();
    return withRound ? (group ? `Group play · ${group}` : 'Group play') : group || 'Group play';
  }
  return r && { qf: 'Quarterfinal', sf: 'Semifinal', final: 'Final' }[r];
}

/** Team label for display: tricode, or "TBD" while the team isn't decided. */
export const teamLabel = (t: ScheduleGame['homeTeam']) => (t.teamId && t.teamTricode ? t.teamTricode : 'TBD');

/** From one team's point of view: the team itself, opponent and home/away. Undefined if the team isn't in the game. */
export function perspective(g: ScheduleGame, teamId: number): { home: boolean; team: ScheduleGame['homeTeam']; opponent: ScheduleGame['homeTeam'] } | undefined {
  if (g.homeTeam.teamId === teamId) return { home: true, team: g.homeTeam, opponent: g.awayTeam };
  if (g.awayTeam.teamId === teamId) return { home: false, team: g.awayTeam, opponent: g.homeTeam };
  return undefined;
}

/** "BKN @ LAL", away team first (CK-135: never "vs"); "BKN N LAL" on a neutral court (CK-69: the slate's atMark rule). */
export const matchupText = (g: ScheduleGame) => `${teamLabel(g.awayTeam)} ${g.isNeutral ? 'N' : '@'} ${teamLabel(g.homeTeam)}`;

/** The opponent from one team's side where both teams don't fit: "BKN" at home, "@ LAL" away, "N LAL" on a neutral court. */
export const oppLabel = (g: ScheduleGame, teamId: number) => {
  const p = perspective(g, teamId)!;
  return `${g.isNeutral ? 'N ' : p.home ? '' : '@ '}${teamLabel(p.opponent)}`;
};

// ---------------------------------------------------------------- back-to-back pairs (team views)

export type B2BCode = 'HH' | 'HA' | 'AH' | 'AA';

/** One team's back-to-back: night 1 and night 2 on consecutive calendar days (ET game dates). */
export interface B2BPair {
  teamId: number;
  first: ScheduleGame;
  second: ScheduleGame;
  /** Home/away of night 1, then night 2. */
  code: B2BCode;
  /** Arena cities from the feed (`arenaCity`); empty when the feed has none. */
  fromCity: string;
  toCity: string;
  /** The team changes metro area between the nights (arena cities via metroOf); false if either city is missing. */
  travels: boolean;
  /** "Back-to-back: BKN @ BOS (home) → BOS @ LAL (away) · travels Boston → Los Angeles" */
  tip: string;
}

/** Every back-to-back of a team, in date order (from all its games, regardless of any filter). */
export function teamB2BPairs(data: CalendarData, teamId: number): B2BPair[] {
  const games = teamGames(data, teamId);
  const out: B2BPair[] = [];
  for (let i = 1; i < games.length; i++) {
    const first = games[i - 1]!;
    const second = games[i]!;
    if (daysBetween(first.dateEt, second.dateEt) !== 1) continue;
    const h1 = first.homeTeam.teamId === teamId;
    const h2 = second.homeTeam.teamId === teamId;
    const fromCity = String(first.arenaCity ?? '').trim();
    const toCity = String(second.arenaCity ?? '').trim();
    const travels = !!fromCity && !!toCity && metroOf(fromCity) !== metroOf(toCity);
    const where = (home: boolean) => (home ? 'home' : 'away');
    const tip = `Back-to-back: ${matchupText(first)} (${where(h1)}) → ${matchupText(second)} (${where(h2)})${travels ? ` · travels ${fromCity} → ${toCity}` : ''}`;
    out.push({ teamId, first, second, code: `${h1 ? 'H' : 'A'}${h2 ? 'H' : 'A'}` as B2BCode, fromCity, toCity, travels, tip });
  }
  return out;
}

/**
 * The opponent's side when it plays the 2nd night of a back-to-back in this game: tooltip
 * "CHI on 2nd night of a back-to-back · played CHI @ MIA yesterday". Undefined otherwise (incl. its 1st night).
 */
export function opponentSecondNight(data: CalendarData, g: ScheduleGame, teamId: number): string | undefined {
  const opp = perspective(g, teamId)?.opponent;
  if (!opp?.teamId || !isBackToBack(data, opp.teamId, g.dateEt)) return undefined;
  const yesterday = addDays(g.dateEt, -1);
  const prev = data.byDate.get(yesterday)?.find((x) => x.homeTeam.teamId === opp.teamId || x.awayTeam.teamId === opp.teamId);
  return `${teamLabel(opp)} on 2nd night of a back-to-back${prev ? ` · played ${matchupText(prev)} yesterday` : ''}`;
}

/** Number of shown games per date (for the month navigator), optionally TV games only. */
export function countsByDate(data: CalendarData, tvOnly = false): Map<string, number> {
  const out = new Map<string, number>();
  for (const [date, games] of data.byDate) {
    const n = tvOnly ? games.filter(hasNationalTv).length : games.length;
    if (n) out.set(date, n);
  }
  return out;
}

// ---------------------------------------------------------------- season line (team list): game number, record, score

/** Final score from one team's side; undefined until the game is final. */
export function finalScore(g: ScheduleGame, teamId: number): { score: number; oppScore: number; win: boolean } | undefined {
  const p = perspective(g, teamId);
  if (!p || g.status !== 'final') return undefined;
  const score = Number(p.team.score);
  const oppScore = Number(p.opponent.score);
  return { score, oppScore, win: score > oppScore };
}

/**
 * "OT", "2OT", "3OT" from a final status text, or undefined for "Final" and anything else. The feed has written
 * multiple overtimes both ways — "Final/2OT" and "Final/OT2" — so both are read; one overtime is "Final/OT".
 */
export function overtimeOf(statusText: string): string | undefined {
  const m = /^Final\s*\/\s*(?:(\d+)\s*OT|OT\s*(\d+)?)$/i.exec(statusText.trim());
  if (!m) return undefined;
  const n = Number(m[1] ?? m[2] ?? 1);
  return n > 1 ? `${n}OT` : 'OT';
}

/** "OT", "2OT", "3OT" for a final game decided in overtime (see overtimeOf); else undefined. */
export function overtime(g: ScheduleGame): string | undefined {
  if (g.status !== 'final') return undefined;
  return overtimeOf(g.statusText);
}

/** The status text as the app writes it: "Final", "Final/OT", "Final/2OT" (whichever way the feed wrote it). */
export const finalStatusText = (statusText: string) => {
  const ot = overtimeOf(statusText);
  return ot ? `Final/${ot}` : statusText || 'Final';
};

export interface SeasonLine {
  /** Regular-season game number (1–82); undefined for the Cup Final, play-in and playoff games. */
  game?: number;
  /**
   * Regular-season record: after the game once it is final (its own result counted), else going into it (= the team's
   * current record for its next game). Undefined while an earlier regular-season game isn't final.
   */
  record?: { wins: number; losses: number };
  /** Win/loss streak with the same rule (a final win after a loss: W1); undefined before the first result or with the record. */
  streak?: { kind: 'W' | 'L'; n: number };
  /** The game is final and record / streak include it (else the line is "going in"). */
  after?: boolean;
}

/**
 * A team's regular-season game numbers and its record and streak in each game, counted from the final scores (the Cup
 * Final doesn't count, as in the standings): after the game when it is final, going in when it isn't.
 * Both are known up to the first game not yet final, inclusive.
 */
export type TeamRecord = NonNullable<SeasonLine['record']>;
const recordsCache = new WeakMap<CalendarData, Map<string, Map<number, TeamRecord>>>();

/**
 * Every game's records (after it once final, else going in), for both teams (gameId → teamId → W-L): the Team List season line's rule (teamSeason)
 * for all 30 teams. Computed once per data set (League List rows read it while scrolling).
 */
export function leagueRecords(data: CalendarData): Map<string, Map<number, TeamRecord>> {
  let out = recordsCache.get(data);
  if (out) return out;
  out = new Map();
  for (const teamId of data.teamDates.keys()) {
    for (const [gameId, line] of teamSeason(data, teamId)) {
      if (!line.record) continue;
      let m = out.get(gameId);
      if (!m) out.set(gameId, (m = new Map()));
      m.set(teamId, line.record);
    }
  }
  recordsCache.set(data, out);
  return out;
}

const linesCache = new WeakMap<CalendarData, Map<string, Map<number, SeasonLine>>>();

/**
 * Every game's season line for both teams (gameId → teamId → line) — teamSeason for all 30
 * teams, so a game's record and streak are as of that game (only the games final before it). Once per data set.
 */
export function leagueSeasonLines(data: CalendarData): Map<string, Map<number, SeasonLine>> {
  let out = linesCache.get(data);
  if (out) return out;
  out = new Map();
  for (const teamId of data.teamDates.keys()) {
    for (const [gameId, line] of teamSeason(data, teamId)) {
      let m = out.get(gameId);
      if (!m) out.set(gameId, (m = new Map()));
      m.set(teamId, line);
    }
  }
  linesCache.set(data, out);
  return out;
}

export function teamSeason(data: CalendarData, teamId: number): Map<string, SeasonLine> {
  const out = new Map<string, SeasonLine>();
  let n = 0;
  let rec: SeasonLine['record'] = { wins: 0, losses: 0 };
  let streak: SeasonLine['streak'];
  for (const g of teamGames(data, teamId)) {
    if (g.gameType !== 'regular') {
      out.set(g.gameId, {});
      continue;
    }
    // A final game's line includes its own result (no one-game lag); a game to come keeps the
    // line going in, which is the team's current record and streak for its next game
    const r = finalScore(g, teamId);
    if (rec && r) rec = { wins: rec.wins + (r.win ? 1 : 0), losses: rec.losses + (r.win ? 0 : 1) };
    if (r) {
      const kind = r.win ? 'W' : 'L';
      streak = streak?.kind === kind ? { kind, n: streak.n + 1 } : { kind, n: 1 };
    }
    out.set(g.gameId, { game: ++n, record: rec && { ...rec }, streak: rec && streak && { ...streak }, ...(r && rec ? { after: true } : {}) });
    // a game not final leaves every later record unknown (as before: known up to the first game not final, inclusive)
    if (!r) rec = undefined;
  }
  return out;
}
