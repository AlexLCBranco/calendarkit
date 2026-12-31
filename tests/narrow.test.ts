// CK-201: the steps at which the private site's pages give way to a smaller window, and a stretch's row cut in two.
import { describe, expect, it } from 'vitest';
import { cutRow } from '../src/components/TeamStretchView';
import { sizeClasses } from '../src/components/widget';

describe('smaller windows (CK-201)', () => {
  it('the root says how small the window is: his two screens, half of each, a phone', () => {
    expect([1888, 1248, 928, 608, 390].map(sizeClasses)).toEqual(['', ' ck-w-small', ' ck-w-small ck-w-half', ' ck-w-small ck-w-half ck-w-slim', '']);
  });

  it('a long row of days goes on in the next, about half in each, nothing lost and in order', () => {
    const row = [0, 1, 0, 1, 0, 1, 1].map((game, i) => ({ i, game: game || undefined }));
    const cut = cutRow(row, 10);
    expect(cut.flat()).toEqual(row);
    expect(cut.map((r) => r.length)).toEqual([4, 3]);
    expect(cutRow(row, 11)).toEqual([row]);
    for (const r of cutRow(row, 6)) expect(r.reduce((n, it) => n + (it.game ? 2 : 1), 0)).toBeLessThanOrEqual(6);
  });
});
