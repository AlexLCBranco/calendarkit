// @vitest-environment jsdom
// CK-69: a neutral-court game writes "N" where the "@" would be, with its own tooltip.
import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import { atMark, oppMark, MatchupAt, MatchupLinkContext, NEUTRAL_TIP } from '../src/slate/matchupLink';
import { matchupText, oppLabel } from '../src/data/model';
import { data } from './feed';

describe('atMark', () => {
  it('a neutral game gives "N" from either side', () => {
    expect(atMark({ isNeutral: true })).toBe('N');
    expect(oppMark({ isNeutral: true }, true)).toBe('N');
    expect(oppMark({ isNeutral: true }, false)).toBe('N');
  });
  it('a normal game gives "@"; "vs" before the opponent alone at home (CK-179)', () => {
    expect(atMark({ isNeutral: false })).toBe('@');
    expect(oppMark({ isNeutral: false }, true)).toBe('vs');
    expect(oppMark({ isNeutral: false }, false)).toBe('@');
    expect(atMark(undefined)).toBe('@');
  });
  it('the labels in text: away @ home, "N" on a neutral game; "vs" at home where only the opponent is written (CK-179)', () => {
    const n = data.games.find((g) => g.isNeutral)!;
    const r = data.games.find((g) => !g.isNeutral && g.gameType === 'regular')!;
    expect(matchupText(n)).toMatch(/^[A-Z]{3} N [A-Z]{3}$/);
    expect([oppLabel(n, n.awayTeam.teamId), oppLabel(n, n.homeTeam.teamId)]).toEqual([`N ${n.homeTeam.teamTricode}`, `N ${n.awayTeam.teamTricode}`]);
    expect(oppLabel(r, r.homeTeam.teamId)).toBe(`vs ${r.awayTeam.teamTricode}`);
    expect(oppLabel(r, r.awayTeam.teamId)).toBe(`@ ${r.homeTeam.teamTricode}`);
    expect(matchupText(r)).toBe(`${r.awayTeam.teamTricode} @ ${r.homeTeam.teamTricode}`);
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
