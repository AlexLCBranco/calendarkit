// @vitest-environment jsdom
// CK-196: the night's facts in the Slate's header line, its note as one line over the cards, nothing after the cards.
// Expected teams counted by hand from the raw feed (who plays the day before).
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { nightFacts, tonightOf } from '../src/data/tonight';
import { hasNationalTv } from '../src/data/model';
import { createNotesStore } from '../src/slate/notes';
import { SlateCopy, SlateDay } from '../src/slate/SlateCard';
import { data } from './feed';

afterEach(cleanup);
const NIGHT = '2026-11-11'; // 10 games
const nights = [...data.byDate].map(([d]) => d);

describe('the facts', () => {
  it('games, national TV, the second nights, the teams off', () => {
    const f = nightFacts(tonightOf(data, NIGHT));
    expect([f.games, ...f.more]).toEqual(['10 games', '2 on TV', '2nd night: BOS MIL NYK OKC ORL POR UTA']);
    expect(f.off).toMatch(/^Not playing:( [A-Z]{3}){10}$/);
    const playing = data.byDate.get(NIGHT)!.flatMap((g) => [g.awayTeam.teamTricode, g.homeTeam.teamTricode]);
    expect(f.off!.slice(13).split(' ').filter((t) => playing.includes(t))).toEqual([]);
  });
  it('a night without TV games, and one without second nights, leave that part out', () => {
    const noTv = nights.find((d) => !data.byDate.get(d)!.some(hasNationalTv))!;
    expect(nightFacts(tonightOf(data, noTv)).more.join()).not.toContain('on TV');
    const none = nights.find((d) => tonightOf(data, d).second.length === 0)!;
    expect(nightFacts(tonightOf(data, none)).more.join()).not.toContain('2nd night');
    expect(nightFacts({ games: 1, tv: 0, second: [], off: [] })).toEqual({ games: '1 game', more: [], off: undefined });
  });
  it('a night with a team still to be decided names no teams off', () => {
    const [g, ...rest] = data.byDate.get(NIGHT)!;
    const open = { ...data, byDate: new Map(data.byDate).set(NIGHT, [{ ...g!, homeTeam: { ...g!.homeTeam, teamId: 0 } }, ...rest]) };
    expect(nightFacts(tonightOf(open, NIGHT)).off).toBeUndefined();
  });
});

const TEXT = 'SLATE · Wed, Nov 11 · NBA · 10 games · 2 on TV · 2nd night: BOS MIL NYK OKC ORL POR UTA';
const others = () => [...document.querySelector('.ck-slate-grid')!.children].flatMap((e) => ((e as HTMLElement).classList.contains('ck-slate-card') ? [] : [(e as HTMLElement).dataset.testid]));

describe('on the Slate', () => {
  it('the header line, the note under it, then only cards, also with the notes hidden', () => {
    for (const notes of [undefined, createNotesStore()]) {
      render(<SlateDay data={data} date={NIGHT} width={1840} timeZone="UTC" cards notes={notes} dayNote={createNotesStore()} />);
      expect(others()).toEqual(['slate-header', 'day-note']);
      expect(document.querySelector('.ck-slate-grid')!.lastElementChild!.className).toContain('ck-slate-card');
      expect(screen.getByTestId('slate-header').textContent).toContain(TEXT);
      expect(screen.getByTestId('slate-facts-games').dataset.tip).toMatch(/^Not playing: /);
      cleanup();
    }
  });
  it('the whole night’s facts under a filter', () => {
    render(<SlateDay data={data} date={NIGHT} width={1840} timeZone="UTC" tvOnly />);
    expect(screen.getByTestId('slate-facts').textContent).toContain('10 games');
  });
});

describe('in the copy layout', () => {
  const games = data.byDate.get(NIGHT)!;
  const copy = (more: object, list = games) => render(<SlateCopy data={data} games={list} cols={2} cardWidth={600} timeZone="UTC" {...more} />);
  it('a picture has the facts and no empty note line; a selection of games has no facts', () => {
    copy({ notes: createNotesStore() });
    expect(screen.getByTestId('slate-header').textContent).toContain(TEXT);
    expect(screen.queryByTestId('day-note')).toBeNull();
    cleanup();
    copy({}, games.slice(0, 2));
    expect(screen.queryByTestId('slate-facts')).toBeNull();
  });
  it('shown live (the whiteboard): the note’s line opens on a click and saves; one game alone has none', () => {
    const store = createNotesStore();
    copy({ notes: store, editNotes: true });
    const line = within(screen.getByTestId('day-note'));
    fireEvent.click(line.getByTestId('note'));
    const field = line.getByTestId('note-text');
    expect(document.activeElement).toBe(field);
    field.textContent = 'Four games';
    fireEvent.input(field);
    fireEvent.blur(field);
    expect(store.get(NIGHT).pre).toBe('Four games');
    expect(line.getByTestId('note-text').isContentEditable || line.getByTestId('note-text').hasAttribute('contenteditable')).toBe(false);
    expect(line.getByTestId('note-text').textContent).toBe('Four games');
    cleanup();
    copy({ editNotes: true });
    expect(screen.queryByTestId('day-note')).toBeNull(); // notes hidden there: no line
    cleanup();
    copy({ notes: store, editNotes: true }, games.slice(0, 1));
    expect(screen.queryByTestId('day-note')).toBeNull();
  });
});
