// The Notes page (CK-107), the Slate section's third page: every game with text in a note space, newest first, by
// month — the game's line (date, teams with logos, the score once final), then each filled space whole. Filters in a
// column at the left, which stays while the notes scroll (CK-142: a team home or away, a month with notes, one space, a search that marks the words it finds). Team names and
// logos are team links; the date and the score open that day's Slate with the game's card in view; a text is edited in
// place with the Slate's own field and save rule (typing is saved as typed, at once when the field loses the focus).
// A day's own note (CK-182) is a card with the date and "The night", before its day's games.
// The notes never leave the browser: the page has no picture to copy and its link carries no note.

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties, type MouseEvent } from 'react';
import type { CalendarData } from '../data/model';
import { dateFormat, finalScore } from '../data/model';
import type { ScheduleGame } from '../shared/nba-schedule/parse';
import { localNotesStore, SLOT_LABEL, SLOTS, type GameNote, type Slot } from '../slate/notes';
import { RichField } from '../slate/RichField';
import { segsFor, segText, styleCss, type NoteFmt, type SegStyle } from '../slate/richNote';
import { triBadge } from '../gate';
import { TeamLogo } from '../slate/parts';
import { TeamLink } from '../slate/teamLink';
import { countText, entryId, filterNotes, groupByMonth, markHits, noteEntries, noteMonths, shownSlots, type DayEntry, type GameEntry, type NotesFilter } from './notesList';
import { Segmented } from './Segmented';
import { AllTeamsButton, TeamPicker } from './TeamPicker';
import { fmtMonth } from './widget';

const SPACES: ['all' | Slot, string][] = [['all', 'All'], ...SLOTS.map((s) => [s, SLOT_LABEL[s]] as [Slot, string])];

/** "Fri, Nov 6": the year is in the month's heading. */
const fmtDay = (date: string) => dateFormat('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' }).format(Date.parse(`${date}T12:00:00Z`));

/** A day's Slate as an address. */
const dayUrl = (date: string, pathname = window.location.pathname) => `${pathname}?${new URLSearchParams({ view: 'league', layout: 'slate', on: date })}`;

/** A game's night as an address (the Share menu's "night" link): the league Slate on its day, the game outlined. */
export const nightUrl = (g: ScheduleGame, pathname = window.location.pathname) => `${pathname}?${new URLSearchParams({ view: 'league', layout: 'slate', on: g.dateEt, games: g.gameId })}`;

export interface NotesViewProps {
  data: CalendarData;
  filter: NotesFilter;
  onFilter: (f: NotesFilter) => void;
  /** The game's day on the Slate, its card in view. */
  onOpenNight: (g: ScheduleGame) => void;
  /** A day's Slate, from its own note. */
  onOpenDay: (date: string) => void;
  /** The empty page's link: the Slate. */
  onSlate: () => void;
}

export function NotesView({ data, filter, onFilter, onOpenNight, onOpenDay, onSlate }: NotesViewProps) {
  const store = localNotesStore();
  const notes = useSyncExternalStore(
    useCallback((fn: () => void) => store.subscribe('*', fn), [store]),
    () => store.all(),
  );
  const [editing, setEditing] = useState<{ id: string; slot: Slot }>();
  const all = useMemo(() => noteEntries(notes, data.games), [notes, data.games]);
  const months = useMemo(() => noteMonths(all), [all]);
  const shown = filterNotes(all, filter, editing?.id);
  const groups = groupByMonth(shown);
  const set = (patch: Partial<NotesFilter>) => onFilter({ ...filter, ...patch });
  const games = (es: typeof all) => es.filter((e) => e.game).length;
  const total = countText(games(all), all.length - games(all));
  const filtered = filter.teamId !== undefined || !!filter.month || !!filter.slot || !!filter.query?.trim();

  if (!all.length && !editing)
    return (
      <section className="ck-notes-page" data-testid="notes-page" data-empty="">
        <p className="ck-notes-empty" data-testid="notes-empty">
          No notes yet. Notes are your own words on a game or a whole night. Notes are written on the Slate: click “Show notes”, then the box on a game’s card, or the line above the cards.{' '}
          <a
            href={`${window.location.pathname}?view=league&layout=slate`}
            data-testid="notes-to-slate"
            onClick={(e) => {
              if (e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
              e.preventDefault();
              onSlate();
            }}
          >
            Open the Slate
          </a>
        </p>
      </section>
    );

  return (
    <section className="ck-notes-page ck-notes-split" data-testid="notes-page" aria-label="All my notes">
      <div className="ck-notes-filters" data-testid="notes-filters">
        <p className="ck-notes-count" data-testid="notes-count">
          {filtered ? `${shown.length} of ${total} with notes` : `${total} with notes`}
        </p>
        <span className="ck-scope-join ck-notes-team">
          <AllTeamsButton on={filter.teamId === undefined} onClick={() => set({ teamId: undefined })} />
          <TeamPicker teamId={filter.teamId} onChange={(teamId) => set({ teamId })} />
        </span>
        <select className="ck-notes-month" data-testid="notes-month" aria-label="Month" value={filter.month ?? ''} onChange={(e) => set({ month: e.target.value || undefined })}>
          <option value="">All months</option>
          {months.map((m) => (
            <option key={m} value={m}>
              {fmtMonth(m)}
            </option>
          ))}
        </select>
        <Segmented label="Space" className=" ck-tabs-small" value={filter.slot ?? 'all'} options={SPACES} onChange={(v) => set({ slot: v === 'all' ? undefined : v })} />
        <input className="ck-notes-search" data-testid="notes-search" type="search" placeholder="Search the notes" aria-label="Search the notes" value={filter.query ?? ''} onChange={(e) => set({ query: e.target.value })} />
      </div>
      <div className="ck-notes-list" data-testid="notes-list">
      {!shown.length && (
        <p className="ck-notes-none" data-testid="notes-none">
          No notes match.
        </p>
      )}
      {groups.map((grp) => (
        <section key={grp.month} className="ck-notes-month-group" data-testid="notes-group" data-month={grp.month}>
          <h2 className="ck-notes-month-head">{fmtMonth(grp.month)}</h2>
          {grp.entries.map((e) => {
            const id = entryId(e);
            const edit = { query: filter.query, editing: editing?.id === id ? editing.slot : undefined, onEdit: (slot: Slot | undefined) => setEditing(slot ? { id, slot } : undefined) };
            return e.game ? <NoteBlock key={id} entry={e} slot={filter.slot} {...edit} onOpenNight={onOpenNight} /> : <DayBlock key={id} entry={e} {...edit} onOpenDay={onOpenDay} />;
          })}
        </section>
      ))}
      </div>
    </section>
  );
}

/** A plain click opens the night here; ctrl / middle clicks are the browser's (the address opens in a new tab). */
const nightClick = <T,>(g: T, open: (g: T) => void) => (e: MouseEvent) => {
  if (e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  open(g);
};

/** A day's own note: the date in the rail, "The night", the text. */
function DayBlock({ entry, query, editing, onEdit, onOpenDay }: { entry: DayEntry; query?: string; editing?: Slot; onEdit: (slot: Slot | undefined) => void; onOpenDay: (date: string) => void }) {
  const { day, note } = entry;
  const link = { href: dayUrl(day), title: 'Open this night on the Slate', onClick: nightClick(day, onOpenDay) };
  return (
    <article className="ck-notes-game ck-notes-day" data-testid="notes-day" data-date={day}>
      <a className="ck-notes-date" data-testid="notes-night" {...link}>
        {fmtDay(day)}
      </a>
      <div className="ck-notes-line" data-testid="notes-line">
        <a className="ck-notes-at" {...link}>
          The night
        </a>
      </div>
      <div className="ck-notes-slot" data-testid="notes-day-slot">
        {editing ? <NoteEdit id={day} label={`Note for the night, ${fmtDay(day)}`} note={note} slot="pre" onDone={() => onEdit(undefined)} /> : <NoteShown note={note} slot="pre" query={query} onEdit={() => onEdit('pre')} />}
      </div>
    </article>
  );
}

function NoteBlock({ entry, slot, query, editing, onEdit, onOpenNight }: { entry: GameEntry; slot?: Slot; query?: string; editing?: Slot; onEdit: (slot: Slot | undefined) => void; onOpenNight: (g: ScheduleGame) => void }) {
  const { game: g, note } = entry;
  const r = g.awayTeam.teamId ? finalScore(g, g.awayTeam.teamId) : undefined;
  const href = nightUrl(g);
  const click = nightClick(g, onOpenNight);
  // the space being edited stays while it is emptied (it goes once the field is left)
  const slots = shownSlots(note, slot);
  const list = editing && !slots.includes(editing) ? SLOTS.filter((s) => s === editing || slots.includes(s)) : slots;
  const tip = 'Open this night on the Slate';
  return (
    <article className="ck-notes-game" data-testid="notes-game" data-game-id={g.gameId}>
      {/* the Slate cards' rail (CK-139), the date in it */}
      <a className="ck-notes-date" href={href} data-testid="notes-night" title={tip} onClick={click}>
        {fmtDay(g.dateEt)}
      </a>
      <div className="ck-notes-line" data-testid="notes-line">
        <TeamLogo team={g.awayTeam} beside />
        <TeamLink teamId={g.awayTeam.teamId} className="ck-notes-tri" {...triBadge(g.awayTeam.teamId)}>
          {g.awayTeam.teamTricode || 'TBD'}
        </TeamLink>
        <a className="ck-notes-at" href={href} title={tip} onClick={click}>
          {r ? (
            <>
              <span className="ck-notes-score" data-score="">
                {r.score}
              </span>
              {' @ '}
              <span className="ck-notes-score" data-score="">
                {r.oppScore}
              </span>
            </>
          ) : (
            '@'
          )}
        </a>
        <TeamLink teamId={g.homeTeam.teamId} className="ck-notes-tri" {...triBadge(g.homeTeam.teamId)}>
          {g.homeTeam.teamTricode || 'TBD'}
        </TeamLink>
        <TeamLogo team={g.homeTeam} beside />
      </div>
      {list.map((s) => (
        <div key={s} className="ck-notes-slot" data-testid="notes-slot" data-slot={s}>
          <span className="ck-notes-label">{SLOT_LABEL[s]}</span>
          {editing === s ? <NoteEdit id={g.gameId} label={`${SLOT_LABEL[s]} note, ${g.awayTeam.teamTricode} at ${g.homeTeam.teamTricode}`} note={note} slot={s} onDone={() => onEdit(undefined)} /> : <NoteShown note={note} slot={s} query={query} onEdit={() => onEdit(s)} />}
        </div>
      ))}
    </article>
  );
}

/** A space's text as written (its styles kept), the search's matches marked; a click edits it. */
function NoteShown({ note, slot, query, onEdit }: { note: GameNote; slot: Slot; query?: string; onEdit: () => void }) {
  const pieces = segsFor(note[slot], note.fmt?.[slot]).map((s) => ({ text: segText(s), data: typeof s === 'string' ? undefined : s[1] }));
  return (
    <div
      className="ck-notes-text"
      data-testid="notes-text"
      role="button"
      tabIndex={0}
      title="Click to edit"
      onClick={onEdit}
      onKeyDown={(e) => {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        e.preventDefault();
        onEdit();
      }}
    >
      {markHits<SegStyle | undefined>(pieces, query).map((p, k) => {
        const style = p.data ? (styleCss(p.data) as CSSProperties) : undefined;
        return p.hit ? (
          <mark key={k} className="ck-notes-hit" data-testid="notes-hit" style={style}>
            {p.text}
          </mark>
        ) : style ? (
          <span key={k} style={style}>
            {p.text}
          </span>
        ) : (
          p.text
        );
      })}
    </div>
  );
}

/** The Slate's field in place, focused with the caret at the end; leaving it saves and shows the text again. */
function NoteEdit({ id, label, note, slot, onDone }: { id: string; label: string; note: GameNote; slot: Slot; onDone: () => void }) {
  const store = localNotesStore();
  const field = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const d = field.current;
    if (!d) return;
    d.focus();
    const sel = window.getSelection();
    sel?.selectAllChildren(d);
    sel?.collapseToEnd();
  }, []);
  const change = useCallback((text: string, fmt: NoteFmt | undefined) => store.set(id, { [slot]: text, fmt } as Partial<GameNote>), [store, id, slot]);
  return (
    <div className="ck-notes-field">
      <RichField
        note={note}
        slot={slot}
        label={label}
        fieldRef={(d) => void (field.current = d)}
        onChange={change}
        onKeyDown={(e) => e.key === 'Escape' && e.currentTarget.blur()}
        onBlur={() => {
          store.flush();
          onDone();
        }}
      />
    </div>
  );
}
