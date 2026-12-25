// CK-181: a sideways drag on the Grid, in whole days and what is left over.
import { describe, expect, it } from 'vitest';
import { dragDays } from '../src/components/gridDrag';

describe('dragDays', () => {
  const all = [-60, 60] as const;
  it('right is earlier, left is later; the columns stand where the pointer took them', () => {
    expect(dragDays(0, 200, all)).toEqual({ shift: 0, offset: 0 });
    expect(dragDays(400, 200, all)).toEqual({ shift: -2, offset: 0 });
    expect(dragDays(-200, 200, all)).toEqual({ shift: 1, offset: 0 });
    expect(dragDays(90, 200, all)).toEqual({ shift: 0, offset: 90 });
    expect(dragDays(110, 200, all)).toEqual({ shift: -1, offset: -90 });
    expect(dragDays(-450, 200, all)).toEqual({ shift: 2, offset: -50 });
  });
  it('the season’s first and last day stop it', () => {
    expect(dragDays(5000, 200, [-3, 4])).toEqual({ shift: -3, offset: 0 });
    expect(dragDays(-5000, 200, [-3, 4])).toEqual({ shift: 4, offset: 0 });
    expect(dragDays(300, 200, [0, 4])).toEqual({ shift: 0, offset: 0 });
  });
});
