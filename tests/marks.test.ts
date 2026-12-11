// CK-55: a game's marks — the states (one watch, a part only beside a planned watch, stay away, the one bet), the
// hover words, the spot's "+N" rule, the counts and the filter, and the marks saved with the game's note.

import { describe, expect, it } from 'vitest';
import { markCounts, markIcons, markWords, normalizeMarks, passes, shownIcons, toggleMark, wholeGame, type MarkIcon } from '../src/slate/marks';
import { createNotesStore, mergeNotes, NOTES_KEY, parseNotes } from '../src/slate/notes';

describe('mark states', () => {
  it('one watch at a time: a second watch replaces the first; a second click clears it', () => {
    let m = toggleMark([], 'will-live');
    expect(m).toEqual(['will-live']);
    m = toggleMark(m, 'watched-rec');
    expect(m).toEqual(['watched-rec']);
    expect(toggleMark(m, 'watched-rec')).toEqual([]);
  });
  it('the part only beside a planned watch; watching it or clearing the watch drops the part', () => {
    expect(toggleMark([], 'part-2h')).toEqual([]);
    expect(toggleMark(['watched-live'], 'part-2h')).toEqual(['watched-live']);
    let m = toggleMark(['will-rec'], 'part-2h');
    expect(m).toEqual(['will-rec', 'part-2h']);
    expect(toggleMark(m, 'part-4q')).toEqual(['will-rec', 'part-4q']);
    expect(wholeGame(m)).toEqual(['will-rec']);
    expect(toggleMark(m, 'watched-rec')).toEqual(['watched-rec']);
    m = toggleMark(m, 'will-rec');
    expect(m).toEqual([]);
  });
  it('stay away and the one bet sit beside a watch; order is the list\'s; unknown or doubled marks are dropped', () => {
    let m = toggleMark(toggleMark(toggleMark([], 'one-bet'), 'stay-away'), 'will-live');
    expect(m).toEqual(['will-live', 'stay-away', 'one-bet']);
    m = toggleMark(m, 'stay-away');
    expect(m).toEqual(['will-live', 'one-bet']);
    expect(normalizeMarks(['zzz', 'one-bet', 'will-live', 'watched-live', 'part-2h'])).toEqual(['will-live', 'part-2h', 'one-bet']);
  });
  it('hover words', () => {
    expect(markWords(['stay-away', 'part-2h', 'will-live'])).toBe('Will watch live · 2H only · Stay away');
    expect(markWords([])).toBe('');
  });
  it('icons: the part drawn on the eyes, not an icon of its own', () => {
    expect(markIcons(['will-rec', 'part-4q', 'stay-away', 'one-bet'])).toEqual([{ kind: 'eyes', watched: false, recorded: true, letters: '4Q' }, { kind: 'away' }, { kind: 'bet' }]);
  });
});

describe('the "+N" rule', () => {
  const eye: MarkIcon = { kind: 'eyes', watched: false, recorded: false };
  it('up to three icons as they are; with more, the third place says how many more', () => {
    expect(shownIcons([eye, { kind: 'away' }, { kind: 'bet' }])).toHaveLength(3);
    expect(shownIcons([eye, { kind: 'away' }, { kind: 'bet' }, { kind: 'bet' }])).toEqual([eye, { kind: 'away' }, { kind: 'more', n: 2 }]);
    expect(shownIcons([])).toEqual([]);
  });
});

describe('counts and filter', () => {
  const marks: Record<string, string[]> = { a: ['will-live', 'stay-away'], b: ['watched-rec'], c: ['one-bet'], d: [] };
  it('counts per filter', () => {
    expect(markCounts(['a', 'b', 'c', 'd'], (id) => marks[id])).toEqual({ eyes: 2, away: 1, bet: 1 });
  });
  it('the filter passes the games with that mark', () => {
    expect(['a', 'b', 'c', 'd'].filter((id) => passes(marks[id], 'eyes'))).toEqual(['a', 'b']);
    expect(['a', 'b', 'c', 'd'].filter((id) => passes(marks[id], 'bet'))).toEqual(['c']);
  });
});

describe('marks saved with the note', () => {
  const ID = '0022600123';
  const mem = () => {
    const m = new Map<string, string>();
    return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k), map: m } as unknown as Storage & { map: Map<string, string> };
  };
  it('stored, read back, and the entry goes when no text and no marks are left', () => {
    const s = mem();
    const store = createNotesStore(s, undefined);
    store.set(ID, { marks: ['one-bet'] }, true);
    expect(JSON.parse(s.getItem(NOTES_KEY)!)[ID].marks).toEqual(['one-bet']);
    expect(createNotesStore(s, undefined).get(ID).marks).toEqual(['one-bet']);
    store.set(ID, { marks: undefined }, true);
    expect(s.getItem(NOTES_KEY)).toBeNull();
  });
  it('old notes (no marks) still read; a bad marks field is refused; import keeps ours when the file has none', () => {
    expect(parseNotes({ [ID]: { pre: 'x', live: '', post: '', shown: 'pre' } })[ID]!.marks).toBeUndefined();
    expect(() => parseNotes({ [ID]: { pre: '', live: '', post: '', shown: 'pre', marks: 'one-bet' } })).toThrow();
    const ours = { [ID]: { pre: '', live: '', post: '', shown: 'pre' as const, marks: ['stay-away'] } };
    expect(mergeNotes(ours, { [ID]: { pre: 'hi', live: '', post: '', shown: 'pre' } })[ID]!.marks).toEqual(['stay-away']);
    expect(mergeNotes(ours, { [ID]: { pre: '', live: '', post: '', shown: 'pre', marks: ['one-bet'] } })[ID]!.marks).toEqual(['one-bet']);
  });
});
