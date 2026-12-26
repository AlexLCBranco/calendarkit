// @vitest-environment jsdom
// CK-182: a day's own note — in the store under its date, on disk under a key of its own (an older reader of the games'
// key must never meet a date in it), in the export file and the merge, and in the Notes page's list before its day's games.

import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { countText, entryId, filterNotes, noteEntries } from '../src/components/notesList';
import { createNotesStore, DAY_NOTES_KEY, EMPTY_NOTE, exportFile, mergeNotes, NOTES_KEY, parseExport, parseNotes, type NotesMap } from '../src/slate/notes';
import { game, TEAM } from './synthetic';

const DAY = '2026-12-25';
const GAME = '0022600001';
const night = (pre: string) => ({ ...EMPTY_NOTE, pre });
beforeEach(() => localStorage.clear());
afterEach(() => localStorage.clear());

describe('the store', () => {
  it('a day note and a game note are saved each under its own key; the games key keeps its format', () => {
    const s = createNotesStore();
    s.set(DAY, { pre: 'five games, all on TV' }, true);
    expect(localStorage.getItem(NOTES_KEY)).toBeNull();
    s.set(GAME, { pre: 'a game' }, true);
    expect(JSON.parse(localStorage.getItem(DAY_NOTES_KEY)!)).toEqual({ [DAY]: { text: 'five games, all on TV' } });
    expect(Object.keys(parseNotes(JSON.parse(localStorage.getItem(NOTES_KEY)!)))).toEqual([GAME]);
    expect(createNotesStore().get(DAY).pre).toBe('five games, all on TV');
    expect(createNotesStore().get('2026-12-26')).toBe(EMPTY_NOTE);
    // emptied: the key goes, the game's note stays
    s.set(DAY, { pre: '' }, true);
    expect(localStorage.getItem(DAY_NOTES_KEY)).toBeNull();
    expect(createNotesStore().get(GAME).pre).toBe('a game');
  });

  it('another tab: its save of one key changes only that kind of note', () => {
    const s = createNotesStore();
    const off = s.listen();
    s.set(DAY, { pre: 'ours' }, true);
    s.set(GAME, { pre: 'ours' }, true);
    const tab = (key: string | null, newValue: string | null) => window.dispatchEvent(new StorageEvent('storage', { key, newValue }));
    tab(DAY_NOTES_KEY, JSON.stringify({ [DAY]: { text: 'theirs' } }));
    expect([s.get(DAY).pre, s.get(GAME).pre]).toEqual(['theirs', 'ours']);
    tab(NOTES_KEY, null);
    expect([s.get(DAY).pre, s.get(GAME).pre]).toEqual(['theirs', '']);
    tab(DAY_NOTES_KEY, 'broken');
    expect(s.get(DAY).pre).toBe('theirs');
    tab(null, null);
    expect(s.get(DAY).pre).toBe('');
    off();
  });
});

describe('export, import, merge', () => {
  const ours: NotesMap = { [GAME]: { ...EMPTY_NOTE, post: 'g' }, [DAY]: { ...night('red words'), fmt: { pre: [['red', { c: 'red' }], ' words'] } } };

  it('the file has the days beside the games, and reads back the same; without a day note it is the old file', () => {
    const file = JSON.parse(exportFile(ours));
    expect(file.days).toEqual({ [DAY]: { text: 'red words', fmt: [['red', { c: 'red' }], ' words'] } });
    expect(Object.keys(file.notes)).toEqual([GAME]);
    expect(parseExport(exportFile(ours))).toEqual(ours);
    expect(JSON.parse(exportFile({ [GAME]: ours[GAME]! }))).not.toHaveProperty('days');
  });

  it('merge: theirs wins when ours is empty, and when it has text; an empty one keeps ours', () => {
    expect(mergeNotes({}, { [DAY]: night('theirs') })[DAY]!.pre).toBe('theirs');
    expect(mergeNotes({ [DAY]: night('ours') }, { [DAY]: night('theirs') })[DAY]!.pre).toBe('theirs');
    expect(mergeNotes({ [DAY]: night('ours') }, { [DAY]: night('') })[DAY]!.pre).toBe('ours');
    expect(mergeNotes({ [DAY]: night('ours') }, {})[DAY]!.pre).toBe('ours');
  });

  it('a file with a broken day is refused whole, with the reason', () => {
    expect(() => parseExport(JSON.stringify({ notes: {}, days: { friday: { text: 'x' } } }))).toThrow(/"friday" is not a day/);
    expect(() => parseExport(JSON.stringify({ notes: {}, days: { [DAY]: 'x' } }))).toThrow(/the note of 2026-12-25 is not/);
  });
});

describe('the Notes page list', () => {
  const early = game({ id: 'early', date: DAY, utc: '2026-12-25T17:00:00Z', home: TEAM.NYK, away: TEAM.BOS });
  const late = game({ id: 'late', date: DAY, utc: '2026-12-26T01:00:00Z', home: TEAM.LAL, away: TEAM.DEN });
  const before = game({ id: 'before', date: '2026-12-23', utc: '2026-12-24T00:00:00Z', home: TEAM.LAL, away: TEAM.MIA });
  const all = noteEntries({ early: night('a'), late: night('b'), before: night('c'), [DAY]: night('big night'), '2026-12-22': night('no such game day'), '2026-12-23': night('  ') }, [early, late, before]);
  const ids = (f: Parameters<typeof filterNotes>[1]) => filterNotes(all, f).map(entryId);

  it('the day note is under its day, before its games; blank ones and days the schedule lacks are left out', () => {
    expect(all.map(entryId)).toEqual([DAY, 'late', 'early', 'before']);
  });
  it('month and search find it; a team or a space leaves it out', () => {
    expect(ids({ month: '2026-12' })).toContain(DAY);
    expect(ids({ query: 'BIG' })).toEqual([DAY]);
    expect(ids({ teamId: TEAM.BOS })).toEqual(['early']);
    expect(ids({ slot: 'pre' })).not.toContain(DAY);
  });
  it('the count in words', () => {
    expect([countText(1, 0), countText(3, 1), countText(0, 2)]).toEqual(['1 game', '3 games and 1 night', '2 nights']);
  });
});
