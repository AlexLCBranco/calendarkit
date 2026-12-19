// @vitest-environment jsdom
// CK-116 (gauntlet GT-69): the Slate kit carries what a host needs to make the "@" open both teams' schedules, at the
// address calendarkit's own "@" opens.
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { readUrlState, urlOf } from '../src/App';
import * as kit from '../src/slate/kit';
import { data } from './feed';

afterEach(cleanup);

const normal = data.games.find((g) => !g.isNeutral && g.gameType === 'regular')!;
const neutral = data.games.find((g) => g.isNeutral && g.homeTeam.teamId && g.awayTeam.teamId)!;

describe('the kit and the "@"', () => {
  it('exports the four names, without a new API version', () => {
    for (const name of ['MatchupLinkContext', 'matchupTarget', 'MATCHUP_TIP', 'matchupUrl']) expect(kit, name).toHaveProperty(name);
    expect(kit.SLATEKIT_API).toBe(1);
  });

  it("matchupUrl opens that game's matchup page, and is the address urlOf writes", () => {
    const url = kit.matchupUrl(normal.gameId);
    const back = readUrlState(url.slice(url.indexOf('?')));
    expect(back.mode).toBe('matchup');
    expect(back.layout).toBe('calendar');
    expect(back.mu).toEqual({ game: normal.gameId });
    const own = urlOf({ state: { mode: 'matchup', layout: 'calendar', teamId: 0, date: normal.dateEt, tvOnly: false, showRest: true, teamSpan: 'month' }, mu: { game: normal.gameId, from: normal.dateEt }, cup: { tab: 'standings', list: 'league', by: 'group' }, leagueMonth: '2026-11', teamMonth: '2026-11', teamWeek: '2026-11-15', teamListMonth: '2026-11', at: '2026-11-15', label: '' }, '/calendar/');
    expect(url).toBe(own);
    expect(kit.matchupUrl('1', 'https://x.test/calendar/')).toBe('https://x.test/calendar/?view=matchup&game=1&layout=calendar');
  });

  it.each([['a normal game', normal, '@'], ['a neutral court', neutral, 'N']])('%s: a Slate in the kit\'s context gives the clicked mark\'s game; without it the mark is plain', (_, game, mark) => {
    const copy = <kit.SlateCopy data={data} games={[game]} cols={1} cardWidth={700} timeZone="UTC" gameLink={kit.hoopsjunkieLink} />;
    const hosted = render(<kit.MatchupLinkContext.Provider value>{copy}</kit.MatchupLinkContext.Provider>);
    const at = hosted.container.querySelector('[data-matchup]')!;
    expect(at.textContent).toContain(mark);
    expect(kit.matchupTarget(at)).toBe(game.gameId);
    if (!game.isNeutral) expect(at.getAttribute('title')).toBe(kit.MATCHUP_TIP);
    expect(render(copy).container.querySelector('[data-matchup]')).toBeNull();
  });
});
