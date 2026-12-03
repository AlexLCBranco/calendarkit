// @vitest-environment jsdom
// Cup › Bracket: the real knockout bracket. Before the feed names the quarterfinal teams the bracket is today's seeds,
// marked projected; once it does, the feed's matchups and hosts; a final result puts the winner in the next round
// (a semifinal hosted by the higher seed until the feed sets it, the Final neutral) and the Final's winner is the
// champion; a live final from ESPN counts like the snapshot's. In the view: seven games, the countdown to tip-off, the
// winner marked and its line in its colour, the champion.

import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import CupLiveBracket from '../src/components/CupLiveBracket';
import { countdown, liveBracket } from '../src/data/cupLive';
import { cupRound } from '../src/data/model';
import { TEAM_BY_ID } from '../src/data/teams';
import type { ScheduleGame } from '../src/shared/nba-schedule/parse';
import { data } from './feed';

beforeAll(() => {
  // jsdom has no ResizeObserver (the bracket's lines are measured with one)
  (globalThis as { ResizeObserver?: unknown }).ResizeObserver ??= class {
    observe() {}
    disconnect() {}
  };
});
afterEach(cleanup);

const tri = (id?: number) => (id === undefined ? undefined : TEAM_BY_ID.get(id)?.tricode);
const ko = data.games.filter((g) => ['qf', 'sf', 'final'].includes(cupRound(g) ?? ''));
const qfGames = ko.filter((g) => cupRound(g) === 'qf');
const sfGames = ko.filter((g) => cupRound(g) === 'sf');
const fGame = ko.find((g) => cupRound(g) === 'final')!;

/** A knockout game of the feed with its teams set (home, away) and, given scores, final. */
function set(g: ScheduleGame, home: number, away: number, score?: [number, number]): ScheduleGame {
  const side = (s: ScheduleGame['homeTeam'], id: number, pts?: number) => ({ ...s, teamId: id, teamTricode: tri(id)!, score: pts ?? 0 });
  return { ...g, homeTeam: side(g.homeTeam, home, score?.[0]), awayTeam: side(g.awayTeam, away, score?.[1]), ...(score ? { status: 'final' as const, statusText: 'Final', gameStatusText: 'Final', gameStatus: 3 } : {}) };
}

describe('liveBracket', () => {
  const projected = liveBracket(data, ko);
  const P = projected.matches;
  /** The feed's quarterfinals, set as the projection has them (the higher seed at home). */
  const feedQf = (scores: Partial<Record<string, [number, number]>> = {}) =>
    (['QF-West-1', 'QF-West-2', 'QF-East-1', 'QF-East-2'] as const).map((k, i) => set(qfGames[i]!, P[k].a!.teamId, P[k].b!.teamId, scores[k]));

  it('the fixture has the knockout games: 4 quarterfinals, 2 semifinals, the Final', () => {
    expect([qfGames.length, sfGames.length, !!fGame]).toEqual([4, 2, true]);
  });

  it('no teams in the feed yet: the quarterfinals are today\'s seeds 1 v 4 and 2 v 3, hosted by 1 and 2, marked projected', () => {
    for (const k of ['QF-West-1', 'QF-West-2', 'QF-East-1', 'QF-East-2'] as const) {
      const m = P[k];
      expect(m.projected).toBe(true);
      expect(m.host).toBe(m.a!.teamId);
      expect([m.a!.seed!.seed, m.b!.seed!.seed]).toEqual(k.endsWith('1') ? [1, 4] : [2, 3]);
      expect(TEAM_BY_ID.get(m.a!.teamId)!.conference).toBe(m.conference);
    }
    expect(P['SF-West'].a).toBeUndefined();
    expect(P.F.game).toBe(fGame);
    expect(projected.champion).toBeUndefined();
  });

  it('the feed names the teams: its matchups and hosts, not projected; the order follows the seeds whatever the feed order', () => {
    const qs = feedQf();
    const b = liveBracket(data, [...qs.reverse(), ...sfGames, fGame]);
    for (const k of ['QF-West-1', 'QF-West-2', 'QF-East-1', 'QF-East-2'] as const) {
      expect(b.matches[k].projected).toBeUndefined();
      expect([tri(b.matches[k].a?.teamId), tri(b.matches[k].b?.teamId)]).toEqual([tri(P[k].a?.teamId), tri(P[k].b?.teamId)]);
      expect(b.matches[k].game?.gameId).toBeDefined();
    }
    // the feed's home team hosts, even if it is the lower seed
    const swapped = set(qfGames[0]!, P['QF-West-1'].b!.teamId, P['QF-West-1'].a!.teamId);
    const b2 = liveBracket(data, [swapped, ...feedQf().slice(1), ...sfGames, fGame]);
    expect(tri(b2.matches['QF-West-1'].host)).toBe(tri(P['QF-West-1'].b!.teamId));
    expect(tri(b2.matches['QF-West-1'].a?.teamId)).toBe(tri(P['QF-West-1'].a!.teamId));
  });

  it('results move the winners on: the semifinal (higher seed hosts), the Final (neutral), the champion', () => {
    // West: the 4 seed and the 2 seed win; East: the 1 seed and the 3 seed
    const qs = feedQf({ 'QF-West-1': [100, 110], 'QF-West-2': [120, 99], 'QF-East-1': [101, 98], 'QF-East-2': [97, 104] });
    const b = liveBracket(data, [...qs, ...sfGames, fGame]);
    const W4 = P['QF-West-1'].b!.teamId;
    const W2 = P['QF-West-2'].a!.teamId;
    const E1 = P['QF-East-1'].a!.teamId;
    const E3 = P['QF-East-2'].b!.teamId;
    expect([b.matches['QF-West-1'].winner, b.matches['QF-West-1'].score]).toEqual([W4, [100, 110]]);
    expect([b.matches['SF-West'].a?.teamId, b.matches['SF-West'].b?.teamId, b.matches['SF-West'].host]).toEqual([W4, W2, W2]);
    expect([b.matches['SF-East'].a?.teamId, b.matches['SF-East'].b?.teamId, b.matches['SF-East'].host]).toEqual([E1, E3, E1]);
    expect(b.matches.F.a).toBeUndefined();
    // the semifinals in the feed (W2 at home) and played; then the Final
    const sfs = [set(sfGames[0]!, W2, W4, [90, 95]), set(sfGames[1]!, E1, E3, [111, 100])];
    const b2 = liveBracket(data, [...qs, ...sfs, fGame]);
    expect([b2.matches.F.a?.teamId, b2.matches.F.b?.teamId, b2.matches.F.host]).toEqual([W4, E1, undefined]);
    expect(b2.champion).toBeUndefined();
    const b3 = liveBracket(data, [...qs, ...sfs, set(fGame, E1, W4, [118, 120])]);
    expect([b3.champion, b3.matches.F.score]).toEqual([W4, [120, 118]]);
  });

  it('a game not final (or tied in the feed) has no winner', () => {
    const qs = feedQf();
    qs[0] = { ...set(qfGames[0]!, P['QF-West-1'].a!.teamId, P['QF-West-1'].b!.teamId, [50, 48]), status: 'live' };
    const b = liveBracket(data, [...qs, ...sfGames, fGame]);
    expect(b.matches['QF-West-1'].winner).toBeUndefined();
    expect(b.matches['SF-West'].a).toBeUndefined();
  });
});

describe('countdown', () => {
  const t = Date.parse('2026-12-04T00:00:00Z');
  it.each([
    [t - 2 * 86_400_000 - 5 * 3_600_000, '2d 5h'],
    [t - 5 * 3_600_000 - 12 * 60_000, '5h 12m'],
    [t - 12 * 60_000, '12m'],
    [t - 10_000, '1m'],
    [t, 'now'],
    [t + 1, 'now'],
  ])('%s → %s', (now, out) => expect(countdown(t, now)).toBe(out));
});

describe('<CupLiveBracket>', () => {
  it('seven games; projected before the feed has the teams; the champion box waits', () => {
    render(<CupLiveBracket data={data} />);
    expect(screen.getAllByTestId('lb-match')).toHaveLength(7);
    expect(screen.getByTestId('lb-projected')).toBeTruthy();
    expect(screen.getByTestId('lb-champion').dataset.team).toBeUndefined();
    expect(screen.getByTestId('lb-champion').textContent).toContain('Who lifts it?');
    // QFs have their teams; SFs and the Final wait for winners
    const states = screen.getAllByTestId('lb-match').map((m) => `${m.dataset.key}:${m.dataset.state}`);
    expect(states).toEqual(['QF-West-1:upcoming', 'QF-West-2:upcoming', 'SF-West:tbd', 'F:tbd', 'SF-East:tbd', 'QF-East-1:upcoming', 'QF-East-2:upcoming']);
    expect(screen.getAllByText('West QF 1 winner')).toHaveLength(1);
  });
});

describe('where the Cup opens', () => {
  it('Groups during group play; the Bracket from the day after the last group night', async () => {
    const { cupStart } = await import('../src/components/CupDestination');
    expect(cupStart('2026-11-10').tab).toBe('standings');
    expect(cupStart('2026-11-27').tab).toBe('standings');
    expect(cupStart('2026-11-28').tab).toBe('bracket');
    expect(cupStart('2026-12-20').tab).toBe('bracket');
  });

  it('an address without cup= leaves the choice to the Cup; a named tab is kept', async () => {
    const { readUrlState } = await import('../src/App');
    expect(readUrlState('?view=cup').cup?.tab).toBeUndefined();
    expect(readUrlState('?view=cup&cup=nonsense').cup?.tab).toBeUndefined();
    expect(readUrlState('?view=cup&cup=standings').cup?.tab).toBe('standings');
    expect(readUrlState('?view=cup&cup=bracket').cup?.tab).toBe('bracket');
  });
});
