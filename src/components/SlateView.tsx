// League → Slate: one day of games as cards, like a search engine's "today" grid — built to be copied as an
// image and pasted onto the gauntlet whiteboard. The day changes only with ← / → (top bar or keyboard, CalendarView); the
// cards scroll inside the view when they don't fit. The cards, their note boxes and the grid are the Slate's
// self-contained part (src/slate/, also used by the gauntlet's Slate widget); this file adds calendarkit's own frame —
// the scroller and the notes toolbar (Switch all, Hide all notes; Export / Import are in Options, NotesBackup.tsx).

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { TEAM_BY_ID } from '../data/teams';
import { dateFormat } from '../data/model';
import type { ScheduleGame } from '../shared/nba-schedule/parse';
import type { CalendarData } from '../data/model';
import type { GameLink } from '../slate/links';
import { SLOT_LABEL, SLOTS, type NotesStore, type Slot } from '../slate/notes';
import { SlateDay, slateGames } from '../slate/SlateCard';
import { markCounts, MARK_FILTERS, passes, type MarkFilter } from '../slate/marks';
import type { SlateOdds } from '../slate/odds';
import type { SlateCold } from '../slate/weather';
import { COMPACT_WIDTH, FITS_SMALL, LIST_MAX_WIDTH } from './widget';
import { firstTipText, useMinuteTick } from './clock';
import { useDistanceUnit } from './distance';
import { spotFlags, spotRows, type SpotFlag } from '../data/spots';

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
  /** CK-140: a click on one of the night's spots (the Spots page on this day, showing that spot); none: no spots line. */
  onSpots?: (flag: SpotFlag) => void;
}

/** The desktop pages (Slate, Cup, Standings): from the lists' column width (960 px), so not on tablets or phones; from half a small monitor where the site fits it (CK-201). */
export const SLATE_MIN_WIDTH = FITS_SMALL ? COMPACT_WIDTH : LIST_MAX_WIDTH;

export function SlateView({ data, date, tvOnly, timeZone, gameLink, width = 1840, notes, odds, cold, hideNotes = false, onHideNotes, focusTeam, today, onSpots }: SlateViewProps) {
  const games = useMemo(() => slateGames(data, date, tvOnly), [data, date, tvOnly]);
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
      {onSpots && <SpotsLine data={data} games={games} onSpots={onSpots} />}
      <div className="ck-slate-scroll" data-testid="slate" data-select-scroller ref={scroll}>
        <SlateDay data={data} date={date} tvOnly={tvOnly} timeZone={timeZone} gameLink={gameLink} width={width} notes={hideNotes ? undefined : notes} marksColumn={notes} odds={odds} cold={cold} gameMenu only={only} cards dayNote={notes} />
      </div>
    </section>
  );
}

/**
 * CK-140: the night's spots on one line above the cards ("Spots  2nd night of a B2B 6 · 3+ days rest 4"): the Spots page's
 * counts, those above 0 only; each opens that page on this day, showing that spot. The teams are in its tooltip. The TV
 * filter's games only, as on the Spots page. Never copied; no line on a night without any.
 */
function SpotsLine({ data, games, onSpots }: { data: CalendarData; games: readonly ScheduleGame[]; onSpots: (flag: SpotFlag) => void }) {
  const unit = useDistanceUnit();
  const rows = useMemo(() => spotRows(data, games), [data, games]);
  const spots = spotFlags(unit).flatMap((f) => {
    const teams = rows.filter((r) => r.flags.has(f.id)).map((r) => r.tricode);
    return teams.length ? [{ ...f, teams }] : [];
  });
  if (!spots.length) return null;
  return (
    <div className="ck-slate-spots" data-testid="slate-spots" data-capture-exclude="true" role="group" aria-label="The night's spots">
      <span className="ck-slate-tools-label">Spots</span>
      {spots.map((f) => (
        <button key={f.id} type="button" className="ck-slate-spot" data-testid={`slate-spot-${f.id}`} data-count={f.teams.length} title={`${f.tip}: ${f.teams.join(', ')}. Open them on the Spots page`} onClick={() => onSpots(f.id)}>
          {f.label} <b>{f.teams.length}</b>
        </button>
      ))}
    </div>
  );
}

/**
 * The Slate's notes toolbar (above the cards, never copied): every card of the day onto one slot ("Switch all", saved like
 * a card's own switch) and "Hide all notes" (a view toggle, not remembered).
 */
function NotesTools({ notes, games, hideNotes, onHideNotes, extra, filter, onFilter }: { notes: NotesStore; games: ScheduleGame[]; hideNotes: boolean; onHideNotes?: (hide: boolean) => void; /** The page's first tip-off countdown, after the toggle */ extra?: ReactNode; filter?: MarkFilter; onFilter: (f: MarkFilter | undefined) => void }) {
  const bar = useRef<HTMLDivElement>(null);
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
