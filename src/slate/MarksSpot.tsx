// A game's marks on its Slate card (marks.ts): one small spot in the card's corner, under the note's ⇄, in room the card
// already has (absolutely placed: the card never grows). Unset: one faint pair of cartoon eyes. Set: the marks' icons,
// bright, at most MARKS_SHOWN. A click opens a small menu floating over the card (fixed, so it takes no room and isn't
// cut by the grid's scroller) where marks are set and cleared; Escape, a click outside or a scroll closes it.
// Copies (images, a host's live copy) draw the set marks only (MarksStatic). The icons' colours are the SVG's own
// attributes, not CSS: the image copier draws an SVG's shapes without their stylesheet rules.

const INK = '#e6e8ec'; // --ck-text
const DARK = '#0f1115'; // --ck-bg
const RED = '#ff5a5a';
const GREEN = '#3ecf8e';
const GOLD = '#f4b740';

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { MARKS, markIcons, markWords, partAllowed, shownIcons, toggleMark, WHOLE_GAME, wholeGame, type MarkDef, type MarkIcon } from './marks';
import type { GameNote, SlateNotes } from './notes';

/** The cartoon eyes: open and outlined = planned, filled with a tick = watched, a small dot = recorded, the part's
    letters ("2H" / "4Q") under them. Our own drawing (no emoji: the same everywhere, in images too). */
export function Eyes({ watched = false, recorded = false, letters, faint = false }: { watched?: boolean; recorded?: boolean; letters?: string; faint?: boolean }) {
  return (
    <svg className={`ck-mark-eyes${faint ? ' ck-mark-faint' : ''}${watched ? ' ck-mark-watched' : ''}`} viewBox="0 0 30 18" width="30" height="18" aria-hidden="true" data-mark="eyes" data-watched={watched || undefined} data-recorded={recorded || undefined} data-letters={letters}>
      {/* two tall eyes leaning together, the pupils glancing up and to the side */}
      <ellipse cx="8.5" cy="8" rx="5.2" ry="6.6" fill={watched ? INK : 'none'} stroke={INK} strokeWidth="1.4" />
      <ellipse cx="19.5" cy="8" rx="5.2" ry="6.6" fill={watched ? INK : 'none'} stroke={INK} strokeWidth="1.4" />
      <circle cx={watched ? 9 : 10.2} cy={watched ? 8.6 : 6.4} r="2.3" fill={watched ? DARK : INK} />
      <circle cx={watched ? 20 : 21.2} cy={watched ? 8.6 : 6.4} r="2.3" fill={watched ? DARK : INK} />
      {!watched && <circle cx="10.9" cy="5.6" r="0.7" fill={DARK} />}
      {!watched && <circle cx="21.9" cy="5.6" r="0.7" fill={DARK} />}
      {watched && <path d="M22.5 13.2 l2.6 2.6 l4.4 -5.4" fill="none" stroke={GREEN} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />}
      {recorded && <circle cx={watched ? 2.6 : 26.6} cy="14.6" r="2.4" fill={RED} />}
      {letters && (
        <text x="14" y="17.4" textAnchor="middle" fontSize="7.5" fontWeight="800" fill="#ffd34d" stroke={DARK} strokeWidth="2.2" paintOrder="stroke">
          {letters}
        </text>
      )}
    </svg>
  );
}

/** Stay away: a crossed circle, red. */
export const AwayIcon = () => (
  <svg className="ck-mark-away" viewBox="0 0 18 18" width="18" height="18" aria-hidden="true" data-mark="away">
    <circle cx="9" cy="9" r="6.6" fill="none" stroke={RED} strokeWidth="2" />
    <path d="M4.4 13.6 L13.6 4.4" fill="none" stroke={RED} strokeWidth="2" strokeLinecap="round" />
  </svg>
);

/** The one bet: a target. */
export const BetIcon = () => (
  <svg className="ck-mark-bet" viewBox="0 0 18 18" width="18" height="18" aria-hidden="true" data-mark="bet">
    <circle cx="9" cy="9" r="7" fill="none" stroke={GOLD} strokeWidth="1.6" />
    <circle cx="9" cy="9" r="4" fill="none" stroke={GOLD} strokeWidth="1.6" />
    <circle cx="9" cy="9" r="1.4" fill={GOLD} />
  </svg>
);

function Icon({ i }: { i: MarkIcon }) {
  if (i.kind === 'eyes') return <Eyes watched={i.watched} recorded={i.recorded} letters={i.letters} />;
  if (i.kind === 'away') return <AwayIcon />;
  if (i.kind === 'bet') return <BetIcon />;
  return (
    <span className="ck-mark-more" data-mark="more">
      +{i.n}
    </span>
  );
}

/** The set marks' icons (nothing for none); the copy draws these. */
export function MarkIcons({ marks }: { marks?: readonly string[] }) {
  return (
    <>
      {shownIcons(markIcons(marks)).map((i, k) => (
        <Icon key={k} i={i} />
      ))}
    </>
  );
}

/** A mark's icon in the menu. */
function MenuIcon({ m }: { m: MarkDef }) {
  if (m.group === 'watch') return <Eyes watched={m.watched} recorded={m.recorded} />;
  if (m.group === 'away') return <AwayIcon />;
  if (m.group === 'bet') return <BetIcon />;
  return null;
}

const MENU_W = 236;

/** The card's spot and its menu. */
export function MarksSpot({ store, gameId, note, label }: { store: SlateNotes; gameId: string; note: GameNote; label: string }) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<CSSProperties>();
  const spot = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const marks = note.marks ?? [];
  const words = markWords(marks);
  const set = (next: string[]) => store.set(gameId, { marks: next.length ? next : undefined }, true);
  // under the spot, its right edge on the spot's, kept inside the window
  useLayoutEffect(() => {
    if (!open || !spot.current) return;
    const r = spot.current.getBoundingClientRect();
    const h = menu.current?.offsetHeight ?? 0;
    const left = Math.max(4, Math.min(r.right - MENU_W, window.innerWidth - MENU_W - 4));
    const below = r.bottom + 4;
    const top = h && below + h > window.innerHeight - 4 ? Math.max(4, r.top - 4 - h) : below;
    setPos({ left, top, width: MENU_W });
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
    <button key={m.id} type="button" className="ck-mark-opt" data-testid={`mark-${m.id}`} aria-pressed={marks.includes(m.id)} onClick={() => set(toggleMark(marks, m.id))}>
      <MenuIcon m={m} />
      <span>{m.label}</span>
    </button>
  );
  return (
    <>
      <button
        ref={spot}
        type="button"
        className="ck-marks"
        data-testid="marks-spot"
        data-capture-exclude={marks.length ? undefined : 'true'}
        data-marks={marks.join(' ') || undefined}
        data-away={marks.includes('stay-away') || undefined}
        title={words || 'Mark this game: watch it, stay away, the one bet'}
        aria-label={`Marks for ${label}: ${words || 'none'}`}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        {marks.length ? <MarkIcons marks={marks} /> : <Eyes faint />}
      </button>
      {open && (
        <div ref={menu} className="ck-marks-menu" role="dialog" aria-label={`Marks for ${label}`} data-testid="marks-menu" data-capture-exclude="true" style={pos ?? { visibility: 'hidden', left: 0, top: 0, width: MENU_W }}>
          <div className="ck-marks-sec">Watch</div>
          <div className="ck-marks-watch">{group('watch').map(btn)}</div>
          <div className="ck-marks-part" role="group" aria-label="Which part" data-disabled={!canPart || undefined}>
            <button type="button" className="ck-mark-part" data-testid="mark-whole" disabled={!canPart} aria-pressed={canPart && !marks.some((id) => id.startsWith('part-'))} onClick={() => set(wholeGame(marks))}>
              {WHOLE_GAME}
            </button>
            {group('part').map((m) => (
              <button key={m.id} type="button" className="ck-mark-part" data-testid={`mark-${m.id}`} disabled={!canPart} aria-pressed={marks.includes(m.id)} onClick={() => set(toggleMark(marks, m.id))}>
                {m.label}
              </button>
            ))}
          </div>
          <div className="ck-marks-more">
            {group('away').map(btn)}
            {group('bet').map(btn)}
          </div>
        </div>
      )}
    </>
  );
}

/** The copy's marks: the set ones only, nothing when none (never the faint eyes). */
export function MarksStatic({ marks }: { marks?: readonly string[] }) {
  if (!marks?.length) return null;
  return (
    <span className="ck-marks ck-marks-static" data-testid="marks-spot" data-marks={marks.join(' ')} data-away={marks.includes('stay-away') || undefined} title={markWords(marks)}>
      <MarkIcons marks={marks} />
    </span>
  );
}
