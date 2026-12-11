// @vitest-environment jsdom
// CK-56: styled notes — an old plain note reads as it was; a styled one is saved as its plain text plus segments and
// read back; segments that no longer match the text (a writer that doesn't know them) fall back to plain text; the
// editor's DOM round-trips (line breaks, the final placeholder <br>, our spans), and text never goes in as HTML.

import { describe, expect, it } from 'vitest';
import { fromSegs, normalizeSegs, readDom, readSegs, renderSegs, segsFor } from '../src/slate/richNote';
import { createNotesStore, mergeNotes, NOTES_KEY, parseNotes, type NotesMap } from '../src/slate/notes';

const ID = '0022600123';

describe('segments', () => {
  it('an old plain note: its text, plain', () => {
    expect(segsFor('fade the road dog', undefined)).toEqual(['fade the road dog']);
    expect(segsFor('', undefined)).toEqual([]);
    expect(parseNotes({ [ID]: { pre: 'x', live: '', post: '', shown: 'pre' } })[ID]!.fmt).toBeUndefined();
  });
  it('saved as plain text + segments only when something is styled; read back the same', () => {
    expect(fromSegs(['plain ', 'text'])).toEqual({ text: 'plain text' });
    const saved = fromSegs(['fade the ', ['road dog', { c: 'red' }], ' tonight']);
    expect(saved).toEqual({ text: 'fade the road dog tonight', fmt: ['fade the ', ['road dog', { c: 'red' }], ' tonight'] });
    expect(segsFor(saved.text, saved.fmt)).toEqual(saved.fmt);
  });
  it('segments that are not the text any more are ignored (plain text shown)', () => {
    expect(segsFor('fade the road dog TONIGHT', ['fade the ', ['road dog', { c: 'red' }], ' tonight'])).toEqual(['fade the road dog TONIGHT']);
  });
  it('tidy: empty segments dropped, same styles joined, unknown colours and stray keys dropped', () => {
    expect(normalizeSegs(['a', '', ['b', { b: 1 }], ['c', { b: 1 }], ['d', {}]])).toEqual(['a', ['bc', { b: 1 }], 'd']);
    expect(readSegs(['a', ['b', { c: 'pink', x: 1 }], ['c', { c: 'blue', u: true }]])).toEqual(['ab', ['c', { c: 'blue', u: 1 }]]);
    expect(readSegs('nope')).toBeUndefined();
    expect(readSegs([1])).toBeUndefined();
  });
});

describe('stored with the note', () => {
  const mem = () => {
    const m = new Map<string, string>();
    return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) } as unknown as Storage;
  };
  it('saved and read back; a bad fmt makes the note invalid', () => {
    const s = mem();
    const store = createNotesStore(s, undefined);
    store.set(ID, { pre: 'GO big', fmt: { pre: [['GO', { c: 'green', b: 1 }], ' big'] } }, true);
    const back = createNotesStore(s, undefined).get(ID);
    expect(back.pre).toBe('GO big');
    expect(back.fmt).toEqual({ pre: [['GO', { c: 'green', b: 1 }], ' big'] });
    expect(JSON.parse(s.getItem(NOTES_KEY)!)[ID].fmt.pre[0]).toEqual(['GO', { c: 'green', b: 1 }]);
    expect(() => parseNotes({ [ID]: { pre: '', live: '', post: '', shown: 'pre', fmt: 'x' } })).toThrow();
  });
  it('import: a slot\'s styling goes with the text that wins', () => {
    const ours: NotesMap = { [ID]: { pre: 'ours', live: 'kept', post: '', shown: 'pre', fmt: { pre: [['ours', { i: 1 }]], live: [['kept', { u: 1 }]] } } };
    const theirs = { [ID]: { pre: 'theirs', live: '', post: '', shown: 'pre' as const } };
    expect(mergeNotes(ours, theirs)[ID]!.fmt).toEqual({ live: [['kept', { u: 1 }]] });
  });
});

describe('the editor\'s DOM', () => {
  const box = () => document.createElement('div');
  it('round trip: lines, a final empty line, styled spans', () => {
    for (const segs of [['one\ntwo'], ['ends with a break\n'], ['a ', ['red', { c: 'red' }], '\nb']] as const) {
      const d = box();
      renderSegs(d, segs as never);
      expect(readDom(d).map((s) => (typeof s === 'string' ? s : s[0])).join('')).toBe((segs as readonly (string | [string])[]).map((s) => (typeof s === 'string' ? s : s[0])).join(''));
    }
  });
  it('text goes in as text, never as HTML', () => {
    const d = box();
    renderSegs(d, ['<b>not bold</b><img src=x onerror=alert(1)>']);
    expect(d.querySelector('b, img')).toBeNull();
    expect(d.textContent).toBe('<b>not bold</b><img src=x onerror=alert(1)>');
  });
  it('the browser\'s own line markup (a <div> per line, a placeholder <br>) reads as line breaks', () => {
    const d = box();
    d.innerHTML = 'first<div>second</div><div><br></div>';
    expect(readDom(d)).toEqual(['first\nsecond\n']);
  });
});
