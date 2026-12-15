// @vitest-environment jsdom
// CK-81: team calendar cells read away @ home (awayHome), whichever side the open team is on; no "vs". Elsewhere
// (team list) the open team still comes first with vs / @.
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { GameCard } from '../src/components/GameCard';
import { game, TEAM } from './synthetic';

afterEach(cleanup);
const NOW = Date.parse('2026-11-10T12:00:00Z');
// NYK 103 @ 105 BOS, final
const g = game({ id: '0022600300', date: '2026-11-05', utc: '2026-11-06T00:30:00Z', away: TEAM.NYK, home: TEAM.BOS, final: [103, 105] });
const line = (teamId: number, awayHome = true) => {
  const c = render(<GameCard game={g} teamId={teamId} now={NOW} timeZone="UTC" teamFirst awayHome={awayHome} scores size="compact" />).container;
  const m = c.querySelector('.ck-matchup')!;
  return { text: m.textContent!.replace(/\s+/g, ' ').trim(), self: m.querySelector('.ck-self')!.textContent, opp: m.querySelector('.ck-opp')!.textContent };
};

describe('CK-81 away @ home in calendar cells', () => {
  it('the open team at home: away team first, "@", the open team second with its score beside it', () => {
    expect(line(TEAM.BOS)).toEqual({ text: 'NYK 103 @ 105 BOS', self: 'BOS', opp: 'NYK' });
  });
  it('the open team away: the same line, the open team first', () => {
    expect(line(TEAM.NYK)).toEqual({ text: 'NYK 103 @ 105 BOS', self: 'NYK', opp: 'BOS' });
  });
  it('without awayHome (team list): the open team first, "vs" at home', () => {
    expect(line(TEAM.BOS, false).text).toBe('BOS 105 vs 103 NYK');
  });
});
