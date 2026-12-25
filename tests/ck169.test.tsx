// @vitest-environment jsdom
// CK-169: the public site's stacked calendar cell. Unit: which chips fit a line; the private gate has none of it and its
// cell keeps the matchup on one line with a line per team under it.
import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import { GameCard } from '../src/components/GameCard';
import type { ScheduleGame } from '../src/shared/nba-schedule/parse';
import * as priv from '../src/gate';
import * as pub from '../src/gate.public';
import { chipsThatFit } from '../src/public/StackedTeams';

describe('chipsThatFit', () => {
  it('all of them while they fit, the last pixel included', () => {
    expect(chipsThatFit([20, 100, 60], 20, 180)).toBe(3);
    expect(chipsThatFit([], 20, 0)).toBe(0);
  });
  it('else the last ones go first, and the "+1" has its room', () => {
    expect(chipsThatFit([20, 100, 60], 20, 179)).toBe(2);
    expect(chipsThatFit([20, 100, 60], 20, 139)).toBe(1);
    expect(chipsThatFit([20, 100, 60], 20, 10)).toBe(0);
  });
});

it('the private cell is unchanged: no stacked teams, the matchup and the own team in lines of their own', () => {
  expect(priv.StackedTeams).toBeUndefined();
  expect(pub.StackedTeams).toBeTypeOf('function');
  const team = (teamId: number, teamTricode: string, score: number) => ({ teamId, teamTricode, teamName: '', teamCity: '', score });
  const game = { gameId: '0022600001', dateEt: '2026-11-13', startTimeUtc: '2026-11-14T00:00:00Z', status: 'final', statusText: 'Final', gameType: 'regular', awayTeam: team(1610612738, 'BOS', 111), homeTeam: team(1610612752, 'NYK', 106) } as unknown as ScheduleGame;
  const { innerHTML: html } = render(<GameCard game={game} teamId={1610612738} bothTeams logos scores tvPill size="compact" now={0} timeZone="UTC" month={{ fatigue: true, streak: { kind: 'W', n: 3 } }} />).container;
  expect(html).not.toContain('ck-two');
  expect(html).toContain('ck-mirror');
  expect(html).toContain('ck-mc-line');
  expect(html).toContain('00:00');
  expect(html).not.toContain('>Final<');
});
