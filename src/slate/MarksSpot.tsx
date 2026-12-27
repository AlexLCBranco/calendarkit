// A game's marks on its Slate card (marks.ts): one small spot just above the note box's right end (NoteBox's anchor,
// CK-72), in room the card already has (absolutely placed: the card never grows). Unset: one pair of cartoon eyes, very faint until the card is hovered (CK-80). Set: the marks' icons,
// bright, at most MARKS_SHOWN. A click opens a small menu floating over the card (fixed, so it takes no room and isn't
// cut by the grid's scroller) where marks are set and cleared; Escape, a click outside or a scroll closes it.
// Copied images draw the set marks only (MarksStatic); a host's live copy (NoteLive) has the clickable spot too, under
// the label and ⇄ (`stacked`, CK-67). The menu works inside a host that draws the Slate scaled (a transform on a parent
// makes `position: fixed` relative to that box): it is placed in window coordinates, converted to that box's, and
// drawn at `--slate-pop-scale` (CK-66; none = 1). The icons' colours are the SVG's own
// attributes, not CSS: the image copier draws an SVG's shapes without their stylesheet rules.

const INK = '#e6e8ec'; // --ck-text
const DARK = '#0f1115'; // --ck-bg
const RED = '#ff5a5a';
const GREEN = '#3ecf8e';
const GOLD = '#f4b740';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { PRIVATE_SITE } from '../gate';
import { popScale } from './popScale';
import { MARKS, markIcons, markTitle, markWords, partAllowed, shownIcons, toggleMark, WHOLE_GAME, wholeGame, type MarkDef, type MarkIcon } from './marks';
import type { GameNote, SlateNotes } from './notes';

/** The cartoon eyes, one look per watch state (CK-80), each told apart at a glance at the card's size: the colour says
    how (white = live, red = recorded, with a red-ringed REC dot), the shape says when (open outlines = planned, filled
    with a green tick = watched); the part's letters ("2H" / "4Q") under them. Unset (`faint`): the planned-live look,
    drawn very faint (CSS). Our own drawing (no emoji: the same everywhere, in images too). */
export type EyesState = 'none' | 'will-live' | 'will-rec' | 'watched-live' | 'watched-rec' | 'will-hl' | 'watched-hl';
export const eyesState = (watched: boolean, recorded: boolean, faint = false, highlights = false): EyesState =>
  faint ? 'none' : `${watched ? 'watched' : 'will'}-${highlights ? 'hl' : recorded ? 'rec' : 'live'}`;

/** CK-113 live highlights: an eye's lower part under a flat lid at LID_Y (half-closed), as one closed path. */
const LID_Y = 7.4;
const RX = 5.2;
const RY = 6.6;
function lowerEye(cx: number) {
  const dx = RX * Math.sqrt(1 - ((LID_Y - 8) / RY) ** 2);
  return `M${(cx - dx).toFixed(2)} ${LID_Y} A${RX} ${RY} 0 1 0 ${(cx + dx).toFixed(2)} ${LID_Y} Z`;
}
export function Eyes({ watched = false, recorded = false, highlights = false, letters, faint = false, big = false }: { watched?: boolean; recorded?: boolean; /** CK-113: half-closed, live colour */ highlights?: boolean; letters?: string; faint?: boolean; /** on the card: 24 px tall (CK-72); the menu's stay 18 */ big?: boolean }) {
  const c = recorded ? RED : INK;
  return (
    <svg className={`ck-mark-eyes${faint ? ' ck-mark-faint' : ''}${watched ? ' ck-mark-watched' : ''}`} viewBox="0 0 30 18" width={big ? 40 : 30} height={big ? 24 : 18} aria-hidden="true" data-mark="eyes" data-state={eyesState(watched, recorded, faint, highlights)} data-watched={watched || undefined} data-recorded={recorded || undefined} data-highlights={highlights || undefined} data-letters={letters}>
      {highlights ? (
        <>
          {/* CK-113 live highlights: half-closed — the lower half under a flat, thick lid, the pupils low and half hidden */}
          <path d={lowerEye(8.5)} fill={watched ? c : 'none'} stroke={c} strokeWidth={watched ? 1.4 : 1.7} strokeLinejoin="round" />
          <path d={lowerEye(19.5)} fill={watched ? c : 'none'} stroke={c} strokeWidth={watched ? 1.4 : 1.7} strokeLinejoin="round" />
          <circle cx="8.5" cy="10.4" r="2.1" fill={watched ? DARK : c} />
          <circle cx="19.5" cy="10.4" r="2.1" fill={watched ? DARK : c} />
          <path d={`M2.6 ${LID_Y} H14.4 M13.6 ${LID_Y} H25.4`} stroke={c} strokeWidth="2.4" strokeLinecap="round" />
        </>
      ) : (
        <>
          {/* two tall eyes leaning together: planned = open outlines, the pupils glancing up and to the side; watched = filled, the pupils dark */}
          <ellipse cx="8.5" cy="8" rx="5.2" ry="6.6" fill={watched ? c : 'none'} stroke={c} strokeWidth={watched ? 1.4 : 1.7} />
          <ellipse cx="19.5" cy="8" rx="5.2" ry="6.6" fill={watched ? c : 'none'} stroke={c} strokeWidth={watched ? 1.4 : 1.7} />
          <circle cx={watched ? 9 : 10.2} cy={watched ? 8.6 : 6.4} r="2.3" fill={watched ? DARK : c} />
          <circle cx={watched ? 20 : 21.2} cy={watched ? 8.6 : 6.4} r="2.3" fill={watched ? DARK : c} />
          {!watched && <circle cx="10.9" cy="5.6" r="0.7" fill={DARK} />}
          {!watched && <circle cx="21.9" cy="5.6" r="0.7" fill={DARK} />}
        </>
      )}
      {watched && <path d="M22.3 13.4 l2.8 2.8 l4.6 -5.8" fill="none" stroke={DARK} strokeWidth="4.4" strokeLinecap="round" strokeLinejoin="round" />}
      {watched && <path d="M22.3 13.4 l2.8 2.8 l4.6 -5.8" fill="none" stroke={GREEN} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />}
      {recorded && <circle cx="2.4" cy="14.6" r="2.6" fill={RED} stroke={INK} strokeWidth="1.1" />}
      {letters && (
        <text x="14" y="17.4" textAnchor="middle" fontSize="7.5" fontWeight="800" fill="#ffd34d" stroke={DARK} strokeWidth="2.2" paintOrder="stroke">
          {letters}
        </text>
      )}
    </svg>
  );
}

/** Stay away: a crossed circle, red. */
export const AwayIcon = ({ size = 18 }: { size?: number }) => (
  <svg className="ck-mark-away" viewBox="0 0 18 18" width={size} height={size} aria-hidden="true" data-mark="away">
    <circle cx="9" cy="9" r="6.6" fill="none" stroke={RED} strokeWidth="2" />
    <path d="M4.4 13.6 L13.6 4.4" fill="none" stroke={RED} strokeWidth="2" strokeLinecap="round" />
  </svg>
);

/** The one bet: a target. */
export const BetIcon = ({ size = 18 }: { size?: number }) => (
  <svg className="ck-mark-bet" viewBox="0 0 18 18" width={size} height={size} aria-hidden="true" data-mark="bet">
    <circle cx="9" cy="9" r="7" fill="none" stroke={GOLD} strokeWidth="1.6" />
    <circle cx="9" cy="9" r="4" fill="none" stroke={GOLD} strokeWidth="1.6" />
    <circle cx="9" cy="9" r="1.4" fill={GOLD} />
  </svg>
);

/** The copy layouts' corner is SLATE_COPY_HEAD (56px) wide: there the other marks are 14px, so one fits beside the
    eyes and the rest in one line above them, under the ⇄ (CK-72). */
const SMALL = 14;

function Icon({ i, small }: { i: MarkIcon; small: boolean }) {
  if (i.kind === 'eyes') return <Eyes watched={i.watched} recorded={i.recorded} highlights={i.highlights} letters={i.letters} big />;
  if (PRIVATE_SITE /* @site slate-marks */ && i.kind === 'away') return <AwayIcon size={small ? SMALL : undefined} />;
  if (PRIVATE_SITE /* @site slate-marks */ && i.kind === 'bet') return <BetIcon size={small ? SMALL : undefined} />;
  if (i.kind !== 'more') return null;
  return (
    <span className="ck-mark-more" data-mark="more">
      +{i.n}
    </span>
  );
}

/** The set marks' icons (nothing for none); the copy draws these. */
export function MarkIcons({ marks, small = false }: { marks?: readonly string[]; /** the copy layouts' corner */ small?: boolean }) {
  return (
    <>
      {shownIcons(markIcons(marks)).map((i, k) => (
        <Icon key={k} i={i} small={small} />
      ))}
    </>
  );
}

/** The marks column's eyes (CK-91): the watch state at the card's size, the faint pair when no watch is set. */
function ColumnEyes({ marks }: { marks: readonly string[] }) {
  const eyes = markIcons(marks).find((i) => i.kind === 'eyes');
  return eyes?.kind === 'eyes' ? <Eyes watched={eyes.watched} recorded={eyes.recorded} highlights={eyes.highlights} letters={eyes.letters} big /> : <Eyes faint big />;
}

/** The marks column's top line (CK-91): stay away and the one bet, small, when set. */
export function SideMarks({ marks }: { marks?: readonly string[] }) {
  if (!PRIVATE_SITE /* @site slate-marks */) return null; // neither mark on the public site (CK-122)
  const icons = markIcons(marks).filter((i) => i.kind === 'away' || i.kind === 'bet');
  return (
    <>
      {icons.map((i) => (
        <span key={i.kind} className="ck-markcol-icon" data-testid={`markcol-${i.kind}`} title={i.kind === 'away' ? 'Stay away' : 'The one bet'}>
          {i.kind === 'away' ? <AwayIcon size={SMALL} /> : <BetIcon size={SMALL} />}
        </span>
      ))}
    </>
  );
}

/** A mark's icon in the menu. */
function MenuIcon({ m }: { m: MarkDef }) {
  if (m.group === 'watch') return <Eyes watched={m.watched} recorded={m.recorded} highlights={m.highlights} />;
  if (PRIVATE_SITE /* @site slate-marks */ && m.group === 'away') return <AwayIcon />;
  if (PRIVATE_SITE /* @site slate-marks */ && m.group === 'bet') return <BetIcon />;
  return null;
}

const MENU_W = 236;

/** The card's spot and its menu. */
export function MarksSpot({ store, gameId, note, label, stacked = false, eyesOnly = false }: { store: SlateNotes; gameId: string; note: GameNote; label: string; /** NoteLive: the copy's look (CK-67) */ stacked?: boolean; /** The CK-91 marks column: the eyes only (the watch state, faint when none); stay away / one bet sit on the column's top line */ eyesOnly?: boolean }) {
  const [open, setOpen] = useState(false);
  const spot = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const marks = note.marks ?? [];
  const words = markWords(marks);
  const title = markTitle(marks);
  const set = (next: string[]) => store.set(gameId, { marks: next.length ? next : undefined }, true);
  // under the spot, its right edge on the spot's, kept inside the window
  useLayoutEffect(() => {
    const m = menu.current;
    if (!open || !spot.current || !m) return;
    const r = spot.current.getBoundingClientRect();
    m.style.transform = '';
    m.style.left = '0px';
    m.style.top = '0px';
    // where (0, 0) lands and how big the box draws it: a scaled host makes fixed relative to its own box
    const o = m.getBoundingClientRect();
    const k = m.offsetWidth ? o.width / m.offsetWidth : 1;
    const s = popScale(spot.current);
    const w = m.offsetWidth * s;
    const h = m.offsetHeight * s;
    const left = Math.max(4, Math.min(r.right - w, window.innerWidth - w - 4));
    const below = r.bottom + 4;
    const top = below + h > window.innerHeight - 4 ? Math.max(4, r.top - 4 - h) : below;
    m.style.left = `${(left - o.left) / k}px`;
    m.style.top = `${(top - o.top) / k}px`;
    const t = s / k;
    m.style.transform = Math.abs(t - 1) < 1e-6 ? '' : `scale(${t})`;
    m.style.transformOrigin = Math.abs(t - 1) < 1e-6 ? '' : '0 0';
    m.style.visibility = '';
  }, [open]);
  useEffect(() => {
    if (!open) return;
    const away = (e: Event) => {
      const t = e.target as Node;
      if (!menu.current?.contains(t) && !spot.current?.contains(t)) setOpen(false);
    };
    const key = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setOpen(false);
      spot.current?.focus();
    };
    const scroll = (e: Event) => !menu.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener('pointerdown', away, true);
    document.addEventListener('keydown', key);
    window.addEventListener('scroll', scroll, true);
    return () => {
      document.removeEventListener('pointerdown', away, true);
      document.removeEventListener('keydown', key);
      window.removeEventListener('scroll', scroll, true);
    };
  }, [open]);
  const group = (g: MarkDef['group']) => MARKS.filter((m) => m.group === g);
  const canPart = partAllowed(marks);
  const btn = (m: MarkDef) => (
    <button key={m.id} type="button" className="ck-mark-opt" data-testid={`mark-${m.id}`} aria-pressed={marks.includes(m.id)} title={m.tip} onClick={() => set(toggleMark(marks, m.id))}>
      <MenuIcon m={m} />
      <span>{m.label}</span>
    </button>
  );
  const partBtn = (m: MarkDef) => (
    <button key={m.id} type="button" className="ck-mark-part" data-testid={`mark-${m.id}`} disabled={!canPart} aria-pressed={marks.includes(m.id)} onClick={() => set(toggleMark(marks, m.id))}>
      {m.label}
    </button>
  );
  return (
    <>
      <button
        ref={spot}
        type="button"
        className={`ck-marks${stacked ? ' ck-marks-static ck-marks-live' : ''}${eyesOnly ? ' ck-marks-col' : ''}`}
        data-testid="marks-spot"
        data-capture-exclude={marks.length ? undefined : 'true'}
        data-marks={marks.join(' ') || undefined}
        data-away={(PRIVATE_SITE /* @site slate-marks */ && marks.includes('stay-away')) || undefined}
        title={title || (PRIVATE_SITE /* @site slate-marks */ ? 'Mark this game: watch it, stay away, the one bet' : 'Mark this game: watch it')}
        aria-label={`Marks for ${label}: ${words || 'none'}`}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        {eyesOnly ? <ColumnEyes marks={marks} /> : marks.length ? <MarkIcons marks={marks} small={stacked} /> : <Eyes faint big />}
      </button>
      {open && (
        <div ref={menu} className="ck-marks-menu" role="dialog" aria-label={`Marks for ${label}`} data-testid="marks-menu" data-capture-exclude="true" style={{ visibility: 'hidden', left: 0, top: 0, width: MENU_W }}>
          <div className="ck-marks-sec">Watch</div>
          <div className="ck-marks-watch">{group('watch').map(btn)}</div>
          {/* CK-112: Whole game and the halves on one row, the quarters on the next (the box keeps its width) */}
          <div className="ck-marks-part" role="group" aria-label="Which part" data-disabled={!canPart || undefined}>
            <div className="ck-marks-part-row" data-testid="marks-part-halves">
              <button type="button" className="ck-mark-part" data-testid="mark-whole" disabled={!canPart} aria-pressed={canPart && !marks.some((id) => id.startsWith('part-'))} onClick={() => set(wholeGame(marks))}>
                {WHOLE_GAME}
              </button>
              {group('part').filter((m) => m.letters?.endsWith('H')).map(partBtn)}
            </div>
            <div className="ck-marks-part-row" data-testid="marks-part-quarters">
              {group('part').filter((m) => m.letters?.endsWith('Q')).map(partBtn)}
            </div>
          </div>
          {PRIVATE_SITE /* @site slate-marks */ && (
            <div className="ck-marks-more">
              {group('away').map(btn)}
              {group('bet').map(btn)}
            </div>
          )}
        </div>
      )}
    </>
  );
}

/** The copy's marks: the set ones only, nothing when none (never the faint eyes). */
export function MarksStatic({ marks }: { marks?: readonly string[] }) {
  if (!marks?.length) return null;
  return (
    <span className="ck-marks ck-marks-static" data-testid="marks-spot" data-marks={marks.join(' ')} data-away={(PRIVATE_SITE /* @site slate-marks */ && marks.includes('stay-away')) || undefined} title={markTitle(marks)}>
      <MarkIcons marks={marks} small />
    </span>
  );
}
