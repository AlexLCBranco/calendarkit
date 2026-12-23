// @vitest-environment jsdom
// Scores next to each other, logos mirrored: "[logo] BOS 113 @ 121 DET [logo]" in the League List,
// Team List (desktop, tablet, phone) and Team Calendar; team views read away @ home too (CK-135).
// Lists on desktop/tablet put every part in a fixed slot; A game without a score has no score slots and
// its tricodes stand against the "@" (class ck-noscore).

import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render } from '@testing-library/react';
import { CalendarView } from '../src/components/CalendarView';
import { dataOf, game, TEAM } from './synthetic';

afterEach(cleanup);

const XL = { width: 1840, height: 1000 };
const TABLET = { width: 736, height: 900 };
const PHONE = { width: 360, height: 700 };
const NOW = Date.parse('2026-11-20T15:00:00Z');
const text = (el: Element) => el.textContent!.replace(/\s+/g, ' ').trim();
/** The matchup's parts in document order: logo file names, tricodes, scores, "@". */
const parts = (m: Element) =>
  [...m.querySelectorAll('img, .ck-team, .ck-score, .ck-score-slot, .ck-vsat')].map((e) =>
    e.tagName === 'IMG' ? `[${e.getAttribute('src')!.match(/logos\/(\w+)\.svg/)![1]}]` : e.classList.contains('ck-score-slot') ? '_' : e.classList.contains('ck-score') ? e.textContent : e.firstChild?.textContent ?? '',
  );

const played = game({ date: '2026-11-10', utc: '2026-11-11T00:00:00Z', away: TEAM.BOS, home: TEAM.NYK, final: [113, 121] });
const upcoming = game({ date: '2026-11-25', utc: '2026-11-26T00:00:00Z', away: TEAM.LAL, home: TEAM.BOS });
const data = dataOf([played, upcoming]);

// The League List is in flux (PROJECT.md, Test tiers): its data — teams, scores, records, tags — not its slots or layout
describe('League List', () => {
  it('desktop and tablet: [logo] AWAY a @ h HOME [logo]; no scores when not played', () => {
    for (const size of [XL, TABLET]) {
      for (const [g, want] of [
        [played, ['[BOS]', 'BOS', '113', '@', '121', 'NYK', '[NYK]']],
        [upcoming, ['[LAL]', 'LAL', '@', 'BOS', '[BOS]']],
      ] as const) {
        const el = render(<CalendarView data={data} size={size} now={NOW} timeZone="UTC" initial={{ date: g.dateEt }} />).container;
        const m = el.querySelector(`.ck-card[data-game-id="${g.gameId}"]`)!;
        expect(parts(m).filter((p) => p !== '_'), `${size.width} ${g.gameId}`).toEqual(want);
        cleanup();
      }
    }
    // records after the game: both teams' first game, BOS lost; BOS's next game is 15 days later: its break badge "15d"
    const card = render(<CalendarView data={data} size={XL} now={NOW} timeZone="UTC" initial={{ date: played.dateEt }} />).container.querySelector(`.ck-card[data-game-id="${played.gameId}"]`)!;
    expect([...card.querySelectorAll('.ck-rec')].map((r) => r.textContent)).toEqual(['0-1', '1-0']);
    expect(text(card)).toContain('BOS 113 @ 121 NYK');
    expect(card.querySelector('[data-break="before"]')?.textContent).toBe('15d');
  });

  it('phone: mirrored logos, natural widths (no score on phones)', () => {
    const el = render(<CalendarView data={data} size={PHONE} now={NOW} timeZone="UTC" initial={{ date: played.dateEt }} />).container;
    const m = el.querySelector(`.ck-card[data-game-id="${played.gameId}"] .ck-matchup`)!;
    expect(parts(m)).toEqual(['[BOS]', 'BOS', '@', 'NYK', '[NYK]']);
    expect(m.classList.contains('ck-slots')).toBe(false);
  });
});

describe('team views', () => {
  const at = (size: typeof XL, layout: 'list' | 'calendar', teamId: number, id: string) =>
    render(<CalendarView data={data} size={size} now={NOW} timeZone="UTC" initial={{ mode: 'team', layout, teamId }} />).container.querySelector(`.ck-card[data-game-id="${id}"] .ck-matchup`)!;

  it('Team List desktop: away @ home (CK-135), fixed slots', () => {
    expect(parts(at(XL, 'list', TEAM.NYK, played.gameId))).toEqual(['[BOS]', 'BOS', '113', '@', '121', 'NYK', '[NYK]']);
    cleanup();
    const m = at(XL, 'list', TEAM.BOS, upcoming.gameId);
    // CK-148: a month with a score keeps the score slots on every row, as in the League List
    expect(parts(m)).toEqual(['[LAL]', 'LAL', '_', '@', '_', 'BOS', '[BOS]']);
    expect(m.classList.contains('ck-slots')).toBe(true);
    expect(m.classList.contains('ck-noscore')).toBe(false);
  });

  it('Team List tablet and phone, Team Calendar: same order, natural widths', () => {
    for (const [size, layout] of [[TABLET, 'list'], [PHONE, 'list'], [XL, 'calendar']] as const) {
      const m = at(size, layout, TEAM.BOS, played.gameId);
      expect(parts(m), `${size.width} ${layout}`).toEqual(['[BOS]', 'BOS', '113', '@', '121', 'NYK', '[NYK]']);
      expect(m.classList.contains('ck-slots')).toBe(false);
      cleanup();
    }
  });
});
