// League → Slate: one day of games as cards, like a search engine's "today" grid — built to be copied as an
// image and pasted onto the gauntlet whiteboard. The day changes only with ← / → (top bar or keyboard, CalendarView); the
// cards scroll inside the view when they don't fit. The cards, their note boxes and the grid are the Slate's
// self-contained part (src/slate/, also used by the gauntlet's Slate widget); this file adds calendarkit's own frame —
// the scroller and the notes toolbar (Switch all, Hide all notes, Export / Import).

import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { TEAM_BY_ID } from '../data/teams';
import { dateFormat } from '../data/model';
import type { ScheduleGame } from '../shared/nba-schedule/parse';
import type { CalendarData } from '../data/model';
import { UNDERDOG_URL, type GameLink } from '../slate/links';
import { exportFile, parseExport, SLOT_LABEL, SLOTS, type NotesStore, type Slot } from '../slate/notes';
import { SlateDay, slateGames } from '../slate/SlateCard';
import { markCounts, MARK_FILTERS, passes, type MarkFilter } from '../slate/marks';
import type { SlateOdds } from '../slate/odds';
import type { SlateCold } from '../slate/weather';
import { LIST_MAX_WIDTH } from './widget';
import { firstTipText, useMinuteTick } from './clock';
import { LivePopoutButton } from './LivePopout';

/** The night's first tip-off (ms), from the games with a set time; undefined when none has one. */
export const firstTip = (games: readonly ScheduleGame[]) => {
  const t = games.flatMap((g) => (g.startTimeUtc ? [Date.parse(g.startTimeUtc)] : []));
  return t.length ? Math.min(...t) : undefined;
};

export { SlateCard, SlateCopy, slateGames } from '../slate/SlateCard';

export interface SlateViewProps {
  data: CalendarData;
  /** The day shown (ET game date); a day without games shows "No games". */
  date: string;
  tvOnly: boolean;
  timeZone?: string;
  gameLink?: GameLink;
  /** The widget's width: one or two columns (slateColumns). */
  width?: number;
  /** The games' notes; none: info-only cards, no notes toolbar. */
  notes?: NotesStore;
  /** The cold-weather store (liveColdStore()); none: no flags. */
  cold?: SlateCold;
  /** The moneyline odds store (liveOddsStore()); none: no odds. */
  odds?: SlateOdds;
  /** "Hide all notes": info-only cards (a view toggle, never stored). */
  hideNotes?: boolean;
  onHideNotes?: (hide: boolean) => void;
  /**
   * The team the Slate was opened from (Slate picked in a team's view): its game is highlighted and
   * scrolled into view, or a small note says the team doesn't play that day.
   */
  focusTeam?: number;
  /** Local date, for the note's "today". */
  today?: string;
}

/** Slate on desktop only: from the lists' column width (960 px; the grid is that wide), so not on tablets or phones. */
export const SLATE_MIN_WIDTH = LIST_MAX_WIDTH;

export function SlateView({ data, date, tvOnly, timeZone, gameLink, width = 1840, notes, odds, cold, hideNotes = false, onHideNotes, focusTeam, today }: SlateViewProps) {
  const games = slateGames(data, date, tvOnly);
  const focusGame = focusTeam ? games.find((g) => g.homeTeam.teamId === focusTeam || g.awayTeam.teamId === focusTeam) : undefined;
  const scroll = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const card = focusGame && scroll.current?.querySelector<HTMLElement>(`.ck-slate-card[data-game-id="${focusGame.gameId}"]`);
    if (!card) return;
    card.classList.add('ck-slate-focus');
    card.scrollIntoView?.({ block: 'nearest' });
    return () => card.classList.remove('ck-slate-focus');
  }, [focusGame, hideNotes]);
  const tri = focusTeam ? TEAM_BY_ID.get(focusTeam)?.tricode : undefined;
  // The marks' filter (a click on a count): the night's games with that mark only; another day starts unfiltered
  const [filter, setFilter] = useState<MarkFilter>();
  useEffect(() => setFilter(undefined), [date]);
  const only = filter && notes ? (id: string) => passes(notes.get(id).marks, filter) : undefined;
  // The night's first tip-off (the whole night, TV filter or not); the countdown ticks only until it has started
  const first = firstTip(data.byDate.get(date) ?? []);
  const live = first !== undefined && Date.now() < first;
  const countdown = firstTipText(first, useMinuteTick(live));
  const tip = (
    <>
      {countdown && (
        <span className="ck-slate-countdown" data-testid="first-tip" data-capture-exclude="true">
          {countdown}
        </span>
      )}
      <LivePopoutButton data={data} date={date} tvOnly={tvOnly} />
      <UnderdogLink />
    </>
  );
  return (
    <section className="ck-slate" aria-label="Games of the day" data-day={date}>
      {notes ? <NotesTools notes={notes} games={games} hideNotes={hideNotes} onHideNotes={onHideNotes} extra={tip} filter={filter} onFilter={setFilter} /> : <div className="ck-slate-tools" data-capture-exclude="true">{tip}</div>}
      {tri && !focusGame && (
        <p className="ck-slate-nofocus" data-testid="slate-no-team" data-capture-exclude="true">
          {tri} doesn’t play {date === today ? 'today' : `on ${dateFormat('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' }).format(Date.parse(`${date}T12:00:00Z`))}`}
        </p>
      )}
      <div className="ck-slate-scroll" data-testid="slate" data-select-scroller ref={scroll}>
        <SlateDay data={data} date={date} tvOnly={tvOnly} timeZone={timeZone} gameLink={gameLink} width={width} notes={hideNotes ? undefined : notes} odds={odds} cold={cold} gameMenu only={only} />
      </div>
    </section>
  );
}

/** CK-54: Underdog NBA's page on X (lineups, injury news), once for the whole Slate; on the top line, never in a copy. */
function UnderdogLink() {
  return (
    <a className="ck-slate-underdog" href={UNDERDOG_URL} target="_blank" rel="noopener noreferrer" title="Underdog NBA on X: who is in, who is out, starting fives" data-testid="underdog-link">
      Underdog ↗
    </a>
  );
}

/**
 * The Slate's notes toolbar (above the cards, never copied): every card of the day onto one slot ("Switch all", saved like
 * a card's own switch), "Hide all notes" (a view toggle, not remembered), Export (a JSON file of every note) and Import
 * (merges such a file: per slot the file's text wins; tells how many games came in, or why nothing changed).
 */
function NotesTools({ notes, games, hideNotes, onHideNotes, extra, filter, onFilter }: { notes: NotesStore; games: ScheduleGame[]; hideNotes: boolean; onHideNotes?: (hide: boolean) => void; /** The page's first tip-off countdown, after the toggle */ extra?: ReactNode; filter?: MarkFilter; onFilter: (f: MarkFilter | undefined) => void }) {
  const [message, setMessage] = useState<{ text: string; error?: boolean }>();
  const bar = useRef<HTMLDivElement>(null);
  const file = useRef<HTMLInputElement>(null);
  const exportNotes = () => {
    notes.flush();
    const blob = new Blob([exportFile(notes.all())], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `calendarkit-notes-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    setMessage({ text: `Exported notes for ${Object.keys(notes.all()).length} games.` });
  };
  const importNotes = async (f: File) => {
    try {
      const n = notes.importNotes(parseExport(await f.text()));
      setMessage({ text: `Imported notes for ${n} game${n === 1 ? '' : 's'}.` });
    } catch (e) {
      setMessage({ text: `Not imported: ${(e as Error).message}. Nothing was changed.`, error: true });
    }
  };
  return (
    <div className="ck-slate-tools" data-testid="notes-tools" data-capture-exclude="true" ref={bar}>
      <span className="ck-slate-tools-label">Notes</span>
      <span className="ck-slate-switch-all" role="group" aria-label="Switch all notes to">
        <span className="ck-slate-tools-hint">Switch all:</span>
        {SLOTS.map((slot: Slot) => (
          <button key={slot} type="button" className="ck-tool" disabled={hideNotes || !games.length} onClick={() => notes.showAll(games.map((g) => g.gameId), slot)} data-testid={`notes-all-${slot}`}>
            {SLOT_LABEL[slot]}
          </button>
        ))}
      </span>
      <button type="button" className="ck-tool" aria-pressed={hideNotes} onClick={() => onHideNotes?.(!hideNotes)} data-testid="notes-hide">
        {hideNotes ? 'Show notes' : 'Hide all notes'}
      </button>
      {extra}
      <MarkCounts notes={notes} games={games} filter={filter} onFilter={onFilter} bar={bar} />
      <span className="ck-slate-tools-end">
        <button type="button" className="ck-tool" onClick={exportNotes} data-testid="notes-export">
          Export notes
        </button>
        <button type="button" className="ck-tool" onClick={() => file.current?.click()} data-testid="notes-import">
          Import notes
        </button>
        <input
          ref={file}
          type="file"
          accept="application/json,.json"
          hidden
          data-testid="notes-file"
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = '';
            if (f) void importNotes(f);
          }}
        />
        <span className={`ck-slate-tools-msg${message?.error ? ' ck-error' : ''}`} role="status" data-testid="notes-message">
          {message?.text ?? ''}
        </span>
      </span>
    </div>
  );
}

/**
 * The night's marks counted ("eyes 3 · stay away 2 · one bet 1"), in the notes bar; a click on one shows only those
 * games, a second shows all. Only in the bar's free room: when they would push anything onto a new row they are left out
 * (measured on every resize). Re-rendered only when the night's marks change (the snapshot is a string), never on typing.
 */
function MarkCounts({ notes, games, filter, onFilter, bar }: { notes: NotesStore; games: ScheduleGame[]; filter?: MarkFilter; onFilter: (f: MarkFilter | undefined) => void; bar: React.RefObject<HTMLDivElement | null> }) {
  const key = useSyncExternalStore(
    useCallback((fn: () => void) => notes.subscribe('*', fn), [notes]),
    () => games.map((g) => (notes.get(g.gameId).marks ?? []).join(',')).join('|'),
  );
  const counts = markCounts(
    games.map((g) => g.gameId),
    (id) => notes.get(id).marks,
  );
  const any = !!filter || MARK_FILTERS.some((f) => counts[f.id] > 0);
  const el = useRef<HTMLSpanElement>(null);
  // in the bar's free room only: shown when the bar has no more rows with it than without it
  useLayoutEffect(() => {
    const b = bar.current;
    const c = el.current;
    if (!b || !c) return;
    const rows = () => new Set([...b.children].filter((x) => (x as HTMLElement).offsetParent && getComputedStyle(x).display !== 'none').map((x) => (x as HTMLElement).offsetTop)).size;
    const check = () => {
      c.style.display = 'none';
      const without = rows();
      c.style.display = '';
      const fits = rows() <= without;
      c.style.display = fits ? '' : 'none';
      c.dataset.fits = String(fits);
    };
    check();
    const ro = new ResizeObserver(check);
    ro.observe(b);
    return () => ro.disconnect();
  }, [bar, key, any, filter]);
  if (!any) return null;
  return (
    <span className="ck-mark-counts" data-testid="mark-counts" ref={el} role="group" aria-label="Marked games">
      {MARK_FILTERS.map((f) => (
        <button key={f.id} type="button" className="ck-tool ck-mark-count" data-testid={`mark-count-${f.id}`} title={filter === f.id ? 'Show all games' : `${f.tip}: show only these`} aria-pressed={filter === f.id} disabled={!counts[f.id] && filter !== f.id} onClick={() => onFilter(filter === f.id ? undefined : f.id)}>
          {f.label} {counts[f.id]}
        </button>
      ))}
    </span>
  );
}
