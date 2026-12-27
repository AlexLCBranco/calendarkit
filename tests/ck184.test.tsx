// @vitest-environment jsdom
// CK-184: the free places of the Slate's last row: how many, the night's note and the "Tonight" card in them, and that
// card's numbers. Expected teams counted by hand from the raw feed (who plays the day before / after).
import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { tonightOf } from '../src/data/tonight';
import { slateFreeCells } from '../src/slate/layout';
import { createNotesStore } from '../src/slate/notes';
import { SlateDay } from '../src/slate/SlateCard';
import { data } from './feed';

afterEach(cleanup);
const NIGHT = '2026-11-11'; // 10 games
const codes = (list: { tricode: string }[]) => list.map((t) => t.tricode).join(' ');

describe('slateFreeCells', () => {
  it('5, 8, 9 and 10 games in 3 columns: 1, 1, 0, 2', () => {
    expect([5, 8, 9, 10].map((n) => slateFreeCells(n, 3))).toEqual([1, 1, 0, 2]);
  });
  it('none in one column or without games', () => {
    expect([slateFreeCells(7, 1), slateFreeCells(0, 3)]).toEqual([0, 0]);
  });
});

describe('tonightOf', () => {
  it('the games, national TV, both back-to-back nights and the teams off', () => {
    const t = tonightOf(data, NIGHT);
    expect([t.games, t.tv]).toEqual([10, 2]);
    expect(codes(t.first)).toBe('TOR WAS');
    expect(codes(t.second)).toBe('BOS MIL NYK OKC ORL POR UTA');
    expect(t.off).toHaveLength(10);
    const playing = data.byDate.get(NIGHT)!.flatMap((g) => [g.awayTeam.teamId, g.homeTeam.teamId]);
    expect(t.off.some((x) => playing.includes(x.teamId))).toBe(false);
  });
  it('a night with a team still to be decided names no teams off', () => {
    const [g, ...rest] = data.byDate.get(NIGHT)!;
    const open = { ...data, byDate: new Map(data.byDate).set(NIGHT, [{ ...g!, homeTeam: { ...g!.homeTeam, teamId: 0 } }, ...rest]) };
    expect(tonightOf(open, NIGHT).off).toEqual([]);
  });
});

describe('the grid', () => {
  const day = (n: number) => [...data.byDate].find(([, g]) => g.length === n)![0];
  const show = (date: string, more: object = {}) => render(<SlateDay data={data} date={date} width={1840} timeZone="UTC" cards marksColumn={createNotesStore()} fillRow={createNotesStore()} {...more} />);
  const last = () => [...document.querySelector('.ck-slate-grid')!.children].map((e) => (e as HTMLElement).dataset.testid ?? 'card').filter((x) => x !== 'card');
  it('one place: the note; two: the note, then Tonight; none: neither', () => {
    show(day(8));
    expect(last()).toEqual(['slate-header', 'day-note']);
    expect(document.querySelector('.ck-slate-grid')!.lastElementChild!.className).toContain('ck-daynote-cell');
    cleanup();
    show(NIGHT);
    expect(last()).toEqual(['slate-header', 'day-note', 'tonight']);
    expect(within(screen.getByTestId('tonight-second')).getAllByText(/^[A-Z]{3}$/)).toHaveLength(7);
    cleanup();
    show(day(9));
    expect(last()).toEqual(['slate-header']);
  });
  it('a host that does not ask for it keeps the places empty', () => {
    show(NIGHT, { fillRow: undefined });
    expect(last()).toEqual(['slate-header']);
  });
});
