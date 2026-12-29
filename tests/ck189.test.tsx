// @vitest-environment jsdom
// CK-189: a finished game no longer says "Final" beside its score: the score says it is over. Overtime keeps its mark, and
// "Final" stays where it names the game.
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import CupLiveBracket from '../src/components/CupLiveBracket';
import CupHistory from '../src/components/CupHistory';
import { liveBracket } from '../src/data/cupLive';
import { cupRound } from '../src/data/model';
import { TEAM_BY_ID } from '../src/data/teams';
import { SlateCopy, SlateDay } from '../src/slate/SlateCard';
import type { ScheduleGame } from '../src/shared/nba-schedule/parse';
import { data as feed } from './feed';
import { dataOf, game, TEAM } from './synthetic';

beforeAll(() => {
  (globalThis as { ResizeObserver?: unknown }).ResizeObserver ??= class {
    observe() {}
    disconnect() {}
  };
});
afterEach(cleanup);

const mk = (statusText: string, extra: Partial<ScheduleGame> = {}): ScheduleGame => ({ ...game({ date: '2026-11-10', utc: '2026-11-11T00:00:00Z', away: TEAM.NYK, home: TEAM.BOS, final: [84, 94], raw: { gameStatusText: statusText } }), ...extra });

describe('a finished game on the Slate', () => {
  const status = (g: ScheduleGame) => {
    render(<SlateDay data={dataOf([g])} date="2026-11-10" width={1840} timeZone="UTC" />);
    return screen.getByTestId('slate-status').textContent;
  };
  it('no status word, only when it started (CK-192)', () => expect(status(mk('Final'))).toBe('00:00'));
  it('no start time known: an empty line in its place', () => {
    expect(status(mk('Final', { startTimeUtc: undefined }))).toBe('\u00a0');
    cleanup();
    expect(status(mk('Final/OT', { startTimeUtc: undefined }))).toBe('OT');
  });
  it('overtime: "OT", "2OT", however the feed writes it', () => {
    for (const [text, want] of [['Final/OT', '00:00 OT'], ['Final/2OT', '00:00 2OT'], ['Final/OT2', '00:00 2OT']] as const) {
      expect(status(mk(text)), text).toBe(want);
      cleanup();
    }
  });
  it('the Cup Final says "Final" only in its tag', () => {
    const g = mk('Final', { gameType: 'cup-final' });
    expect(status(g)).toBe('00:00');
    const said = (document.querySelector('.ck-slate-card')!.textContent!.match(/final/gi) ?? []).length;
    expect(said).toBe(1);
    expect(document.querySelector('.ck-cup-final')!.textContent).toMatch(/final/i);
  });
  it('a picture too', () => {
    const g = mk('Final');
    const { container } = render(<SlateCopy data={dataOf([g])} games={[g]} cols={1} cardWidth={600} timeZone="UTC" />);
    expect(container.textContent).not.toMatch(/final/i);
    expect(screen.getByTestId('slate-began').textContent).toBe('00:00');
  });
});

describe('the Cup\'s brackets', () => {
  it('the live one: played games have no status word, an overtime game its mark; the round keeps its name', () => {
    const qf = feed.games.filter((g) => cupRound(g) === 'qf');
    const P = liveBracket(feed, feed.games.filter((g) => ['qf', 'sf', 'final'].includes(cupRound(g) ?? ''))).matches;
    const set = (g: ScheduleGame, k: 'QF-West-1' | 'QF-West-2', statusText: string): ScheduleGame => {
      const side = (t: ScheduleGame['homeTeam'], teamId: number, score: number) => ({ ...t, teamId, teamTricode: TEAM_BY_ID.get(teamId)!.tricode, score });
      return { ...g, status: 'final', statusText, homeTeam: side(g.homeTeam, P[k].a!.teamId, 104), awayTeam: side(g.awayTeam, P[k].b!.teamId, 99) };
    };
    const over = [set(qf[0]!, 'QF-West-1', 'Final/OT2'), set(qf[1]!, 'QF-West-2', 'Final')];
    const games = feed.games.map((g) => over.find((x) => x.gameId === g.gameId) ?? g);
    const { container } = render(<CupLiveBracket data={{ ...feed, games }} timeZone="UTC" />);
    expect([...container.querySelectorAll('span.ck-lb-final')].map((e) => e.textContent).sort()).toEqual(['', '2OT']);
    expect([...container.querySelectorAll('.ck-lb-round')].map((e) => e.textContent)).toContain('Final');
  });
  it('a past one: none', () => {
    const { container } = render(<CupHistory data={feed} season={2025} view="bracket" onSeason={() => {}} />);
    const said = [...container.querySelectorAll('span.ck-lb-final')].map((e) => e.textContent);
    expect(said).toHaveLength(7);
    for (const s of said) expect(s).toMatch(/^(\d?OT)?$/);
  });
});
