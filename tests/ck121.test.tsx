// CK-121: the public site without the "trouble" list. Unit: the tricode badges' colors, the feeds' server function
// answers the private site only, and the public gate's effect on the lists shared code builds from it.

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { TEAMS } from '../src/data/teams';
import { contrast, TEAM_COLOR, textOn } from '../src/data/teamColors';
import * as pub from '../src/gate.public';
import * as priv from '../src/gate';

const BOS = TEAMS[0]!.id;

describe('tricode badges', () => {
  it('every team has a color, and its badge text reads on it (4.5 : 1 or more)', () => {
    for (const t of TEAMS) {
      const bg = TEAM_COLOR[t.tricode]!;
      expect(bg, t.tricode).toMatch(/^#[0-9a-f]{6}$/);
      expect(contrast(bg, textOn(bg)), t.tricode).toBeGreaterThanOrEqual(4.5);
    }
  });
  it('public: a badge with the tricode, never an image; nothing beside a written tricode, which is the badge itself', () => {
    const html = renderToStaticMarkup(<pub.LogoImg teamId={BOS} size={16} />);
    expect(html).toContain('>BOS</text>');
    expect(html).not.toContain('<img');
    expect(renderToStaticMarkup(<pub.LogoImg teamId={BOS} size={16} beside />)).toBe('');
    expect(pub.triBadge(BOS)).toMatchObject({ 'data-tri-badge': 'BOS' });
    expect(pub.triBadge(0)).toEqual({});
  });
  it('private: the logo as before, the tricode plain', () => {
    expect(renderToStaticMarkup(<priv.LogoImg teamId={BOS} size={16} beside />)).toContain('<img src="/calendar/logos/BOS.svg" alt="" width="16" height="16"/>');
    expect(priv.triBadge(BOS)).toEqual({});
  });
});

describe('the feeds’ server function', () => {
  afterEach(() => vi.unstubAllEnvs());
  it('without the private key it answers 404 and asks ESPN nothing', async () => {
    const fetched = vi.spyOn(globalThis, 'fetch');
    const { GET } = await import('../api/odds');
    for (const key of ['', 'true', 'private']) {
      vi.stubEnv('CK_PRIVATE_SITE_KEY', key);
      expect((await GET(new Request('https://x/calendar/api/odds?date=2026-12-20'))).status).toBe(404);
    }
    expect(fetched).not.toHaveBeenCalled();
    fetched.mockRestore();
  });
});

describe('with the public gate', () => {
  beforeEach(() => {
    vi.resetModules();
    vi.doMock('../src/gate', () => import('../src/gate.public'));
  });
  afterEach(() => (vi.doUnmock('../src/gate'), vi.resetModules()));
  it('no one bet, no Ratings, no past Cups or History tab, no odds in the Slate’s words', async () => {
    const { MARKS, MARK_FILTERS, normalizeMarks } = await import('../src/slate/marks');
    expect(MARKS.map((m) => m.id)).not.toContain('one-bet');
    expect(MARK_FILTERS.map((f) => f.id)).not.toContain('bet');
    expect(normalizeMarks(['one-bet', 'will-live'])).toEqual(['will-live']);
    const { SET_OPTIONS } = await import('../src/components/standingsSets');
    expect(SET_OPTIONS.map(([k]) => k)).toEqual(['games', 'main', 'splits', 'extended', 'form', 'schedule']);
    const { cupTabs, CUP_SEASONS } = await import('../src/components/CupDestination');
    expect(cupTabs.map(([k]) => k)).toEqual(['standings', 'bracket', 'schedule', 'simulator']);
    expect(CUP_SEASONS).toEqual([]);
    const { SECTIONS } = await import('../src/components/nav');
    expect(SECTIONS.map((s) => s[2]).join(' ')).not.toMatch(/odds|past Cups/);
    const { isHistoryYear, isStandingsSet } = await import('../src/components/StandingsDestination');
    expect(isHistoryYear(2010)).toBe(false);
    expect(isStandingsSet('ratings')).toBe(false);
  });
});
