// The floating bar for a marquee selection (Boardkit's SelectionBar, trimmed to what a read-only schedule needs):
// "N games selected", Copy (the CopyButton's ⧉ → ✓ / !) and ✕. The bar itself renders only while something is
// selected, so it costs nothing otherwise. Also the selection's highlight: one generated <style> rule, so selecting
// re-renders no game card. The public site's bar has no picture button (CK-122): Copy link and the zoom only.

import { useContext, useEffect, useRef, useState } from 'react';
import type { CopyOut } from './copyAsImage';
import { copyLink, pictureOut, ShareContext } from './share';
import { SHARE_FEEDBACK_MS } from './ShareMenu';
import { CopyButton } from './CopyButton';
import { PRIVATE_SITE } from '../gate';
import { useSelection, useSelectionDays, type SelectionStore } from './selection';
import { spanLength, spanOf, zoomRange, ZOOM_MAX_DAYS, type ZoomSpan } from '../data/zoom';
import { plural } from './widget';

/**
 * `zoom` (the Team Calendar, CK-79): "Zoom on Dec 9 – 19 (11 days)" once the marquee touched two or more day cells — the stretch
 * from the first to the last, rest days included; greyed past ZOOM_MAX_DAYS. `daysOf` (the Team List, CK-83): the stretch
 * is from the first to the last selected game's day instead.
 */
export function SelectionBar({ store, copy, zoom, daysOf }: { store: SelectionStore; copy: (button: HTMLButtonElement, out?: CopyOut) => Promise<unknown>; zoom?: (span: ZoomSpan) => void; daysOf?: (ids: ReadonlySet<string>) => string[] }) {
  const ids = useSelection(store);
  const n = ids.size;
  const cells = useSelectionDays(store);
  const span = zoom ? spanOf(daysOf ? daysOf(ids) : cells) : undefined;
  return n || span ? <Bar n={n} store={store} copy={copy} span={span} zoom={zoom} /> : null;
}

function Bar({ n, store, copy, span, zoom }: { n: number; store: SelectionStore; copy: (button: HTMLButtonElement, out?: CopyOut) => Promise<unknown>; span?: ZoomSpan; zoom?: (span: ZoomSpan) => void }) {
  const len = span ? spanLength(span) : 0;
  const tooLong = len > ZOOM_MAX_DAYS;
  const ref = useRef<HTMLDivElement>(null);
  // Ctrl+C copies the selection (unless text is selected or a field has focus); Escape clears it
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = document.activeElement;
      if (el instanceof HTMLElement && el.closest('input, textarea, select, [contenteditable="true"], [role="listbox"]')) return;
      if (e.key === 'Escape') store.clear();
      else if (PRIVATE_SITE /* @site copy-pictures */ && (e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'c' && !window.getSelection()?.toString()) {
        e.preventDefault();
        ref.current?.querySelector<HTMLButtonElement>('[data-testid="copy-selection"]')?.click();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [store]);
  return (
    <div ref={ref} className="ck-selbar" role="toolbar" aria-label="Selection" data-capture-exclude="true" data-testid="selection-bar">
      <span className="ck-selbar-count" data-testid="selection-count">
        {n ? `${plural(n)} selected` : 'No games'}
      </span>
      {/* @site copy-pictures private: Small buttons that copy a picture of one game, one day or the games you selected (Ctrl + C does it too) */}
      {PRIVATE_SITE /* @site copy-pictures */ && n > 0 && <CopyButton label="Copy selected games as image" copy={(b) => copy(b, pictureOut(true))} testId="copy-selection" />}
      {n > 0 && <SelectionLink store={store} />}
      {span && zoom && (
        <button
          type="button"
          className="ck-selbar-zoom"
          data-testid="zoom-days"
          data-days={len}
          disabled={tooLong}
          title={tooLong ? `${ZOOM_MAX_DAYS} days at most (${len} touched)` : `Show these ${len} days in big cells`}
          onClick={() => {
            store.clear();
            zoom(span);
          }}
        >
          {tooLong ? `${ZOOM_MAX_DAYS} days at most` : `Zoom on ${zoomRange(span)} (${len} days)`}
        </button>
      )}
      <button type="button" className="ck-selbar-clear" onClick={() => store.clear()} aria-label="Clear selection" title="Clear selection (Esc)">
        ✕
      </button>
    </div>
  );
}

/** Highlight of the selected games inside `scope` (the live views only, never an image being copied). */
export function SelectionStyle({ store, scope }: { store: SelectionStore; scope: string }) {
  const ids = useSelection(store);
  if (!ids.size) return null;
  const sel = [...ids].map((id) => `${scope} [data-game-id="${CSS.escape(id)}"]`).join(',\n');
  // A Slate card's outline sits inside its border (CK-7: the cards share their divider lines, an outline over them would
  // cover the neighbours'); elsewhere over the edge as before
  const slate = [...ids].map((id) => `${scope} .ck-slate-card[data-game-id="${CSS.escape(id)}"]`).join(',\n');
  return <style data-testid="selection-style">{`${sel} { outline: 2px solid var(--ck-accent); outline-offset: -1px; background-color: rgba(78, 161, 255, 0.16); }\n${slate} { outline-offset: -3px; }`}</style>;
}

/** CK-103: "Copy link" — this page with the selected games outlined; "Copied ✓" for two seconds. */
function SelectionLink({ store }: { store: SelectionStore }) {
  const links = useContext(ShareContext);
  const [said, setSaid] = useState<string>();
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  if (!links) return null;
  const run = async () => {
    clearTimeout(timer.current);
    try {
      await copyLink(links.page([...store.get()])!);
      setSaid('Copied ✓');
    } catch (error) {
      console.error('Copy link failed', error);
      setSaid('Didn’t work');
    }
    timer.current = setTimeout(() => setSaid(undefined), SHARE_FEEDBACK_MS);
  };
  return (
    <button type="button" className="ck-selbar-link" data-testid="selection-link" title="Copy a link to this page with these games outlined" onClick={() => void run()}>
      {said ?? 'Copy link'}
    </button>
  );
}
