// @vitest-environment jsdom
// CK-69: a neutral-court game writes "N" where the "@" / "vs" would be, with its own tooltip.
import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import { atMark, MatchupAt, MatchupLinkContext, NEUTRAL_TIP } from '../src/slate/matchupLink';
import { sideLabel } from '../src/data/model';
import { data } from './feed';

describe('atMark', () => {
  it('a neutral game gives "N" from either side', () => {
    expect(atMark({ isNeutral: true })).toBe('N');
    expect(atMark({ isNeutral: true }, true)).toBe('N');
  });
  it('a normal game gives "@" (away / league) and "vs" (home)', () => {
    expect(atMark({ isNeutral: false })).toBe('@');
    expect(atMark({ isNeutral: false }, true)).toBe('vs');
    expect(atMark(undefined)).toBe('@');
  });
  it('the team-side label: "N" on a neutral game, "vs" / "@" otherwise', () => {
    const n = data.games.find((g) => g.isNeutral)!;
    const r = data.games.find((g) => !g.isNeutral && g.gameType === 'regular')!;
    expect(sideLabel(n, n.homeTeam.teamId)).toMatch(/^N /);
    expect(sideLabel(n, n.awayTeam.teamId)).toMatch(/^N /);
    expect(sideLabel(r, r.homeTeam.teamId)).toMatch(/^vs /);
    expect(sideLabel(r, r.awayTeam.teamId)).toMatch(/^@ /);
  });
});

describe('MatchupAt', () => {
  it('a neutral mark has the neutral tooltip, with and without a host', () => {
    const plain = render(<MatchupAt gameId="1" className="x" neutral>N</MatchupAt>);
    expect(plain.container.querySelector('span')!.getAttribute('title')).toBe(NEUTRAL_TIP);
    const hosted = render(
      <MatchupLinkContext.Provider value>
        <MatchupAt gameId="1" className="x" neutral>N</MatchupAt>
      </MatchupLinkContext.Provider>,
    );
    expect(hosted.container.querySelector('span')!.getAttribute('title')).toBe(NEUTRAL_TIP);
  });
  it('a normal mark has no neutral tooltip', () => {
    const r = render(<MatchupAt gameId="1" className="x">@</MatchupAt>);
    expect(r.container.querySelector('span')!.hasAttribute('title')).toBe(false);
  });
});
