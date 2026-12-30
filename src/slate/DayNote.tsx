// CK-182, CK-196: the day's own note, for words about the night and not about one game: one thin line between the Slate's
// header line and the first row of cards. It grows downward only while it is typed in; left, it is one line again and the
// rest is in its hover. One text per NBA day, saved like a game's note (notes.ts: the same store, by date). A host asks for
// it (SlateDay `dayNote`); the copy layout shown live (SlateCopy `editNotes`, the gauntlet's Slate widget) has it too.

import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type SyntheticEvent } from 'react';
import { wheelPastNote } from './NoteBox';
import type { SlateNotes } from './notes';
import { RichField, RichText } from './RichField';
import type { NoteFmt } from './richNote';

export const DAY_NOTE_HINT = 'Note for the night…';

/** The whole text as the line's tip, only where the line cuts it and never while it is typed in. Set as the pointer comes
    in (capture: before the host's tooltip reads it), so nothing is measured until then. */
function tipIfCut(e: SyntheticEvent<HTMLElement>) {
  const line = e.currentTarget;
  const text = line.querySelector<HTMLElement>('.ck-gnote-rich, .ck-daynote-static');
  const cut = !!text && !text.matches(':focus') && text.scrollHeight > text.clientHeight + 1;
  if (cut) line.setAttribute('data-tip', line.dataset.text!.trim());
  else line.removeAttribute('data-tip');
}

/**
 * `live`: in a host's live copy a click opens the line for typing, as its cards' notes do (NoteLive, whose test ids it
 * has: the gauntlet lets the presses on those through its canvas); else the line is always a field.
 */
export function DayNote({ store, date, live = false }: { store: SlateNotes; date: string; live?: boolean }) {
  const note = useSyncExternalStore(
    useCallback((fn: () => void) => store.subscribe(date, fn), [store, date]),
    () => store.get(date),
  );
  const [open, setOpen] = useState(false);
  const field = useRef<HTMLDivElement>(null);
  const typed = !live || open;
  const onChange = useCallback((pre: string, fmt: NoteFmt | undefined) => store.set(date, { pre, fmt }), [store, date]);
  useEffect(() => {
    const t = field.current;
    if (!typed || !t) return;
    // non-passive (React's onWheel can't preventDefault)
    t.addEventListener('wheel', wheelPastNote, { passive: false });
    return () => t.removeEventListener('wheel', wheelPastNote);
  }, [typed]);
  useEffect(() => {
    const t = field.current;
    if (!open || !t) return;
    t.focus({ preventScroll: true });
    // the caret at the end
    document.getSelection()?.selectAllChildren(t);
    document.getSelection()?.collapseToEnd();
  }, [open]);
  return (
    <div className="ck-daynote" data-testid="day-note" data-date={date} data-empty={note.pre ? undefined : ''} data-no-marquee="">
      {/* the hidden copy of the text gives the line its height while it is typed in; the field lies over it */}
      <span className="ck-daynote-grow" data-text={`${note.pre} `} data-hint={DAY_NOTE_HINT} onMouseOverCapture={tipIfCut} onFocusCapture={(e) => e.currentTarget.removeAttribute('data-tip')} {...(live ? { 'data-testid': 'note', 'data-editable': 'true', onClick: (e: SyntheticEvent<HTMLElement>) => (e.currentTarget.removeAttribute('data-tip'), setOpen(true)) } : {})}>
        {typed ? (
          <RichField
            key={date}
            note={note}
            slot="pre"
            fieldRef={field}
            testId={live ? 'note-text' : 'day-note-text'}
            label="Note for the night"
            onChange={onChange}
            onKeyDown={live ? (e) => e.key === 'Escape' && e.currentTarget.blur() : undefined}
            onBlur={() => {
              store.flush();
              if (field.current) field.current.scrollTop = 0;
              setOpen(false);
            }}
          />
        ) : (
          <span className="ck-daynote-static" data-testid="note-text">
            <RichText note={note} slot="pre" />
          </span>
        )}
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
