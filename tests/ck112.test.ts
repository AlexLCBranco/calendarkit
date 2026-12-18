// CK-112: the Watch box's parts — both halves and all four quarters, one at a time, only beside a planned watch.
import { describe, expect, it } from 'vitest';
import { markIcons, markWords, normalizeMarks, toggleMark, wholeGame } from '../src/slate/marks';
import { watchMark } from '../src/components/WatchMark';

const NEW = [
  ['part-1h', '1H'],
  ['part-1q', '1Q'],
  ['part-2q', '2Q'],
  ['part-3q', '3Q'],
] as const;

describe('CK-112 parts', () => {
  it.each(NEW)('%s sets beside a planned watch, shows its letters and words, and clears', (id, letters) => {
    expect(toggleMark([], id)).toEqual([]);
    expect(toggleMark(['watched-live'], id)).toEqual(['watched-live']);
    const m = toggleMark(['will-live'], id);
    expect(m).toEqual(['will-live', id]);
    expect(markIcons(m)[0]).toMatchObject({ kind: 'eyes', letters });
    expect(markWords(m)).toBe(`Will watch live · ${letters} only`);
    expect(watchMark(m)?.label).toBe(`Will watch live · ${letters} only`);
    expect(toggleMark(m, id)).toEqual(['will-live']);
    expect(wholeGame(m)).toEqual(['will-live']);
  });
  it('a part replaces another part', () => {
    let m = toggleMark(['will-rec'], 'part-2h');
    m = toggleMark(m, 'part-3q');
    expect(m).toEqual(['will-rec', 'part-3q']);
    m = toggleMark(m, 'part-1h');
    expect(m).toEqual(['will-rec', 'part-1h']);
    expect(toggleMark(m, 'part-4q')).toEqual(['will-rec', 'part-4q']);
  });
  it('marks stored before still read', () => {
    expect(normalizeMarks(['will-live', 'part-2h'])).toEqual(['will-live', 'part-2h']);
    expect(normalizeMarks(['will-rec', 'part-4q', 'one-bet'])).toEqual(['will-rec', 'part-4q', 'one-bet']);
    expect(markWords(['will-live', 'part-3q'])).toBe('Will watch live · 3Q only');
  });
});
