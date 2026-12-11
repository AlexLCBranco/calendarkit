// Styled notes: words of a note in a colour, bold, italic, underlined, struck through or highlighted. The note's text
// stays plain in its slot (`pre` / `live` / `post`: older readers keep working); the styled version is the slot's
// `fmt` — the text cut into segments, each plain or with a style. A `fmt` is used only while its segments put together
// are exactly the slot's text, so a writer that knows nothing of `fmt` (and changes the text) makes the note plain
// again rather than styled wrongly.

export const NOTE_COLORS = [
  { id: 'white', label: 'White', css: '#ffffff' },
  { id: 'red', label: 'Red', css: '#ff6b6b' },
  { id: 'yellow', label: 'Yellow', css: '#ffd34d' },
  { id: 'green', label: 'Green', css: '#4cd98a' },
  { id: 'blue', label: 'Blue', css: '#5aa9ff' },
  { id: 'grey', label: 'Grey', css: '#8b93a1' },
] as const;
export type NoteColor = (typeof NOTE_COLORS)[number]['id'];
export const HIGHLIGHT_CSS = 'rgba(255, 211, 77, 0.32)';

/** A segment's style: colour, bold, italic, underline, strikethrough, highlight (only what is on). */
export interface SegStyle {
  c?: NoteColor;
  b?: 1;
  i?: 1;
  u?: 1;
  s?: 1;
  h?: 1;
}
/** A plain segment is its text; a styled one [text, style]. */
export type Seg = string | [string, SegStyle];
export type NoteFmt = Partial<Record<'pre' | 'live' | 'post', Seg[]>>;

const COLOR_IDS = new Set<string>(NOTE_COLORS.map((c) => c.id));
const FLAGS = ['b', 'i', 'u', 's', 'h'] as const;

export const segText = (s: Seg) => (typeof s === 'string' ? s : s[0]);
const styleKey = (st?: SegStyle) => (st ? `${st.c ?? ''}${FLAGS.filter((f) => st[f]).join('')}` : '');
const isPlainStyle = (st?: SegStyle) => !styleKey(st);

/** A style, checked: known colour, flags set to 1; anything else dropped. undefined when nothing is on. */
export function cleanStyle(v: unknown): SegStyle | undefined {
  if (!v || typeof v !== 'object') return undefined;
  const o = v as Record<string, unknown>;
  const st: SegStyle = {};
  if (typeof o.c === 'string' && COLOR_IDS.has(o.c)) st.c = o.c as NoteColor;
  for (const f of FLAGS) if (o[f]) st[f] = 1;
  return isPlainStyle(st) ? undefined : st;
}

/** Segments made tidy: empty ones dropped, neighbours with the same style joined, plain ones as strings. */
export function normalizeSegs(segs: readonly Seg[]): Seg[] {
  const out: Seg[] = [];
  for (const s of segs) {
    const text = segText(s);
    if (!text) continue;
    const st = typeof s === 'string' ? undefined : cleanStyle(s[1]);
    const last = out[out.length - 1];
    if (last !== undefined && styleKey(typeof last === 'string' ? undefined : last[1]) === styleKey(st)) {
      out[out.length - 1] = typeof last === 'string' ? last + text : [last[0] + text, last[1]];
    } else out.push(st ? [text, st] : text);
  }
  return out;
}

/** Does any segment carry a style. */
export const hasStyle = (segs: readonly Seg[] | undefined) => !!segs?.some((s) => typeof s !== 'string');

/** A slot's segments, checked: a list of strings and [string, style] pairs; anything else → undefined. */
export function readSegs(v: unknown): Seg[] | undefined {
  if (!Array.isArray(v)) return undefined;
  const out: Seg[] = [];
  for (const s of v) {
    if (typeof s === 'string') out.push(s);
    else if (Array.isArray(s) && typeof s[0] === 'string') out.push(s[1] ? [s[0], (cleanStyle(s[1]) ?? {}) as SegStyle] : s[0]);
    else return undefined;
  }
  return normalizeSegs(out);
}

/** The segments to show for a slot: its `fmt` when that is exactly its text, else the text plain. */
export function segsFor(text: string, fmt: readonly Seg[] | undefined): Seg[] {
  if (fmt && fmt.map(segText).join('') === text) return normalizeSegs(fmt);
  return text ? [text] : [];
}

/** What a slot stores from the segments typed: its text, and its `fmt` only when something is styled. */
export function fromSegs(segs: readonly Seg[]): { text: string; fmt?: Seg[] } {
  const n = normalizeSegs(segs);
  const text = n.map(segText).join('');
  return hasStyle(n) ? { text, fmt: n } : { text };
}

/** The CSS of a style (the editor's spans, the copy's). */
export function styleCss(st: SegStyle): Partial<CSSStyleDeclaration> {
  const css: Partial<CSSStyleDeclaration> = {};
  if (st.c) css.color = NOTE_COLORS.find((c) => c.id === st.c)!.css;
  if (st.b) css.fontWeight = '700';
  if (st.i) css.fontStyle = 'italic';
  const deco = [st.u && 'underline', st.s && 'line-through'].filter(Boolean).join(' ');
  if (deco) css.textDecoration = deco;
  if (st.h) css.backgroundColor = HIGHLIGHT_CSS;
  return css;
}

// ---- the editor's DOM: segments → nodes, and back ----

/** Fills `root` with the segments: spans for styled text, <br> for line breaks (and one more after a final break, so the
    empty last line shows — the reader drops it). Text goes in as text nodes, never as HTML. */
export function renderSegs(root: HTMLElement, segs: readonly Seg[]) {
  const doc = root.ownerDocument;
  root.textContent = '';
  for (const s of segs) {
    const [text, st] = typeof s === 'string' ? [s, undefined] : s;
    text.split('\n').forEach((line, k) => {
      if (k > 0) root.appendChild(doc.createElement('br'));
      if (!line) return;
      if (!st) root.appendChild(doc.createTextNode(line));
      else {
        const span = doc.createElement('span');
        Object.assign(span.style, styleCss(st));
        span.dataset.style = styleKey(st);
        span.textContent = line;
        root.appendChild(span);
      }
    });
  }
  if (segs.length && segText(segs[segs.length - 1]!).endsWith('\n')) root.appendChild(doc.createElement('br'));
}

const BLOCK = new Set(['DIV', 'P', 'LI']);
const rgb = (css: string) => {
  const probe = new Option().style;
  probe.color = css;
  return probe.color;
};

/** The style a text node is drawn with, read from the browser (whatever markup made it: our spans, <b>, <font>…),
    against the editor's own colour. */
function styleOf(node: Node, root: HTMLElement, rootColor: string, colors: Map<string, NoteColor>): SegStyle | undefined {
  const el = node.parentElement!;
  const cs = getComputedStyle(el);
  const st: SegStyle = {};
  if (cs.color !== rootColor) {
    const c = colors.get(cs.color);
    if (c) st.c = c;
  }
  if (Number(cs.fontWeight) >= 600) st.b = 1;
  if (cs.fontStyle === 'italic') st.i = 1;
  for (let e: HTMLElement | null = el; e && e !== root; e = e.parentElement) {
    const ecs = getComputedStyle(e);
    const line = ecs.textDecorationLine;
    if (line.includes('underline')) st.u = 1;
    if (line.includes('line-through')) st.s = 1;
    if (ecs.backgroundColor && ecs.backgroundColor !== 'rgba(0, 0, 0, 0)' && ecs.backgroundColor !== 'transparent') st.h = 1;
  }
  return isPlainStyle(st) ? undefined : st;
}

/** The editor's content as segments: text nodes with their drawn style, <br> and block starts as line breaks; the last
    <br> of all draws no line of its own (the browser's placeholder, or ours from renderSegs) and is dropped. */
export function readDom(root: HTMLElement): Seg[] {
  const rootColor = getComputedStyle(root).color;
  const colors = new Map(NOTE_COLORS.map((c) => [rgb(c.css), c.id as NoteColor]));
  const segs: Seg[] = [];
  const text = () => segs.map(segText).join('');
  const all: Node[] = [];
  const walk = (n: Node) => {
    for (const k of n.childNodes) {
      all.push(k);
      walk(k);
    }
  };
  walk(root);
  const lastBr = [...all].reverse().find((n) => n.nodeType === 1 || (n.nodeType === 3 && n.textContent));
  for (const n of all) {
    if (n.nodeType === 3) {
      const t = n.textContent ?? '';
      if (t) segs.push(styleOf(n, root, rootColor, colors) ? [t, styleOf(n, root, rootColor, colors)!] : t);
    } else if (n.nodeName === 'BR') {
      if (n !== lastBr) segs.push('\n');
    } else if (BLOCK.has(n.nodeName)) {
      const sofar = text();
      if (sofar && !sofar.endsWith('\n')) segs.push('\n');
    }
  }
  return normalizeSegs(segs);
}
