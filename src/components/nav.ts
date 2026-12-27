// The shared layout's navigation (backlogkit's NAV_PATTERN.md), as plain data: the main sections (CK-48) and the
// "Go anywhere" search (entries and matching). The header only draws what these describe; the destinations fill in their
// own parts.

import { PRIVATE_SITE } from '../gate';
import type { Destination } from './calendarState';

/** CK-48: the header's main sections (top row, always all on screen): the Slate is its own section, not a Schedule view. */
export type Section = 'slate' | Exclude<Destination, 'matchup'>;
export const SECTIONS: [Section, string, string][] = [
  ['slate', 'Slate', PRIVATE_SITE /* @site slate-odds */ ? 'The night’s games as cards, with odds and notes' : 'The night’s games as cards, with notes'],
  ['schedule', 'Schedule', 'Every game: the whole league or one team, as a list or a calendar'],
  ['cup', 'Cup', PRIVATE_SITE /* @site cup-history */ ? 'The NBA Cup: groups, bracket, schedule, simulator and past Cups' : 'The NBA Cup: groups, bracket, schedule and simulator'],
  ['standings', 'Standings', 'Both conferences side by side'],
];

/** Lower case, accents dropped ("Montréal" finds "montreal"). */
export const fold = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

/** What "Go anywhere" shows before anything is typed (CK-133): "Try: …", each one finding something. */
export const SEARCH_EXAMPLES = ['celtics', 'standings', 'cup bracket', 'notes'];

/** A "Go anywhere" entry: what it says, what kind of place it is, extra words it is found by, and where it goes.
 * Among equal matches the lower rank comes first. */
export interface SearchEntry {
  label: string;
  kind: string;
  keys: string;
  go: () => void;
  rank: number;
}

export const entry = (label: string, kind: string, extra: string, go: () => void, rank: number): SearchEntry => ({ label, kind, keys: fold(`${label} ${kind} ${extra}`), go, rank });

/** A team's two entries (CK-133): each says which page it opens; the Calendar first. */
export const teamEntries = (name: string, words: string, open: (view: 'calendar' | 'list') => void): SearchEntry[] => [entry(`${name} · Calendar`, 'Team', words, () => open('calendar'), 1), entry(`${name} · List`, 'Team', words, () => open('list'), 2)];

/** The entries matching every word of `query` (any order, case and accents ignored), best first; none for an empty one. */
export function searchFind(entries: SearchEntry[], query: string, limit = 12): SearchEntry[] {
  const words = fold(query).split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const q = fold(query).trim();
  return entries
    .filter((e) => words.every((w) => e.keys.includes(w)))
    .map((e) => {
      const l = fold(e.label);
      return { e, s: (l === q ? 0 : l.startsWith(q) ? 1 : words.every((w) => l.includes(w)) ? 2 : 3) * 10 + e.rank };
    })
    .sort((a, b) => a.s - b.s || a.e.label.length - b.e.label.length)
    .slice(0, limit)
    .map((x) => x.e);
}
