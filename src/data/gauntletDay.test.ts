// CK-76: the day entry a copied Cup table carries for the gauntlet: written and read back with one spelling.
import { describe, expect, it } from 'vitest';
import { GAUNTLET_DAY_TYPE, gauntletDayText, parseGauntletDay, readGauntletDay } from './gauntletDay';

describe('gauntlet day entry', () => {
  it('is a web custom format with the spec\'s JSON', () => {
    expect(GAUNTLET_DAY_TYPE).toBe('web application/x-gauntlet-day');
    expect(JSON.parse(gauntletDayText('2026-11-25', 'cup'))).toEqual({ gauntlet: 'day', v: 1, day: '2026-11-25', what: 'cup' });
  });
  it('reads back what it writes; anything else is no day', () => {
    expect(parseGauntletDay(gauntletDayText('2026-11-25', 'cup'))).toEqual({ gauntlet: 'day', v: 1, day: '2026-11-25', what: 'cup' });
    for (const bad of ['', 'not json', 'null', '{"gauntlet":"day","v":2,"day":"2026-11-25","what":"cup"}', '{"gauntlet":"day","v":1,"day":"Nov 25","what":"cup"}', '{"gauntlet":"x","v":1,"day":"2026-11-25","what":"cup"}'])
      expect(parseGauntletDay(bad), bad).toBeUndefined();
    expect(() => gauntletDayText('Nov 25', 'cup')).toThrow();
  });
  it('finds the entry among clipboard items', async () => {
    const item = (types: Record<string, string>) => ({ types: Object.keys(types), getType: async (t: string) => new Blob([types[t]!]) }) as unknown as ClipboardItem;
    expect(await readGauntletDay([item({ 'image/png': 'x' })])).toBeUndefined();
    expect(await readGauntletDay([item({ 'image/png': 'x', [GAUNTLET_DAY_TYPE]: gauntletDayText('2026-11-25', 'cup') })])).toMatchObject({ day: '2026-11-25', what: 'cup' });
  });
});
