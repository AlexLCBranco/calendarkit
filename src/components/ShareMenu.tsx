// Share (CK-103): one button, a small menu of lines. A click on a line does it and the line says so ("Copied ✓") for
// two seconds — nothing to dismiss; the menu closes on Escape, Tab, a press outside or the button again. Keyboard: the
// button opens it with the first line focused, ↑ ↓ Home End move, Enter / Space run a line. The menu is drawn fixed
// under its button inside the widget's root (a row's menu is never cut by its scrolling list, and keeps the root's
// colours).

import { useContext, useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { AddToCalendar } from '../gate';
import { copyElement, type CopyOut } from './copyAsImage';
import type { ScheduleGame } from '../shared/nba-schedule/parse';
import { NoteAddButton } from '../slate/NoteMark';
import { canShareFiles, copyLink, pictureName, pictureOut, savePicture, setShareStrip, ShareContext, sharePicture, useShareStrip, type ShareLinks } from './share';

/** How long a line says "Copied ✓" (or what went wrong). */
export const SHARE_FEEDBACK_MS = 2000;

export interface ShareLine {
  id: string;
  text: string;
  /** What the line says once done; default "Copied ✓". */
  done?: string;
  /** Does it, given the line pressed and the menu's own button (a game's: in its row). */
  run: (line: HTMLButtonElement, opener: HTMLButtonElement) => Promise<unknown>;
  testId?: string;
}

type LineState = { id: string; ok: boolean } | undefined;

export function ShareMenu({ label, text, testId, buttonClass, lines, footer, menuLabel }: { label: string; text?: string; testId: string; buttonClass: string; lines: ShareLine[]; /** under the lines; a function gets the menu's close */ footer?: ReactNode | ((close: () => void) => ReactNode); menuLabel?: string }) {
  const [open, setOpen] = useState(false);
  const [state, setState] = useState<LineState>();
  const [at, setAt] = useState<{ top: number; right: number }>();
  const button = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const close = (focus: boolean) => {
    setOpen(false);
    if (focus) button.current?.focus();
  };
  // under the button, its right edge on the button's, kept inside the window
  useLayoutEffect(() => {
    if (!open || !button.current) return;
    const r = button.current.getBoundingClientRect();
    setAt({ top: r.bottom + 6, right: Math.max(4, window.innerWidth - r.right) });
  }, [open]);
  useEffect(() => {
    if (!open) return;
    const outside = (e: Event) => {
      const t = e.target as Node;
      if (!button.current?.contains(t) && !menu.current?.contains(t)) setOpen(false);
    };
    // the menu stays where it was put: a scroll or a resize closes it
    const away = (e: Event) => !menu.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener('pointerdown', outside, true);
    window.addEventListener('scroll', away, true);
    window.addEventListener('resize', away);
    return () => (document.removeEventListener('pointerdown', outside, true), window.removeEventListener('scroll', away, true), window.removeEventListener('resize', away));
  }, [open]);
  // the first line takes the focus when the menu opens (a keyboard user lands in it; a click too, harmlessly)
  useEffect(() => {
    if (open && at) menu.current?.querySelector<HTMLButtonElement>('[role="menuitem"]')?.focus();
  }, [open, at]);

  const run = async (line: ShareLine, el: HTMLButtonElement) => {
    clearTimeout(timer.current);
    setState(undefined);
    let ok = true;
    try {
      await line.run(el, button.current!);
    } catch (error) {
      ok = false;
      console.error(`${line.text} failed`, error);
    }
    setState({ id: line.id, ok });
    timer.current = setTimeout(() => setState(undefined), SHARE_FEEDBACK_MS);
  };
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const items = [...(menu.current?.querySelectorAll<HTMLElement>('[role="menuitem"], [role="menuitemcheckbox"]') ?? [])];
    const i = items.indexOf(document.activeElement as HTMLElement);
    const go = (n: number) => (e.preventDefault(), items[(n + items.length) % items.length]?.focus());
    if (e.key === 'ArrowDown') go(i + 1);
    else if (e.key === 'ArrowUp') go(i - 1);
    else if (e.key === 'Home') go(0);
    else if (e.key === 'End') go(items.length - 1);
    else if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      close(true);
    }
    else if (e.key === 'Tab') close(false);
  };
  const root = button.current?.closest('.ck-root') ?? document.body;
  return (
    <>
      <button
        ref={button}
        type="button"
        className={buttonClass}
        aria-label={label}
        title={open ? undefined : label}
        aria-haspopup="menu"
        aria-expanded={open}
        data-open={open || undefined}
        data-testid={testId}
        data-capture-exclude="true"
        data-no-marquee=""
        onClick={(e) => {
          e.stopPropagation(); // a row's or a cell's own click
          setOpen((o) => !o);
        }}
        onKeyDown={(e) => {
          if (e.key !== 'ArrowDown' || open) return;
          e.preventDefault();
          setOpen(true);
        }}
      >
        {text && <span className="ck-share-label">{text}</span>}
      </button>
      {open &&
        at &&
        createPortal(
          <div ref={menu} className="ck-share-menu" role="menu" aria-label={menuLabel ?? label} data-testid={`${testId}-menu`} data-capture-exclude="true" data-no-marquee="" style={{ top: at.top, right: at.right }} onKeyDown={onKey} onClick={(e) => e.stopPropagation()}>
            {lines.map((l) => {
              const s = state?.id === l.id ? state : undefined;
              return (
                <button key={l.id} type="button" role="menuitem" className="ck-share-line" data-testid={l.testId} data-state={s ? (s.ok ? 'copied' : 'error') : 'idle'} onClick={(e) => void run(l, e.currentTarget)}>
                  {s ? (s.ok ? l.done ?? 'Copied ✓' : 'Didn’t work, try again') : l.text}
                </button>
              );
            })}
            {typeof footer === 'function' ? footer(() => close(false)) : footer}
          </div>,
          root,
        )}
    </>
  );
}

/** Share's one setting, at the bottom of the header's menu: the site's name and address under the pictures. */
export function StripSwitch() {
  const on = useShareStrip();
  return (
    <label className="ck-share-strip ck-check" title="A thin line under Share’s pictures with the site’s name and address, so a picture posted somewhere leads back here">
      <input type="checkbox" role="menuitemcheckbox" aria-checked={on} checked={on} onChange={(e) => setShareStrip(e.target.checked)} data-testid="share-strip" /> Site name on pictures
    </label>
  );
}

/** The lines every picture gets: copy it, save it, and on a phone the system's share sheet (with the link). */
export function pictureLines(make: (line: HTMLButtonElement, out: CopyOut) => Promise<HTMLCanvasElement>, name: () => string, link: () => string | undefined, ids: { copy: string; save?: string; share?: string }, copyText = 'Copy picture'): ShareLine[] {
  const lines: ShareLine[] = [{ id: 'copy', text: copyText, run: (el) => make(el, pictureOut(true)), testId: ids.copy }];
  if (ids.save) lines.push({ id: 'save', text: 'Save picture', done: 'Saved ✓', run: async (el) => savePicture(await make(el, pictureOut(false)), pictureName(name())), testId: ids.save });
  if (ids.share && canShareFiles()) lines.push({ id: 'share', text: 'Share…', done: 'Shared ✓', run: async (el) => sharePicture(await make(el, pictureOut(false)), pictureName(name()), link()), testId: ids.share });
  return lines;
}

/** A game's two lines: a link to its night (its day's Slate, it outlined), its picture (`node`: its row or card). */
function gameLines(gameId: string, dateEt: string, links: ShareLinks | undefined, node: (opener: HTMLButtonElement) => HTMLElement | null | undefined): ShareLine[] {
  const url = links?.night(gameId, dateEt);
  return [
    ...(url ? [{ id: 'link', text: 'Copy link to this game’s night', run: () => copyLink(url), testId: 'share-game-link' }] : []),
    {
      id: 'copy',
      text: 'Copy picture of this game',
      run: (el, opener) => {
        const n = node(opener);
        if (!n) return Promise.reject(new Error('the game is not on screen'));
        el.dataset.captured = `${n.offsetWidth}x${n.offsetHeight}`;
        return copyElement(n, undefined, undefined, pictureOut(true));
      },
      testId: 'share-game-picture',
    },
  ];
}

/** A game's Share (CK-103): beside its "↗", on hover like the row's copy button was. Its last line is the game's
    notes (CK-106): "+ note" without one, "Notes" with one (also where the row has no room for the note mark). */
export function GameShare({ game }: { game: ScheduleGame }) {
  const links = useContext(ShareContext);
  // the row or card the menu was opened from (the menu itself is drawn elsewhere)
  const lines = gameLines(game.gameId, game.dateEt, links, (opener) => opener.closest<HTMLElement>('.ck-card, [data-share-card]'));
  return <ShareMenu label="Share this game" testId="share-game" buttonClass="ck-copy ck-copy-hover ck-share-game" lines={lines} footer={(close) => <><AddToCalendar game={game} menuItem /><NoteAddButton game={game} className="ck-share-line ck-note-add" onOpen={close} menuItem /></>} />;
}

/** The same two lines as plain buttons in a pop-up (a Slate card's game button): the card on screen is the picture. */
export function GameShareLines({ game }: { game: ScheduleGame }) {
  const { gameId, dateEt } = game;
  const links = useContext(ShareContext);
  const [state, setState] = useState<LineState>();
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const card = () => document.querySelector<HTMLElement>(`.ck-select-area .ck-slate-card[data-game-id="${CSS.escape(gameId)}"]`);
  const lines = gameLines(gameId, dateEt, links, card);
  return (
    <div className="ck-share-lines" data-testid="game-share-lines">
      {lines.map((l) => {
        const s = state?.id === l.id ? state : undefined;
        return (
          <button
            key={l.id}
            type="button"
            className="ck-share-line"
            data-testid={l.testId}
            data-state={s ? (s.ok ? 'copied' : 'error') : 'idle'}
            onClick={async (e) => {
              const el = e.currentTarget;
              clearTimeout(timer.current);
              let ok = true;
              try {
                await l.run(el, el);
              } catch (error) {
                ok = false;
                console.error(`${l.text} failed`, error);
              }
              setState({ id: l.id, ok });
              timer.current = setTimeout(() => setState(undefined), SHARE_FEEDBACK_MS);
            }}
          >
            {s ? (s.ok ? l.done ?? 'Copied ✓' : 'Didn’t work, try again') : l.text}
          </button>
        );
      })}
      <AddToCalendar game={game} />
    </div>
  );
}
