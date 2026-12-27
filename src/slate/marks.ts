// A game's marks on the Slate: watch it (planned or watched, live, recorded or live highlights, the whole game or a half / quarter),
// stay away from it, the one bet on it. Saved with the game's note (notes.ts, `marks`), so they follow the game
// wherever its note goes. MARKS is the one list: a mark is added or renamed here and nowhere else.

import { PRIVATE_SITE } from '../gate';

/** A group's marks exclude each other (one watch state, one part); the menu shows the groups in this order. */
export type MarkGroup = 'watch' | 'part' | 'away' | 'bet';

export interface MarkDef {
  id: string;
  group: MarkGroup;
  /** The menu's words and the hover text's. */
  label: string;
  /** watch: watched (filled with a tick) rather than planned (open, outlined); recorded (a small dot) rather than live */
  watched?: boolean;
  recorded?: boolean;
  /** watch: live highlights — the game is on, you look up now and then (CK-113; half-closed eyes, live colour) */
  highlights?: boolean;
  /** what the mark means in plain words, added to the hover */
  tip?: string;
  /** part: the letters drawn on the eyes */
  letters?: string;
}

/** CK-113: what live highlights means, in the hover. */
export const HIGHLIGHTS_TIP = 'Live highlights: the game is on, you look up now and then';

export const MARKS: readonly MarkDef[] = [
  { id: 'will-live', group: 'watch', label: 'Will watch live' },
  { id: 'will-rec', group: 'watch', label: 'Will watch recorded', recorded: true },
  { id: 'watched-live', group: 'watch', label: 'Watched live', watched: true },
  { id: 'watched-rec', group: 'watch', label: 'Watched recorded', watched: true, recorded: true },
  { id: 'will-hl', group: 'watch', label: 'Will watch live highlights', highlights: true, tip: HIGHLIGHTS_TIP },
  { id: 'watched-hl', group: 'watch', label: 'Watched live highlights', watched: true, highlights: true, tip: HIGHLIGHTS_TIP },
  // the parts: the halves (the menu's first row, after Whole game), then the quarters (its second row), CK-112
  { id: 'part-1h', group: 'part', label: '1H only', letters: '1H' },
  { id: 'part-2h', group: 'part', label: '2H only', letters: '2H' },
  { id: 'part-1q', group: 'part', label: '1Q only', letters: '1Q' },
  { id: 'part-2q', group: 'part', label: '2Q only', letters: '2Q' },
  { id: 'part-3q', group: 'part', label: '3Q only', letters: '3Q' },
  { id: 'part-4q', group: 'part', label: '4Q only', letters: '4Q' },
  // @site slate-marks private: The "stay away" and "the one bet" marks on games
  ...(PRIVATE_SITE /* @site slate-marks */ ? [{ id: 'stay-away', group: 'away', label: 'Stay away' } as const, { id: 'one-bet', group: 'bet', label: 'The one bet' } as const] : []),
];
/** The part choice's first button: no part mark. */
export const WHOLE_GAME = 'Whole game';

const BY_ID = new Map(MARKS.map((m) => [m.id, m]));
export const markDef = (id: string) => BY_ID.get(id);

/** The known marks of a stored list, in MARKS order, one per group, a part only beside a planned watch. */
export function normalizeMarks(marks: readonly string[] | undefined): string[] {
  if (!marks?.length) return [];
  const seen = new Set<MarkGroup>();
  const out: MarkDef[] = [];
  for (const m of MARKS) {
    if (!marks.includes(m.id) || seen.has(m.group)) continue;
    seen.add(m.group);
    out.push(m);
  }
  const watch = out.find((m) => m.group === 'watch');
  return out.filter((m) => m.group !== 'part' || (watch && !watch.watched)).map((m) => m.id);
}

/** Can the part (a half / a quarter) be chosen: only beside a planned watch. */
export const partAllowed = (marks: readonly string[]) => marks.some((id) => { const m = BY_ID.get(id); return m?.group === 'watch' && !m.watched; });

/** One click on a mark in the menu: sets it (replacing its group's other mark) or, when set, clears it. Clearing the
    watch, or turning it into a watched one, clears the part too. */
export function toggleMark(marks: readonly string[] | undefined, id: string): string[] {
  const m = BY_ID.get(id);
  const cur = normalizeMarks(marks);
  if (!m) return cur;
  if (cur.includes(id)) return normalizeMarks(cur.filter((x) => x !== id));
  if (m.group === 'part' && !partAllowed(cur)) return cur;
  return normalizeMarks([...cur.filter((x) => BY_ID.get(x)?.group !== m.group), id]);
}

/** The menu's "Whole game": clears the part. */
export const wholeGame = (marks: readonly string[] | undefined) => normalizeMarks(marks).filter((x) => BY_ID.get(x)?.group !== 'part');

/** The marks in words, for the hover: "Will watch live · 2H only · Stay away" ('' with none). */
export const markWords = (marks: readonly string[] | undefined) => normalizeMarks(marks).map((id) => BY_ID.get(id)!.label).join(' · ');

/** The hover: the marks in words, then what a mark with a tip means on its own line (CK-113). */
export function markTitle(marks: readonly string[] | undefined): string {
  const ids = normalizeMarks(marks);
  const tips = ids.map((id) => BY_ID.get(id)!.tip).filter(Boolean);
  return [markWords(ids), ...tips].filter(Boolean).join('\n');
}

/** One icon of the spot: the eyes (watch, with the part's letters on them), the crossed circle, the target. */
export type MarkIcon = { kind: 'eyes'; watched: boolean; recorded: boolean; highlights?: boolean; letters?: string } | { kind: 'away' } | { kind: 'bet' } | { kind: 'more'; n: number };

/** The set marks as icons, in MARKS order (the part is drawn on the eyes, not as an icon of its own). */
export function markIcons(marks: readonly string[] | undefined): MarkIcon[] {
  const cur = normalizeMarks(marks).map((id) => BY_ID.get(id)!);
  const part = cur.find((m) => m.group === 'part');
  const out: MarkIcon[] = [];
  for (const m of cur) {
    if (m.group === 'watch') out.push({ kind: 'eyes', watched: !!m.watched, recorded: !!m.recorded, ...(m.highlights ? { highlights: true } : {}), letters: part?.letters });
    else if (m.group === 'away') out.push({ kind: 'away' });
    else if (m.group === 'bet') out.push({ kind: 'bet' });
  }
  return out;
}

/** The spot holds at most MARKS_SHOWN icons; with more, the last place says how many more ("+2"). */
export const MARKS_SHOWN = 3;
export function shownIcons(icons: readonly MarkIcon[], max = MARKS_SHOWN): MarkIcon[] {
  if (icons.length <= max) return [...icons];
  return [...icons.slice(0, max - 1), { kind: 'more', n: icons.length - (max - 1) }];
}

/** The Slate's counts and filters: games with a watch mark, stayed away from, the one bet. */
export const MARK_FILTERS: readonly { id: 'eyes' | 'away' | 'bet'; label: string; tip: string; group: MarkGroup }[] = [
  { id: 'eyes', label: 'eyes', tip: 'Games you will watch or watched', group: 'watch' },
  ...(PRIVATE_SITE /* @site slate-marks */ ? [{ id: 'away', label: 'stay away', tip: 'Games to stay away from', group: 'away' } as const, { id: 'bet', label: 'one bet', tip: 'The one bet', group: 'bet' } as const] : []),
];
export type MarkFilter = (typeof MARK_FILTERS)[number]['id'];

/** Does a game's marks pass a filter. */
export function passes(marks: readonly string[] | undefined, filter: MarkFilter): boolean {
  const g = MARK_FILTERS.find((f) => f.id === filter)!.group;
  return normalizeMarks(marks).some((id) => BY_ID.get(id)?.group === g);
}

/** How many of the games pass each filter. */
export function markCounts(games: readonly string[], marksOf: (gameId: string) => readonly string[] | undefined): Record<MarkFilter, number> {
  const out = { eyes: 0, away: 0, bet: 0 } as Record<MarkFilter, number>;
  for (const id of games) for (const f of MARK_FILTERS) if (passes(marksOf(id), f.id)) out[f.id]++;
  return out;
}
