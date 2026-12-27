// The pinned header (CK-48, the same two rows as footykit's FK-106), 92 px on every page. Top row: page history ← →
// and the app's name, the main sections (Slate, Schedule, Cup, Standings; always all on screen, the open one lit),
// "Go anywhere" (Ctrl+K) and the icon buttons. Second row: the open section's parts at the left (the open one lit), the
// page's own controls at the right. It never changes height and stays at the top while the page scrolls.

import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { PRIVATE_SITE } from '../gate';
import { SEARCH_EXAMPLES, searchFind, SECTIONS, type SearchEntry, type Section } from './nav';

export const CalendarIcon = () => (
  <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
    <path fill="currentColor" d="M4 1h1.6v2H4zM10.4 1H12v2h-1.6zM1.5 3.2h13v11.3h-13zM3 6.4v6.6h10V6.4z" />
    <path fill="currentColor" d="M4.5 8h2v1.6h-2zM7 8h2v1.6H7zM9.5 8h2v1.6h-2zM4.5 10.6h2v1.6h-2zM7 10.6h2v1.6H7z" opacity=".7" />
  </svg>
);
export const CupIcon = () => (
  <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
    <path fill="currentColor" d="M4 1.5h8v4.2a4 4 0 0 1-8 0zM1.5 2.5H4v1.5H3v.6a1.8 1.8 0 0 0 1.2 1.7l-.4 1.4A3.3 3.3 0 0 1 1.5 4.6zM14.5 2.5H12v1.5h1v.6a1.8 1.8 0 0 1-1.2 1.7l.4 1.4a3.3 3.3 0 0 0 2.3-3.1zM7.2 9.4h1.6v2.6H7.2zM4.5 12.5h7V15h-7z" />
  </svg>
);
/** A small table: the Standings place's icon and the Quick standings button's. */
export const StandingsIcon = () => (
  <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
    <path fill="currentColor" d="M2 2.5h12v2H2zM2 6.5h12v1.6H2zM2 10h12v1.6H2zM2 13.4h12V15H2z" opacity=".95" />
    <path fill="currentColor" d="M5.2 6.5h1.2V15H5.2z" opacity=".55" />
  </svg>
);
/** The Options icon: three sliders. */
export const OptionsIcon = () => (
  <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
    <path fill="currentColor" d="M1.5 3.2h13v1.4h-13zM1.5 7.3h13v1.4h-13zM1.5 11.4h13v1.4h-13z" opacity=".55" />
    <path fill="currentColor" d="M4 1.9h2.2v4H4zM9.6 6h2.2v4H9.6zM5.4 10.1h2.2v4H5.4z" />
  </svg>
);
/** Four cards: the Slate (footykit's icon). */
export const SlateIcon = () => (
  <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
    <rect x="2" y="2.5" width="5" height="4.5" rx="1" fill="none" stroke="currentColor" strokeWidth="1.4" />
    <rect x="9" y="2.5" width="5" height="4.5" rx="1" fill="none" stroke="currentColor" strokeWidth="1.4" />
    <rect x="2" y="9" width="5" height="4.5" rx="1" fill="none" stroke="currentColor" strokeWidth="1.4" />
    <rect x="9" y="9" width="5" height="4.5" rx="1" fill="none" stroke="currentColor" strokeWidth="1.4" />
  </svg>
);
const ICONS: Record<Section, () => ReactNode> = { slate: SlateIcon, schedule: CalendarIcon, cup: CupIcon, standings: StandingsIcon };

/** "Go anywhere": Ctrl+K (⌘K) or the button; type and Enter (or click) to jump. The entries are built on opening. */
export function GoAnywhere({ entries }: { entries: () => SearchEntry[] }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const [active, setActive] = useState(0);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen(true);
      }
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, []);
  const all = useMemo(() => (open ? entries() : []), [open, entries]);
  const found = useMemo(() => searchFind(all, q), [all, q]);
  // a narrow window has fewer places: only the examples that find something
  const examples = useMemo(() => SEARCH_EXAMPLES.filter((x) => searchFind(all, x, 1).length), [all]);
  const close = () => {
    setOpen(false);
    setQ('');
    setActive(0);
  };
  const go = (i: number) => {
    const e = found[i];
    if (!e) return;
    close();
    e.go();
  };
  return (
    <>
      <button type="button" className="ck-go-btn" onClick={() => setOpen(true)} aria-label="Go anywhere (Ctrl+K)" title="Go anywhere: a team, a view, a Cup season (Ctrl+K)" data-testid="go-anywhere">
        <svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true">
          <circle cx="6.8" cy="6.8" r="4.6" fill="none" stroke="currentColor" strokeWidth="1.8" />
          <path d="M10.3 10.3l3.9 3.9" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
        <span className="ck-go-text">Go anywhere</span>
        <kbd className="ck-go-kbd">Ctrl K</kbd>
      </button>
      {open && (
        <div
          className="ck-go-shade"
          data-no-marquee="true"
          onPointerDown={(e) => {
            e.stopPropagation();
            if (e.target === e.currentTarget) close();
          }}
        >
          <div className="ck-go" role="dialog" aria-label="Go anywhere" data-testid="go-dialog">
            <input
              autoFocus
              className="ck-go-input"
              placeholder={PRIVATE_SITE /* @site cup-history */ ? 'Type a team, a view, "cup 2023"…' : 'Type a team, a view, "cup bracket"…'}
              value={q}
              spellCheck={false}
              autoComplete="off"
              role="combobox"
              aria-expanded="true"
              aria-controls="ck-go-list"
              aria-label="Where to go"
              data-testid="go-input"
              onChange={(e) => {
                setQ(e.target.value);
                setActive(0);
              }}
              onKeyDown={(e) => {
                if (e.key === 'ArrowDown') {
                  e.preventDefault();
                  setActive((a) => Math.min(a + 1, found.length - 1));
                } else if (e.key === 'ArrowUp') {
                  e.preventDefault();
                  setActive((a) => Math.max(a - 1, 0));
                } else if (e.key === 'Enter') {
                  e.preventDefault();
                  go(active);
                } else if (e.key === 'Escape') {
                  e.preventDefault();
                  close();
                }
              }}
            />
            <div className="ck-go-list" id="ck-go-list" role="listbox" data-testid="go-list">
              {found.map((e, i) => (
                <div key={`${e.kind}|${e.label}`} role="option" aria-selected={i === active} className={`ck-go-item${i === active ? ' ck-go-on' : ''}`} onMouseMove={() => setActive(i)} onClick={() => go(i)} data-testid="go-item">
                  <span>{e.label}</span>
                  <span className="ck-go-kind">{e.kind}</span>
                </div>
              ))}
              {!found.length && q.trim() && <div className="ck-go-none">Nothing matches "{q}"</div>}
            </div>
            {!q.trim() && (
              <div className="ck-go-none ck-go-try" data-testid="go-examples">
                Try: {examples.join(', ')}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}

/** The main sections (CK-48): always all on screen, the open one lit. */
export function Sections({ value, sections, onChange }: { value: Section; sections: Section[]; onChange: (s: Section) => void }) {
  return (
    <nav className="ck-sections" aria-label="Main sections" data-testid="where-tabs">
      {SECTIONS.filter(([d]) => sections.includes(d)).map(([d, label, tip]) => {
        const Icon = ICONS[d];
        return (
          <button key={d} type="button" className={`ck-section${d === value ? ' ck-section-on' : ''}`} aria-current={d === value ? 'page' : undefined} title={tip} onClick={() => onChange(d)} data-testid={`where-${d}`} data-text={label}>
            <Icon />
            <span className="ck-section-label">{label}</span>
          </button>
        );
      })}
    </nav>
  );
}

/** A page row's part: a small caption ("What", "How") and its control. */
export const PageRow = ({ label, children, className = '' }: { label: string; children: ReactNode; className?: string }) => (
  <div className={`ck-prow${className}`}>
    <span className="ck-prow-label">{label}</span>
    {children}
  </div>
);
