// @vitest-environment jsdom
// CK-170: a team's seven games around one, and the strip its name opens on a Slate card. Private only.
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { CalendarView } from '../src/components/CalendarView';
import { gamesAround } from '../src/data/teamAround';
import { TEAMS } from '../src/data/teams';
import { TeamAround } from '../src/slate/teamAround';
import { dataOf, game as mk } from './synthetic';

afterEach(cleanup);

const ID = Object.fromEntries(TEAMS.map((t) => [t.tricode, t.id])) as Record<string, number>;
const game = (s: Omit<Parameters<typeof mk>[0], 'utc'>) => mk({ ...s, utc: `${s.date}T23:30:00Z` } as Parameters<typeof mk>[0]);
// BOS: nine games; the first four are over (final = [away, home]); Nov 5 and 6 are a back-to-back; one game is not theirs
const G = [
  game({ date: '2026-11-01', home: ID.BOS!, away: ID.NYK!, final: [99, 111] }),
  game({ date: '2026-11-03', home: ID.DEN!, away: ID.BOS!, final: [104, 118] }),
  game({ date: '2026-11-05', home: ID.LAL!, away: ID.BOS!, final: [120, 108] }),
  game({ date: '2026-11-06', home: ID.BOS!, away: ID.ATL!, final: [97, 101] }),
  game({ date: '2026-11-06', home: ID.MIA!, away: ID.ORL! }),
  game({ date: '2026-11-09', home: ID.MIA!, away: ID.BOS! }),
  game({ date: '2026-11-11', home: ID.BOS!, away: ID.CHI! }),
  game({ date: '2026-11-13', home: ID.BOS!, away: ID.PHI! }),
  game({ date: '2026-11-15', home: ID.TOR!, away: ID.BOS! }),
  game({ date: '2026-11-17', home: ID.BOS!, away: ID.CLE! }),
];
const data = dataOf(G);
const BOS = G.filter((g) => [g.homeTeam.teamId, g.awayTeam.teamId].includes(ID.BOS!));
const days = (at: number) => gamesAround(data, ID.BOS!, BOS[at]!.gameId).map((a) => (a.current ? `[${a.game.dateEt.slice(8)}]` : a.game.dateEt.slice(8)));

describe('gamesAround', () => {
  it('mid-season: three before, the game, three after', () => expect(days(4)).toEqual(['03', '05', '06', '[09]', '11', '13', '15']));
  it('game 2 of the season: the one before it, three after', () => expect(days(1)).toEqual(['01', '[03]', '05', '06', '09']));
  it('the last game: three before, none after', () => expect(days(8)).toEqual(['11', '13', '15', '[17]']));
  it('the days without a game between two games, none for a back-to-back', () => expect(gamesAround(data, ID.BOS!, BOS[4]!.gameId).map((a) => a.restBefore)).toEqual([0, 1, 0, 2, 1, 1, 1]));
  it('nothing for a game the team does not play', () => expect(gamesAround(data, ID.BOS!, G[4]!.gameId)).toEqual([]));
});

it('each game: date, "vs" / "@", the score or the start time, its chips without a pop-up of their own, its page', () => {
  render(<TeamAround data={data} teamId={ID.BOS!} gameId={BOS[4]!.gameId} timeZone="UTC" gameLink={(g) => `https://example.test/${g.gameId}`} />);
  const cells = screen.getAllByTestId('around-game');
  const text = (i: number) => cells[i]!.textContent!;
  expect(cells).toHaveLength(7);
  expect(text(0)).toMatch(/^Tue, Nov 3@DENL 118–104/);
  expect(cells[1]!.querySelector('[data-result="win"]')!.textContent).toBe('W 120–108');
  expect(cells[0]!.querySelector('[data-result="loss"]')!.textContent).toBe('L 118–104');
  expect(text(2)).toContain('vsATL');
  expect(text(2)).toContain('B2B');
  expect(cells[3]!.hasAttribute('data-current')).toBe(true);
  expect(text(3)).toContain('23:30');
  expect(cells.filter((c) => c.hasAttribute('data-current'))).toHaveLength(1);
  expect(screen.getAllByTestId('around-rest')).toHaveLength(6);
  // a chip with the floating tooltip's mark would close this pop-up when the pointer reaches it
  expect(document.querySelectorAll('[data-tip]')).toHaveLength(0);
  expect(cells[3]!.querySelector('a')!.getAttribute('href')).toBe(`https://example.test/${BOS[4]!.gameId}`);
});

it('a Slate card\'s team name and logo open it; the record keeps its own tooltip', () => {
  const { container } = render(<CalendarView data={data} size={{ width: 1920, height: 1000 }} now={Date.parse('2026-11-09T15:00:00Z')} timeZone="UTC" initial={{ date: '2026-11-09', layout: 'slate' }} />);
  const row = container.querySelector(`.ck-slate-card[data-game-id="${BOS[4]!.gameId}"] [data-side="away"]`)!;
  for (const cls of ['.ck-slate-name', '.ck-logo-backing']) {
    fireEvent.mouseOver(row.querySelector(cls)!);
    expect(screen.getAllByTestId('around-game'), cls).toHaveLength(7);
  }
  fireEvent.mouseOver(row.querySelector('.ck-slate-rec')!);
  expect(screen.queryByTestId('around-popup')).toBeNull();
});
