// CK-91: the Slate's marks column widths and the watch mark shown on the calendars and lists.
import { describe, expect, it } from 'vitest';
import { SLATE_MARK_COL, slateCardWidth, slateInfoColumns, slateMarkColExtra } from '../src/slate/layout';
import { watchMark } from '../src/components/WatchMark';

describe('marks column (notes hidden, the site Slate)', () => {
  it('adds the column and its gap to every card, under 60 px, nothing by default', () => {
    expect(SLATE_MARK_COL).toBeLessThan(60);
    expect(slateMarkColExtra(false)).toBe(0);
    for (const cup of [0, 1, 2, 3] as const) {
      expect(slateCardWidth(cup)).toBe(slateCardWidth(cup, false));
      expect(slateCardWidth(cup, true) - slateCardWidth(cup)).toBe(slateMarkColExtra(true));
    }
    expect(slateCardWidth()).toBe(509);
  });
  it('keeps 3 columns in the 1920 page and 2 in the 1280 page (their Slate widths), Cup nights as before', () => {
    expect(slateInfoColumns(1840, 0, true)).toBe(3);
    expect(slateInfoColumns(1233, 0, true)).toBe(2);
    for (const cup of [1, 2, 3] as const) {
      expect(slateInfoColumns(1840, cup, true)).toBe(slateInfoColumns(1840, cup));
      expect(slateInfoColumns(1233, cup, true)).toBe(slateInfoColumns(1233, cup));
    }
  });
});

describe('watchMark', () => {
  it('is the watch state only, with the part in words', () => {
    expect(watchMark(undefined)).toBeUndefined();
    expect(watchMark([])).toBeUndefined();
    expect(watchMark(['stay-away', 'one-bet'])).toBeUndefined();
    expect(watchMark(['watched-live'])).toEqual({ watched: true, recorded: false, label: 'Watched live' });
    expect(watchMark(['will-rec', 'part-4q', 'stay-away'])).toEqual({ watched: false, recorded: true, label: 'Will watch recorded · 4Q only' });
    expect(watchMark(['watched-rec', 'one-bet'])).toEqual({ watched: true, recorded: true, label: 'Watched recorded' });
  });
});
