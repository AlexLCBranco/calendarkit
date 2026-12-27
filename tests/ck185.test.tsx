// @vitest-environment jsdom
// CK-185: a game in a pop-up's list has its scores beside the teams, the winner's side bold, then "W +3" / "L −5".
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { CellGamesList } from '../src/components/StandingsGames';
import { GameLine, resultText } from '../src/slate/GameLine';
import { dataOf, game, TEAM } from './synthetic';

afterEach(cleanup);
const mk = (date: string, away: number, home: number, final?: [number, number], raw = {}) => game({ date, utc: `${date}T23:00:00Z`, away, home, final, raw });
const HOME_WIN = mk('2026-11-04', TEAM.DEN, TEAM.BOS, [104, 107]);
const AWAY_WIN = mk('2026-11-06', TEAM.BOS, TEAM.LAL, [120, 108]);
const OT_LOSS = mk('2026-11-08', TEAM.MIA, TEAM.BOS, [102, 97], { gameStatusText: 'Final/OT' });
const TO_COME = mk('2026-11-20', TEAM.NYK, TEAM.BOS);

const parts = (g: typeof HOME_WIN) => {
  cleanup();
  render(<GameLine game={g} />);
  const el = screen.getByTestId('game-line');
  const cls = (won: string) => [...el.querySelectorAll(won)].map((x) => x.textContent);
  return { text: el.textContent!.trim(), won: cls('.ck-gl-won'), lost: cls('.ck-gl-lost') };
};

describe('GameLine', () => {
  it('a home win, an away win, an OT game, a game to come', () => {
    expect(parts(HOME_WIN)).toEqual({ text: 'DEN 104 @ 107 BOS', won: ['107', 'BOS'], lost: ['DEN', '104'] });
    expect(parts(AWAY_WIN)).toEqual({ text: 'BOS 120 @ 108 LAL', won: ['BOS', '120'], lost: ['108', 'LAL'] });
    expect(parts(OT_LOSS)).toEqual({ text: 'MIA 102 @ 97 BOS', won: ['MIA', '102'], lost: ['97', 'BOS'] });
    expect(parts(TO_COME)).toEqual({ text: 'NYK @ BOS', won: [], lost: [] });
  });
  it('the result from one team’s side', () => {
    expect([HOME_WIN, AWAY_WIN, OT_LOSS, TO_COME].map((g) => resultText(g, TEAM.BOS))).toEqual(['W +3', 'W +12', 'L −5', undefined]);
    expect(resultText(HOME_WIN, TEAM.DEN)).toBe('L −3');
  });
});

it('the Standings cells’ games read the same: the game, the day, the result', () => {
  render(<CellGamesList data={dataOf([HOME_WIN, OT_LOSS])} teamId={TEAM.BOS} cell="wl" games={[OT_LOSS, HOME_WIN]} />);
  expect([...screen.getByTestId('st-games').querySelectorAll('li')].map((li) => li.textContent)).toEqual(['MIA 102 @ 97 BOSSun, Nov 8L −5 OT', 'DEN 104 @ 107 BOSWed, Nov 4W +3']);
});
