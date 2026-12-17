import { describe, expect, it } from 'vitest';
import { MAP_H, MAP_W } from '../src/map/basemap';
import { SLATE_MAP_RATIO, slatePanelParts } from '../src/components/SlatePanel';

describe('CK-101 the Slate panel', () => {
  it('under 140 px nothing, under 170 px Spots only, else Spots and the map', () => {
    expect(slatePanelParts(0)).toBe(0);
    expect(slatePanelParts(139)).toBe(0);
    expect(slatePanelParts(140)).toBe(1);
    expect(slatePanelParts(169)).toBe(1);
    expect(slatePanelParts(170)).toBe(2);
    expect(slatePanelParts(432)).toBe(2);
  });
  it("the map's ratio is the basemap's (kept as a number so the basemap stays in its own chunk)", () => {
    expect(SLATE_MAP_RATIO).toBe(MAP_H / MAP_W);
  });
});
