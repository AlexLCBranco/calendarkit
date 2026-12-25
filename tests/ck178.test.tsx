// @vitest-environment jsdom
// CK-178: a back-to-back's pop-up (and a break's) draws the games around tonight's as day squares: from the game before to
// the one after, one row over a 3-in-4 stretch too, a long break cut in its middle.
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { CalendarView } from '../src/components/CalendarView';
import { laneTip } from '../src/components/MatchupView';
import { dayRow, ROW_MAX } from '../src/data/dayRow';
import { leagueFatigue } from '../src/data/fatigue';
import { teamGames } from '../src/data/model';
import { opponentSituation } from '../src/data/opponent';
import { TEAMS } from '../src/data/teams';
import { stripGamesOf } from '../src/slate/stripGames';
import { data } from './feed';
import { dataOf, game as mk, TEAM } from './synthetic';

afterEach(cleanup);

const g = (date: string, home: number, away: number, more: object = {}) => mk({ date, utc: `${date}T23:00:00Z`, home, away, ...more });
const { BOS, NYK, LAL, DEN, MIA } = TEAM;
const row = (d: ReturnType<typeof dataOf>, id: string, team: number = BOS) => leagueFatigue(d).get(id)!.get(team)!;

// BOS: Dec 23 (played), then Dec 26 and 27
const last = g('2026-12-23', BOS, LAL, { final: [100, 110] });
const one = g('2026-12-26', BOS, DEN);
const two = g('2026-12-27', NYK, BOS);
const D = dataOf([last, one, two]);

describe('the row of days', () => {
  it('a first night after three days off: Dec 23, two empty days, the pair', () => {
    expect(row(D, one.gameId).days).toBe('2026-12-23:g 2026-12-24:r 2026-12-25:r 2026-12-26:tb 2026-12-27:gb');
    expect(row(D, one.gameId).games).toBe(`team:${BOS} ${[last, one, two].map((x) => x.gameId).join(' ')}`);
    // the second night: the pair only (nothing before the first night is spoken of)
    expect(row(D, two.gameId).days).toBe('2026-12-26:gb 2026-12-27:tb');
  });

  it('the words that stay: the night, the travel, the record; no date, no matchup', () => {
    expect(row(D, one.gameId).tip).not.toMatch(/Dec|[A-Z]{3} @ [A-Z]{3}|days off/);
    expect(row(D, one.gameId).tip.split('\n')[0]).toBe('BOS — 1/2 · HA (1st night of a back-to-back)');
  });

  it('a back-to-back inside a 3-in-4: one row over all the days, the nights marked', () => {
    const G = [g('2026-12-01', BOS, LAL), g('2026-12-02', NYK, BOS), g('2026-12-04', BOS, MIA), g('2026-12-07', BOS, DEN)];
    expect(row(dataOf(G), G[0]!.gameId).days).toBe('2026-12-01:tb 2026-12-02:gb 2026-12-03:r 2026-12-04:g');
    expect(row(dataOf(G), G[2]!.gameId).days).toBe('2026-12-01:g 2026-12-02:g 2026-12-03:r 2026-12-04:t 2026-12-05:r 2026-12-06:r 2026-12-07:g');
  });

  it('a 12-day gap is cut to nine squares, the days left out said in the middle', () => {
    const G = [g('2026-12-01', BOS, LAL), g('2026-12-13', BOS, DEN), g('2026-12-14', NYK, BOS)];
    const days = dayRow(G, 1, BOS, { nights: ['2026-12-13', '2026-12-14'] })!.days.split(' ');
    expect(days.filter((d) => !d.includes(':x'))).toHaveLength(9);
    expect(days).toEqual(['2026-12-01:g', '2026-12-02:r', '2026-12-03:r', '2026-12-04:r', '2026-12-05:x5', '2026-12-10:r', '2026-12-11:r', '2026-12-12:r', '2026-12-13:tb', '2026-12-14:gb']);
  });

  it('the whole season: every day once and in order, over nine squares only where the games leave no long gap', () => {
    for (const t of TEAMS)
      for (const x of teamGames(data, t.id)) {
        const cells = row(data, x.gameId, t.id).days!.split(' ').map((c) => ({ date: c.slice(0, 10), kind: c[11]!, n: c[11] === 'x' ? Number(c.slice(12)) : 1 }));
        const at = `${t.tricode} ${x.dateEt}`;
        for (let i = 1; i < cells.length; i++) expect(Date.parse(cells[i]!.date) - Date.parse(cells[i - 1]!.date), at).toBe(cells[i - 1]!.n * 86_400_000);
        expect(cells.filter((c) => c.kind === 't').map((c) => c.date), at).toEqual([x.dateEt]);
        if (cells.filter((c) => c.kind !== 'x').length > ROW_MAX) expect(cells.map((c) => c.kind).join(''), at).not.toMatch(/rrr/);
      }
  });

  it('the same two teams twice in a row: the row is still the asked team’s', () => {
    const G = [g('2026-12-01', BOS, LAL), g('2026-12-02', BOS, LAL)];
    const d = dataOf(G);
    const of = (team: number) => [...stripGamesOf(d)(row(d, G[0]!.gameId, team).games!.split(' '))!.values()].map((s) => [s.home, s.opponent]);
    expect(of(BOS)).toEqual([[true, 'LAL'], [true, 'LAL']]);
    expect(of(LAL)).toEqual([[false, 'BOS'], [false, 'BOS']]);
  });
});

describe('the pop-up', () => {
  const NOW = Date.parse('2026-12-26T15:00:00Z');
  const squares = () => screen.getAllByTestId('tip-day').map((d) => [d.querySelector('.ck-tip-num')!.textContent, d.querySelector('.ck-tip-match')?.textContent?.trim() ?? '', d.dataset.kind, d.hasAttribute('data-b2b')]);

  it('Slate card: squares with the opponent, the played score in the win’s colour, no sentence', () => {
    const el = render(<CalendarView data={D} size={{ width: 1900, height: 870 }} now={NOW} timeZone="UTC" initial={{ mode: 'league', layout: 'slate', date: '2026-12-26' }} />).container;
    fireEvent.mouseOver(el.querySelector('.ck-slate-card [data-night="1"]')!);
    expect(squares().map(([day, , kind, b2b]) => [day, kind, b2b])).toEqual([['Dec 23', 'game', false], ['24', 'rest', false], ['25', 'rest', false], ['26', 'tonight', true], ['27', 'game', true]]);
    expect(squares()[4]![1]).toBe('@ NYK');
    expect(screen.getByTestId('tip-score').textContent).toBe('110-100');
    expect(screen.getByTestId('tip-score').closest('[data-result]')!.getAttribute('data-result')).toBe('win');
    expect(screen.getByTestId('tooltip').textContent).not.toMatch(/→ Dec|\(home\)|last played/);
  });

  it('a cut row says how many days off it leaves out, and the month again after them', () => {
    const G = [g('2026-12-28', BOS, LAL), g('2027-01-09', BOS, DEN), g('2027-01-10', NYK, BOS)];
    const el = render(<CalendarView data={dataOf(G)} size={{ width: 1900, height: 870 }} now={NOW} timeZone="UTC" initial={{ mode: 'league', layout: 'slate', date: '2027-01-09' }} />).container;
    fireEvent.mouseOver(el.querySelector('.ck-slate-card [data-night="1"]')!);
    expect(screen.getByTestId('tip-cut').textContent).toBe('… 5 days off');
    expect(squares().map(([day]) => day)).toEqual(['Dec 28', '29', '30', '31', 'Jan 6', '7', '8', '9', '10']);
  });

  it('the opponent’s marks: its own days, on its line and each of its marks; the two-schedules Calendar says whose they are', () => {
    const o = opponentSituation(D, two, NYK)!; // NYK's opponent is BOS on its 2nd night
    expect([o.days, o.games]).toEqual([row(D, two.gameId).days, row(D, two.gameId).games]);
    expect(laneTip(D, two, NYK).split('\n').at(-1)).toBe('BOS’s days:');
    expect(laneTip(D, last, BOS)).not.toContain('days:');
  });
});
