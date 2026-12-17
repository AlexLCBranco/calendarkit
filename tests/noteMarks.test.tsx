// @vitest-environment jsdom
// CK-106: the note mark's three dots (PRE / LIVE / POST) for every mix of filled spaces; blank text is no note (no
// mark); the "Notes" hover lines where a place has no room; the "Note marks" setting (on by default, only "off"
// remembered); the mark is drawn only with a pop-up host on the page, reads the page's one notes store, and its hover
// lists the filled spaces only, in order, with the game's line on top.

import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { filledSlots, hasNoteText, NOTE_MARKS_KEY, noteDots, noteMarksSetting, noteTipLines, setNoteMarks } from '../src/slate/noteMarks';
import { closeNotes, NoteMark, NotePopHost } from '../src/slate/NoteMark';
import { localNotesStore, NOTES_KEY, resetLocalNotesStore } from '../src/slate/notes';
import { data } from './feed';

const note = (pre: string, live: string, post: string) => ({ pre, live, post });

describe('noteDots / hasNoteText', () => {
  it('a dot per space, filled where it has text, for every mix', () => {
    for (let mask = 0; mask < 8; mask++) {
      const want: [boolean, boolean, boolean] = [!!(mask & 1), !!(mask & 2), !!(mask & 4)];
      const n = note(want[0] ? 'p' : '', want[1] ? 'l' : '', want[2] ? 'q' : '');
      expect(noteDots(n), `mask ${mask}`).toEqual(want);
      expect(hasNoteText(n), `mask ${mask}`).toBe(mask > 0);
      expect(filledSlots(n), `mask ${mask}`).toEqual((['pre', 'live', 'post'] as const).filter((_, i) => want[i]));
    }
  });

  it('blank or whitespace-only text is no note: no dot, no mark', () => {
    const n = note('   ', '\n\t', ' \n ');
    expect(noteDots(n)).toEqual([false, false, false]);
    expect(hasNoteText(n)).toBe(false);
    expect(noteDots(note(' x ', ' ', ''))).toEqual([true, false, false]);
  });

  it('the hover lines instead of a mark: "Notes", then each filled space in order, trimmed; none without text', () => {
    expect(noteTipLines(note(' Watch the starters ', '', 'Won by 20'))).toEqual(['Notes', 'PRE: Watch the starters', 'POST: Won by 20']);
    expect(noteTipLines(note(' ', '', ''))).toEqual([]);
  });
});

describe('"Note marks" setting', () => {
  afterEach(() => setNoteMarks(true));
  it('on by default; off is remembered, on removes the key', () => {
    localStorage.removeItem(NOTE_MARKS_KEY);
    expect(noteMarksSetting.get()).toBe(true);
    setNoteMarks(false);
    expect(localStorage.getItem(NOTE_MARKS_KEY)).toBe('off');
    setNoteMarks(true);
    expect(localStorage.getItem(NOTE_MARKS_KEY)).toBeNull();
  });
});

describe('NoteMark', () => {
  const [a, b, c] = data.byDate.get('2026-10-23')!;
  beforeEach(() => {
    localStorage.setItem(NOTES_KEY, JSON.stringify({ [a!.gameId]: { pre: 'Pre text', live: '', post: 'Post text', shown: 'pre' }, [b!.gameId]: { pre: '  ', live: '\n', post: '', shown: 'pre', marks: ['watched-live'] } }));
    resetLocalNotesStore();
  });
  afterEach(() => {
    act(() => closeNotes());
    cleanup();
    localStorage.clear();
    resetLocalNotesStore();
    setNoteMarks(true);
  });
  const marks = (games = [a!, b!, c!]) => (
    <>
      {games.map((g) => (
        <NoteMark key={g.gameId} game={g} />
      ))}
    </>
  );

  it('drawn only with a pop-up host on the page', () => {
    const alone = render(marks()).container;
    expect(alone.querySelectorAll('[data-testid="note-mark"]')).toHaveLength(0);
    cleanup();
    const hosted = render(
      <>
        {marks()}
        <NotePopHost />
      </>,
    ).container;
    // a: PRE and POST; b: blank spaces only (no mark); c: no note
    const ms = hosted.querySelectorAll<HTMLElement>('[data-testid="note-mark"]');
    expect([...ms].map((m) => [m.dataset.noteMark, m.dataset.dots])).toEqual([[a!.gameId, 'pre post']]);
    expect([...ms[0]!.querySelectorAll('.ck-note-dots i')].map((i) => i.hasAttribute('data-on'))).toEqual([true, false, true]);
    expect(ms[0]!.getAttribute('data-capture-exclude')).toBe('true');
  });

  it('follows the store: a note written elsewhere shows at once; the setting off hides every mark', () => {
    const { container } = render(
      <>
        {marks()}
        <NotePopHost />
      </>,
    );
    act(() => localNotesStore().set(c!.gameId, { live: 'Live text' }, true));
    expect([...container.querySelectorAll<HTMLElement>('[data-testid="note-mark"]')].map((m) => m.dataset.dots)).toEqual(['pre post', 'live']);
    act(() => setNoteMarks(false));
    expect(container.querySelectorAll('[data-testid="note-mark"]')).toHaveLength(0);
  });

  it('hover: the game\'s line, then the filled spaces only, in order; a click pins it with the three spaces as buttons', () => {
    const { container } = render(
      <>
        {marks()}
        <NotePopHost />
      </>,
    );
    const m = container.querySelector<HTMLElement>('[data-testid="note-mark"]')!;
    act(() => void fireEvent.mouseEnter(m));
    const pop = () => container.querySelector<HTMLElement>('[data-testid="note-pop"]');
    expect(pop()).not.toBeNull();
    expect(pop()!.hasAttribute('data-pinned')).toBe(false);
    expect(pop()!.querySelector('[data-testid="note-pop-head"]')!.textContent).toContain(`${a!.awayTeam.teamTricode}`);
    expect([...pop()!.querySelectorAll<HTMLElement>('[data-testid="note-pop-slot"]')].map((s) => s.dataset.slot)).toEqual(['pre', 'post']);
    expect([...pop()!.querySelectorAll('[data-testid="note-pop-text"]')].map((t) => t.textContent)).toEqual(['Pre text', 'Post text']);
    act(() => void fireEvent.click(m));
    expect(pop()!.getAttribute('data-pinned')).toBe('true');
    expect(pop()!.querySelectorAll('[data-testid^="note-pop-open-"]')).toHaveLength(3);
    expect(pop()!.querySelectorAll('[data-testid="note-text"][contenteditable="true"]')).toHaveLength(2);
    // a second click on the mark closes it
    act(() => void fireEvent.click(m));
    expect(pop()).toBeNull();
  });
});
