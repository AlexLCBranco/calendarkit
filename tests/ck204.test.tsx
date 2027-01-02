// @vitest-environment jsdom
// CK-204: the count of a road trip or a homestand on the plane and the house of the Slate's cards and the League List.
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { teamRuns, tripCount, tripOf, tripTipProps } from '../src/data/runs';
import { leagueFatigue } from '../src/data/fatigue';
import { Fatigue } from '../src/slate/Fatigue';
import { stripGamesOf } from '../src/slate/stripGames';
import { dataOf, game, TEAM } from './synthetic';

const { BOS, NYK, LAL } = TEAM;
const home = (date: string, raw = {}) => game({ date, utc: `${date}T23:30:00Z`, home: BOS, away: NYK, raw });
const away = (date: string) => game({ date, utc: `${date}T23:30:00Z`, home: LAL, away: BOS });
afterEach(cleanup);

const d = dataOf([home('2026-11-01'), away('2026-11-03'), away('2026-11-06'), away('2026-11-09'), away('2026-11-10'), away('2026-12-13'), home('2026-12-16'), home('2026-12-19'), away('2026-12-22')]);
const g = (date: string) => d.games.find((x) => x.dateEt === date)!;
const count = (date: string) => {
  const t = tripOf(d, BOS, g(date).gameId);
  return t && `${t.run.kind} ${tripCount(t)}`;
};

describe('tripOf', () => {
  it('the first, a middle and the last game of a trip; two in a row count, one does not', () => {
    expect(['2026-11-03', '2026-11-09', '2026-11-10'].map(count)).toEqual(['road 1/4', 'road 3/4', 'road 4/4']);
    expect(['2026-12-16', '2026-12-19'].map(count)).toEqual(['home 1/2', 'home 2/2']);
    expect(['2026-11-01', '2026-12-13', '2026-12-22'].map(count)).toEqual([undefined, undefined, undefined]);
  });
  it('leaves the Team Calendar at three in a row', () => {
    expect(teamRuns(d, BOS).runs.map((r) => r.games.length)).toEqual([4]);
  });
  it('the pop-up: one line, and a square per game, each with its opponent', () => {
    const p = tripTipProps(tripOf(d, BOS, g('2026-11-09').gameId)!);
    expect(p['data-tip']).toBe('BOS · road trip, game 3 of 4');
    expect(p['data-tip-days']).toBe('2026-11-03:g 2026-11-06:g 2026-11-09:t 2026-11-10:g');
    expect([...stripGamesOf(d)(p['data-tip-games'].split(' '))!.values()].map((x) => [x.home, x.opponent])).toEqual(Array(4).fill([false, 'LAL']));
  });
});

describe('the mark', () => {
  const show = (date: string) => render(<Fatigue f={leagueFatigue(d).get(g(date).gameId)?.get(BOS)} trip={tripOf(d, BOS, g(date).gameId)} team="BOS" shortChip />).container;
  it('no back-to-back: the icon and the count, in place of the two nights', () => {
    const c = show('2026-11-06');
    expect(c.querySelector('.ck-fx-trip')!.textContent).toBe('2/4');
    expect(c.querySelectorAll('.ck-fx-icon')).toHaveLength(1);
    expect(c.querySelector('[role=img]')!.getAttribute('aria-label')).toContain('road trip, game 2 of 4');
  });
  it('a back-to-back keeps its two nights, the count is on tonight’s', () => {
    for (const [date, nth, text] of [['2026-11-09', 0, '3/4'], ['2026-11-10', 1, '4/4']] as const) {
      const icons = [...show(date).querySelectorAll('.ck-fx-icon')];
      expect(icons.map((i) => i.textContent)).toEqual(nth ? ['', text] : [text, '']);
      expect(icons[nth]!.className).toContain('ck-fx-tonight');
      cleanup();
    }
  });
});
