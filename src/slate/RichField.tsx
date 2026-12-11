// A note's text field, where words can be styled (CK-56): an editable box (no editor library: the browser's own
// editing and formatting commands), read back into segments (richNote.ts) on every change. While part of the text is
// selected, a small bar floats above the selection: six colours, bold, italic, underline, strikethrough, highlight —
// only the selected words change. Enter adds a line; a paste comes in as plain text.

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type Ref } from 'react';
import { fromSegs, HIGHLIGHT_CSS, NOTE_COLORS, readDom, renderSegs, segsFor, segText, styleCss, type NoteFmt, type Seg } from './richNote';
import type { GameNote, Slot } from './notes';

/** Runs a formatting command on the selection, with inline styles (not <b> / <font> tags). */
function format(cmd: string, value?: string) {
  document.execCommand?.('styleWithCSS', false, 'true');
  document.execCommand?.(cmd, false, value);
}

const BAR_H = 34;

/** The bar over a selection inside `field` (fixed, so it takes no room); hidden without one. */
function StyleBar({ field, onApply }: { field: React.RefObject<HTMLDivElement | null>; onApply: () => void }) {
  const [at, setAt] = useState<{ left: number; top: number }>();
  const [, redraw] = useState(0);
  useEffect(() => {
    const update = () => {
      const f = field.current;
      const sel = document.getSelection();
      if (!f || !sel || sel.isCollapsed || !sel.rangeCount || document.activeElement !== f || !f.contains(sel.anchorNode) || !f.contains(sel.focusNode)) return setAt(undefined);
      const r = sel.getRangeAt(0).getBoundingClientRect();
      const top = r.top - BAR_H - 6 >= 4 ? r.top - BAR_H - 6 : r.bottom + 6;
      setAt({ left: Math.max(4, Math.min(r.left, window.innerWidth - 330)), top });
      redraw((n) => n + 1);
    };
    document.addEventListener('selectionchange', update);
    const f = field.current;
    f?.addEventListener('blur', update);
    window.addEventListener('scroll', update, true);
    return () => {
      document.removeEventListener('selectionchange', update);
      f?.removeEventListener('blur', update);
      window.removeEventListener('scroll', update, true);
    };
  }, [field]);
  if (!at) return null;
  const apply = (cmd: string, value?: string) => {
    format(cmd, value);
    onApply();
  };
  const state = (cmd: string) => (document.queryCommandState?.(cmd) ?? false);
  // highlighted: a highlight inside the note around the selection's start (the browser's own answer counts the note
  // box's background as one)
  const lit = (() => {
    const sel = document.getSelection();
    const f = field.current;
    if (!sel?.rangeCount || !f) return false;
    const r = sel.getRangeAt(0);
    let n: Node | null = r.startContainer;
    if (n.nodeType === 1 && r.startOffset < n.childNodes.length) n = n.childNodes[r.startOffset]!;
    for (let e = n.nodeType === 1 ? (n as HTMLElement) : n.parentElement; e && e !== f; e = e.parentElement) {
      const bg = e.style.backgroundColor;
      if (bg && bg !== 'transparent' && bg !== 'rgba(0, 0, 0, 0)' && bg !== 'initial') return true;
    }
    return false;
  })();
  const keep = (e: React.MouseEvent) => e.preventDefault(); // the selection stays where it is
  const btn = (key: string, label: string, title: string, on: boolean, run: () => void, style?: CSSProperties) => (
    <button key={key} type="button" className="ck-style-btn" data-testid={`style-${key}`} title={title} aria-label={title} aria-pressed={on} onMouseDown={keep} onClick={run} style={style}>
      {label}
    </button>
  );
  return (
    <div className="ck-style-bar" role="toolbar" aria-label="Style the selected words" data-testid="style-bar" data-capture-exclude="true" style={{ left: at.left, top: at.top }}>
      {NOTE_COLORS.map((c) => (
        <button key={c.id} type="button" className="ck-style-swatch" data-testid={`style-color-${c.id}`} title={c.label} aria-label={`${c.label} text`} onMouseDown={keep} onClick={() => apply('foreColor', c.css)} style={{ background: c.css }} />
      ))}
      <span className="ck-style-sep" />
      {btn('bold', 'B', 'Bold', state('bold'), () => apply('bold'), { fontWeight: 800 })}
      {btn('italic', 'I', 'Italic', state('italic'), () => apply('italic'), { fontStyle: 'italic' })}
      {btn('underline', 'U', 'Underline', state('underline'), () => apply('underline'), { textDecoration: 'underline' })}
      {btn('strike', 'S', 'Strikethrough', state('strikeThrough'), () => apply('strikeThrough'), { textDecoration: 'line-through' })}
      {btn('highlight', 'H', 'Highlight', lit, () => apply('hiliteColor', lit ? 'transparent' : HIGHLIGHT_CSS), { background: HIGHLIGHT_CSS })}
    </div>
  );
}

/**
 * The field for one slot of a game's note. It is drawn from the note only when what it shows differs from it (another
 * tab's save, a slot switch, an import): typing never redraws it, so the caret stays.
 */
export function RichField({ note, slot, onChange, label, fieldRef, onKeyDown, onBlur }: { note: GameNote; slot: Slot; /** the slot's new text and the note's new fmt */ onChange: (text: string, fmt: NoteFmt | undefined) => void; label: string; fieldRef?: Ref<HTMLDivElement>; onKeyDown?: (e: KeyboardEvent<HTMLDivElement>) => void; onBlur?: () => void }) {
  const el = useRef<HTMLDivElement | null>(null);
  const segs = segsFor(note[slot], note.fmt?.[slot]);
  const key = JSON.stringify(segs);
  useLayoutEffect(() => {
    const d = el.current;
    if (d && JSON.stringify(readDom(d)) !== key) renderSegs(d, JSON.parse(key) as Seg[]);
  }, [key]);
  const noteRef = useRef(note);
  noteRef.current = note;
  const emit = useCallback(() => {
    const d = el.current;
    if (!d) return;
    const { text, fmt } = fromSegs(readDom(d));
    const all: NoteFmt = { ...noteRef.current.fmt };
    if (fmt) all[slot] = fmt;
    else delete all[slot];
    onChange(text, Object.keys(all).length ? all : undefined);
  }, [slot, onChange]);
  const setRef = (d: HTMLDivElement | null) => {
    el.current = d;
    if (typeof fieldRef === 'function') fieldRef(d);
    else if (fieldRef) (fieldRef as React.RefObject<HTMLDivElement | null>).current = d;
  };
  return (
    <>
      <div
        ref={setRef}
        className="ck-gnote-text ck-gnote-rich"
        data-testid="note-text"
        contentEditable
        suppressContentEditableWarning
        role="textbox"
        aria-multiline="true"
        aria-label={label}
        spellCheck={false}
        onInput={emit}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.ctrlKey && !e.metaKey && !e.altKey) {
            e.preventDefault();
            document.execCommand?.('insertLineBreak');
          }
          onKeyDown?.(e);
        }}
        onPaste={(e) => {
          e.preventDefault();
          document.execCommand?.('insertText', false, e.clipboardData.getData('text/plain'));
        }}
        onDrop={(e) => e.preventDefault()}
        onBlur={onBlur}
      />
      <StyleBar field={el} onApply={emit} />
    </>
  );
}

/** A slot's text as shown in a copy: its styled words as spans, line breaks kept (the box is pre-wrap). */
export function RichText({ note, slot }: { note: GameNote; slot: Slot }) {
  return (
    <>
      {segsFor(note[slot], note.fmt?.[slot]).map((s, k) =>
        typeof s === 'string' ? (
          s
        ) : (
          <span key={k} style={styleCss(s[1]) as CSSProperties} data-style="">
            {segText(s)}
          </span>
        ),
      )}
    </>
  );
}
