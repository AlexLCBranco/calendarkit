// @vitest-environment jsdom
// CK-113: "live highlights" — a third way of watching (planned / watched), half-closed eyes in the live colour, the
// hover saying what it means; one watch at a time; a part beside the planned one only.
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { HIGHLIGHTS_TIP, markIcons, markTitle, markWords, normalizeMarks, toggleMark } from '../src/slate/marks';
import { MarkIcons } from '../src/slate/MarksSpot';
import { watchMark } from '../src/components/WatchMark';

afterEach(cleanup);
const svg = (marks: string[]) => render(<MarkIcons marks={marks} />).container.querySelector<SVGElement>('[data-mark="eyes"]')!;

describe('CK-113 live highlights marks', () => {
  it('both set, clear and replace the other watch marks', () => {
    for (const id of ['will-hl', 'watched-hl']) {
      expect(toggleMark([], id)).toEqual([id]);
      expect(toggleMark([id], id)).toEqual([]);
      for (const o of ['will-live', 'will-rec', 'watched-live', 'watched-rec']) {
        expect(toggleMark([o], id)).toEqual([id]);
        expect(toggleMark([id], o)).toEqual([o]);
      }
    }
    expect(toggleMark(['will-hl'], 'watched-hl')).toEqual(['watched-hl']);
  });
  it('a part sits beside the planned one and goes when it becomes watched', () => {
    let m = toggleMark(['will-hl'], 'part-4q');
    expect(m).toEqual(['will-hl', 'part-4q']);
    expect(toggleMark(['watched-hl'], 'part-4q')).toEqual(['watched-hl']);
    m = toggleMark(m, 'watched-hl');
    expect(m).toEqual(['watched-hl']);
  });
  it('the hover: the words, then what it means', () => {
    expect(markWords(['will-hl', 'part-2h'])).toBe('Will watch live highlights · 2H only');
    expect(markTitle(['will-hl', 'part-2h'])).toBe(`Will watch live highlights · 2H only\n${HIGHLIGHTS_TIP}`);
    expect(HIGHLIGHTS_TIP).toBe('Live highlights: the game is on, you look up now and then');
    expect(markTitle(['will-live'])).toBe('Will watch live');
    expect(watchMark(['watched-hl'])?.label).toBe(`Watched live highlights\n${HIGHLIGHTS_TIP}`);
  });
  it('the card draws half-closed eyes in the live colour: outline planned, filled watched', () => {
    expect(markIcons(['watched-hl'])[0]).toMatchObject({ kind: 'eyes', watched: true, recorded: false, highlights: true });
    const will = svg(['will-hl']);
    const done = svg(['watched-hl']);
    expect(will.getAttribute('data-state')).toBe('will-hl');
    expect(done.getAttribute('data-state')).toBe('watched-hl');
    // no full ellipses: the half-closed eye paths instead
    expect(will.querySelectorAll('ellipse')).toHaveLength(0);
    const live = svg(['will-live']).querySelector('ellipse')!.getAttribute('stroke');
    const p = will.querySelector('path')!;
    expect(p.getAttribute('stroke')).toBe(live);
    expect(p.getAttribute('fill')).toBe('none');
    expect(done.querySelector('path')!.getAttribute('fill')).toBe(live);
  });
  it('stored marks from before still read', () => {
    expect(normalizeMarks(['watched-rec', 'stay-away'])).toEqual(['watched-rec', 'stay-away']);
    expect(normalizeMarks(['will-live', 'part-2h', 'one-bet'])).toEqual(['will-live', 'part-2h', 'one-bet']);
  });
});
