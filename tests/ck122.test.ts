// @vitest-environment jsdom
// CK-122: the public gate's effect on the game links, the marks and Share's pictures; the private ones stay as they were.

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as priv from '../src/gate';
import { googleGameUrl } from '../src/public/gameLink';
import { MARKS, MARK_FILTERS } from '../src/slate/marks';
import { hoopsjunkieLink } from '../src/slate/links';

const BOS = 1610612738;
const LAL = 1610612747;
const g = { dateEt: '2026-11-05', awayTeam: { teamId: BOS, teamTricode: 'BOS' }, homeTeam: { teamId: LAL, teamTricode: 'LAL' } };

describe('a game’s link', () => {
  it('public: a Google search for away, home and the NBA date', () => {
    const url = new URL(googleGameUrl(g)!);
    expect(url.origin + url.pathname).toBe('https://www.google.com/search');
    expect(url.searchParams.get('q')).toBe('Boston Celtics Los Angeles Lakers November 5, 2026');
    expect(googleGameUrl({ ...g, homeTeam: { teamId: 0 } })).toBeUndefined();
  });
  it('private: hoopsjunkie, the marks with stay away and the one bet', () => {
    expect(priv.appGameLink).toBe(hoopsjunkieLink);
    expect(priv.GAME_LINK_TIP).toBe('Open on hoopsjunkie');
    expect(MARKS.slice(-2).map((m) => m.id)).toEqual(['stay-away', 'one-bet']);
    expect(MARK_FILTERS.map((f) => f.id)).toEqual(['eyes', 'away', 'bet']);
  });
});

describe('with the public gate', () => {
  beforeEach(() => {
    vi.resetModules();
    vi.doMock('../src/gate', () => import('../src/gate.public'));
    localStorage.clear();
  });
  afterEach(() => (vi.doUnmock('../src/gate'), vi.resetModules()));
  it('no stay away; the eyes and the parts stay', async () => {
    const m = await import('../src/slate/marks');
    expect([...new Set(m.MARKS.map((x) => x.group))]).toEqual(['watch', 'part']);
    expect(m.MARK_FILTERS.map((f) => f.id)).toEqual(['eyes']);
    expect(m.normalizeMarks(['stay-away', 'will-live', 'part-2h'])).toEqual(['will-live', 'part-2h']);
  });
  it('the site’s name is on every picture, also with an old "off" saved; file names have no space', async () => {
    localStorage.setItem('ck:sharestrip:v1', 'off');
    const { pictureOut, pictureName } = await import('../src/components/share');
    expect(pictureOut(true).strip?.name).toBe('Hoops Calendar');
    expect(pictureName('Slate', new Date(2026, 11, 20))).toBe('hoops-calendar-slate-2026-12-20.png');
  });
});
