// Standings' "Season: 2026-27 ▾" (CK-158; private: the public site has this season only): one button in place of a chip
// per season. The menu lists them all, newest first, in two columns so none is out of sight.

import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { HISTORY_LAST, HISTORY_YEARS, seasonLabel } from '../data/nbaHistory';

/** This season (undefined), then every past one by the year it ends. */
const SEASONS: (number | undefined)[] = [undefined, ...HISTORY_YEARS];
const ROWS = Math.ceil(SEASONS.length / 2);
const label = (y: number | undefined) => seasonLabel(y ?? HISTORY_LAST + 1);

export function SeasonMenu({ value, onChange }: { value?: number; onChange: (year: number | undefined) => void }): ReactNode {
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLSpanElement>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const options = () => [...(wrap.current?.querySelectorAll<HTMLButtonElement>('[role="option"]') ?? [])];
  // opened: the season on show has the focus
  useLayoutEffect(() => {
    if (open) wrap.current?.querySelector<HTMLButtonElement>('[aria-selected="true"]')?.focus();
  }, [open]);
  useEffect(() => {
    if (!open) return;
    const outside = (e: Event) => !wrap.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener('pointerdown', outside, true);
    return () => document.removeEventListener('pointerdown', outside, true);
  }, [open]);
  const close = () => (setOpen(false), btn.current?.focus());
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') return close();
    if (e.key === 'Tab') return setOpen(false);
    const all = options();
    const at = all.indexOf(document.activeElement as HTMLButtonElement);
    const to = { ArrowDown: at + 1, ArrowUp: at - 1, ArrowRight: at + ROWS, ArrowLeft: at - ROWS, Home: 0, End: all.length - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    all[Math.max(0, Math.min(all.length - 1, to))]?.focus();
  };
  return (
    <span className="ck-season-menu" ref={wrap}>
      <button ref={btn} type="button" className="ck-picker-button" aria-haspopup="listbox" aria-expanded={open} data-testid="season-menu" data-year={value ?? 'now'} title="This season, or a past one: its final standings, play-in and playoffs" onClick={() => setOpen((o) => !o)}>
        Season: {label(value)} <span aria-hidden="true">▾</span>
      </button>
      {open && (
        <div className="ck-pop ck-season-list" role="listbox" aria-label="Season" data-testid="season-list" style={{ gridTemplateRows: `repeat(${ROWS}, auto)` }} onKeyDown={onKey}>
          {SEASONS.map((y) => (
            <button
              key={y ?? 'now'}
              type="button"
              role="option"
              aria-selected={y === value}
              tabIndex={y === value ? 0 : -1}
              data-year={y ?? 'now'}
              onClick={() => {
                close();
                if (y !== value) onChange(y);
              }}
            >
              {label(y)}
              {y === undefined && <span className="ck-season-now"> this season</span>}
            </button>
          ))}
        </div>
      )}
    </span>
  );
}
