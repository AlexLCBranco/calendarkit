// The Notes page's list (CK-107): every game with text in a note space, newest first, grouped by month, and the page's
// filters — a team (home or away), a month, one space, a search inside the texts. Pure: the page (NotesView.tsx) draws
// what these return. Notes on games the loaded schedule doesn't have (another season's) are left out: without the game
// there is no date, teams or day to open. A day's own note (CK-182) is an entry too, before its day's games.

import type { ScheduleGame } from '../shared/nba-schedule/parse';
import { isDayId, type GameNote, type NotesMap, type Slot } from '../slate/notes';
import { filledSlots } from '../slate/noteMarks';

export interface GameEntry {
  game: ScheduleGame;
  day?: undefined;
  note: GameNote;
}
/** A day's own note: its text is the note's first space. */
export interface DayEntry {
  game?: undefined;
  day: string;
  note: GameNote;
}
export type NoteEntry = GameEntry | DayEntry;

export const entryId = (e: NoteEntry) => (e.game ? e.game.gameId : e.day);
export const entryDate = (e: NoteEntry) => (e.game ? e.game.dateEt : e.day);

export interface NotesFilter {
  teamId?: number;
  /** "YYYY-MM" */
  month?: string;
  slot?: Slot;
  query?: string;
}

const tipMs = (g: ScheduleGame) => (g.startTimeUtc ? Date.parse(g.startTimeUtc) : 0);

/** The days and games with text in any space, newest first (day, then the day's own note, then tip-off, latest first). */
export function noteEntries(notes: NotesMap, games: readonly ScheduleGame[]): NoteEntry[] {
  const byId = new Map(games.map((g) => [g.gameId, g]));
  const days = new Set(games.map((g) => g.dateEt));
  const out: NoteEntry[] = [];
  for (const [id, note] of Object.entries(notes)) {
    if (isDayId(id)) {
      if (days.has(id) && filledSlots(note).length) out.push({ day: id, note });
      continue;
    }
    const game = byId.get(id);
    if (game && filledSlots(note).length) out.push({ game, note });
  }
  return out.sort((a, b) => {
    const day = entryDate(b).localeCompare(entryDate(a));
    if (day || !a.game || !b.game) return day || (a.game ? 1 : -1);
    return tipMs(b.game) - tipMs(a.game) || b.game.gameId.localeCompare(a.game.gameId);
  });
}

/** The months that have notes, newest first. */
export const noteMonths = (entries: readonly NoteEntry[]): string[] => [...new Set(entries.map((e) => entryDate(e).slice(0, 7)))];

/** "3 games", "2 nights", "3 games and 1 night": what a list or a file of notes holds. */
export function countText(games: number, nights: number): string {
  const of = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`;
  if (!nights) return of(games, 'game');
  return games ? `${of(games, 'game')} and ${of(nights, 'night')}` : of(nights, 'night');
}

/** The search as typed, trimmed; matched without regard to case. */
const needle = (query?: string) => query?.trim().toLowerCase() ?? '';

/** The spaces a block shows: the chosen space, else every space with text. */
export const shownSlots = (note: GameNote, slot?: Slot): Slot[] => (slot ? filledSlots(note).filter((s) => s === slot) : filledSlots(note));

/**
 * The entries that pass every filter set; a day's own note has no team and no PRE / LIVE / POST, so those two leave it
 * out. `keep`: a game (or day) whose text is being edited stays listed whatever its text
 * becomes, so the block under the caret never goes away mid-word.
 */
export function filterNotes(entries: readonly NoteEntry[], f: NotesFilter, keep?: string): NoteEntry[] {
  const q = needle(f.query);
  return entries.filter((e) => {
    if (entryId(e) === keep) return true;
    if (!e.game && (f.teamId !== undefined || f.slot)) return false;
    if (f.teamId !== undefined && e.game && e.game.homeTeam.teamId !== f.teamId && e.game.awayTeam.teamId !== f.teamId) return false;
    if (f.month && entryDate(e).slice(0, 7) !== f.month) return false;
    const slots = shownSlots(e.note, f.slot);
    if (!slots.length) return false;
    return !q || slots.some((s) => e.note[s].toLowerCase().includes(q));
  });
}

/** Consecutive entries of the same month, in the entries' order. */
export function groupByMonth(entries: readonly NoteEntry[]): { month: string; entries: NoteEntry[] }[] {
  const out: { month: string; entries: NoteEntry[] }[] = [];
  for (const e of entries) {
    const month = entryDate(e).slice(0, 7);
    const last = out.at(-1);
    if (last?.month === month) last.entries.push(e);
    else out.push({ month, entries: [e] });
  }
  return out;
}

/** `text` cut where the search matches (any case): the pieces in order, the matches marked. No search: the text whole. */
export function matchParts(text: string, query?: string): { text: string; hit: boolean }[] {
  const q = needle(query);
  if (!q) return [{ text, hit: false }];
  const low = text.toLowerCase();
  const out: { text: string; hit: boolean }[] = [];
  let at = 0;
  for (let i = low.indexOf(q); i >= 0; i = low.indexOf(q, i + q.length)) {
    if (i > at) out.push({ text: text.slice(at, i), hit: false });
    out.push({ text: text.slice(i, i + q.length), hit: true });
    at = i + q.length;
  }
  if (at < text.length) out.push({ text: text.slice(at), hit: false });
  return out;
}

/**
 * Styled pieces (a note's segments, each with its style) cut where the search matches across the whole text, so a
 * match spanning two styles is still marked whole; each piece keeps its own style.
 */
export function markHits<T>(pieces: readonly { text: string; data: T }[], query?: string): { text: string; data: T; hit: boolean }[] {
  const parts = matchParts(pieces.map((p) => p.text).join(''), query);
  const out: { text: string; data: T; hit: boolean }[] = [];
  let pi = 0;
  let po = 0; // offset inside pieces[pi]
  for (const part of parts) {
    let left = part.text.length;
    while (left > 0 && pi < pieces.length) {
      const p = pieces[pi]!;
      const take = Math.min(left, p.text.length - po);
      if (take > 0) out.push({ text: p.text.slice(po, po + take), data: p.data, hit: part.hit });
      left -= take;
      po += take;
      if (po >= p.text.length) {
        pi++;
        po = 0;
      }
    }
  }
  return out;
}
