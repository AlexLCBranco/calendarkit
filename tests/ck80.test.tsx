// @vitest-environment jsdom
// CK-80: each watch state draws its own eyes, named by data-state on the mark (none = the faint unset spot).
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { Eyes, MarkIcons } from '../src/slate/MarksSpot';

afterEach(cleanup);
const svg = (c: HTMLElement) => c.querySelector<SVGElement>('[data-mark="eyes"]')!;

describe('CK-80 eyes states', () => {
  it('each set watch mark gives its own data-state, the unset spot "none"', () => {
    const states = ['will-live', 'will-rec', 'watched-live', 'watched-rec'].map((id) => svg(render(<MarkIcons marks={[id]} />).container).getAttribute('data-state'));
    expect(states).toEqual(['will-live', 'will-rec', 'watched-live', 'watched-rec']);
    expect(svg(render(<Eyes faint big />).container).getAttribute('data-state')).toBe('none');
  });
  it('colour says live / recorded, fill says planned / watched', () => {
    const draw = (id: string) => {
      const e = svg(render(<MarkIcons marks={[id]} />).container).querySelector('ellipse')!;
      return [e.getAttribute('stroke'), e.getAttribute('fill')];
    };
    const [wl, wr, dl, dr] = ['will-live', 'will-rec', 'watched-live', 'watched-rec'].map(draw);
    expect(wl![1]).toBe('none');
    expect(wr![1]).toBe('none');
    expect(dl![1]).not.toBe('none');
    expect(dr![1]).not.toBe('none');
    expect(wl![0]).not.toBe(wr![0]);
    expect(dl![0]).not.toBe(dr![0]);
  });
});
