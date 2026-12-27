// CK-182: the day's own note, for words about the night and not about one game: a strip between the Slate's header line and
// the first row of cards, one line tall when empty, growing with its text to three lines, then scrolling inside. One text
// per NBA day, saved like a game's note (notes.ts: the same store, by date). A host asks for it (SlateDay `dayNote`); the
// gauntlet's Slate widget does not yet. `cell` (CK-184): the same note in a free place of the last row, a card's size.

import { useCallback, useEffect, useRef, useSyncExternalStore } from 'react';
import { wheelPastNote } from './NoteBox';
import type { SlateNotes } from './notes';
import { RichField, RichText } from './RichField';
import type { NoteFmt } from './richNote';

export const DAY_NOTE_HINT = 'Note for the night…';

export function DayNote({ store, date, cell = false }: { store: SlateNotes; date: string; cell?: boolean }) {
  const note = useSyncExternalStore(
    useCallback((fn: () => void) => store.subscribe(date, fn), [store, date]),
    () => store.get(date),
  );
  const field = useRef<HTMLDivElement>(null);
  const onChange = useCallback((pre: string, fmt: NoteFmt | undefined) => store.set(date, { pre, fmt }), [store, date]);
  // non-passive (React's onWheel can't preventDefault)
  useEffect(() => {
    const t = field.current;
    t?.addEventListener('wheel', wheelPastNote, { passive: false });
    return () => t?.removeEventListener('wheel', wheelPastNote);
  }, []);
  return (
    <div className={cell ? 'ck-daynote ck-daynote-cell' : 'ck-daynote'} data-testid="day-note" data-date={date} data-empty={note.pre ? undefined : ''} data-no-marquee="">
      {/* the hidden copy of the text gives the strip its height; the field lies over it */}
      <span className="ck-daynote-grow" data-text={`${note.pre} `} data-hint={DAY_NOTE_HINT}>
        <RichField key={date} note={note} slot="pre" fieldRef={field} testId="day-note-text" label="Note for the night" onChange={onChange} onBlur={() => store.flush()} />
      </span>
    </div>
  );
}

/** The day's note in a copied picture: the whole text; nothing without text. */
export function DayNoteCopy({ store, date }: { store: SlateNotes; date: string }) {
  const note = store.get(date);
  if (!note.pre.trim()) return null;
  return (
    <div className="ck-daynote ck-daynote-copy" data-testid="day-note">
      <RichText note={note} slot="pre" />
    </div>
  );
}
