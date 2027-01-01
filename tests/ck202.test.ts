// @vitest-environment jsdom
// CK-202: a tap beside a small mark is the nearest mark's, within a finger's 40 px; and the private site keeps its steps.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { nearestMark } from '../src/components/tap';
import { FITS_PHONE, isCompact, isTouch } from '../src/components/widget';

const mark = (left: number, top: number, width: number, height: number, style = '') => {
  const el = document.createElement('span');
  el.style.cssText = style;
  document.body.append(el);
  el.getBoundingClientRect = () => ({ left, top, width, height, right: left + width, bottom: top + height }) as DOMRect;
  return el;
};

describe('a tap (CK-202)', () => {
  const [a, b] = [mark(100, 100, 30, 14), mark(150, 100, 30, 14)];
  it('goes to the mark under it, or to the nearest one within reach', () => {
    expect(nearestMark([a, b], 110, 105)).toBe(a);
    expect(nearestMark([a, b], 115, 126)).toBe(a);
    expect(nearestMark([a, b], 145, 107)).toBe(b);
  });
  it('goes to none when all are further than a finger, or take no click themselves', () => {
    expect(nearestMark([a, b], 115, 140)).toBeUndefined();
    expect(nearestMark([mark(0, 0, 0, 0)], 0, 0)).toBeUndefined();
    expect(nearestMark([mark(100, 100, 30, 14, 'pointer-events: none')], 110, 105)).toBeUndefined();
  });
  it('the shared styles carry no phone rules: only the public build loads them (vite.config.ts)', () => {
    expect(readFileSync('src/components/calendar.css', 'utf8')).not.toContain('phone.css');
    expect(readFileSync('vite.config.ts', 'utf8')).toContain("import '../public/phone.css';");
  });
  it('the private site has no phone sizes: its narrow widgets stay compact', () => {
    expect(FITS_PHONE).toBe(false);
    expect(isTouch(390)).toBe(false);
    expect(isCompact({ width: 559, height: 800 })).toBe(true);
    expect(isCompact({ width: 560, height: 800 })).toBe(false);
  });
});
