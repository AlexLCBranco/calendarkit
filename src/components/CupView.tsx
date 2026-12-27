// Cup: NBA Cup group standings "if group play ended today", worked out from the schedule already loaded
// (src/data/cup.ts) — six group cards (West A/B/C over East A/B/C), then who advances + the tiebreakers, and each
// conference's wild-card race. Desktop only; its own chunk, loaded and computed only when the Cup view is opened.
// Standings | Schedule (the switch is in the top bar); the Schedule (CupSchedule.tsx) is worked out only once
// its tab is opened.

import { Suspense, useEffect, useMemo, useRef, type ReactNode } from 'react';
import { lazyPart } from '../lazyPart';
import { PRIVATE_SITE } from '../gate';
/** The history and its data file, their own chunk, loaded when the tab is opened. */
const CupHistory = PRIVATE_SITE /* @site cup-history */ ? lazyPart(() => import('./CupHistory')) : undefined;
/** The live knockout bracket (Cup › Bracket). */
const CupLiveBracket = lazyPart(() => import('./CupLiveBracket'));
import { CupTonight } from './CupTonight';
import { cupStandings, type CupSlot, type Tiebreak, type WildCardRace } from '../data/cup';
import { GroupCard, ordinal, TeamPill, WildCardPanel } from './CupGroupParts';
import { dateFormat, type CalendarData } from '../data/model';
import { CupSquare, cupSquareNow } from '../slate/CupSquare';
import { useGameNote } from '../slate/NoteMark';
import { noteTipLines, useNoteMarks } from '../slate/noteMarks';
import { useLive } from '../slate/live';
import type { GameLink } from '../slate/links';
import CupSchedule, { type CupScheduleProps } from './CupSchedule';
import CupSimulator, { type CupSimulatorProps } from './CupSimulator';
import './styles/cup.css';

export { TEAM_COLOR } from '../data/teamColors';

const TIEBREAK_TEXT: Record<Tiebreak, string> = {
  h2h: 'head-to-head',
  diff: 'point differential',
  points: 'points scored',
  'last-season': '2025-26 record',
};

const fmtThrough = (date: string) => dateFormat('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' }).format(Date.parse(`${date}T12:00:00Z`));

export interface CupViewProps {
  data: CalendarData;
  /** Every game square is its game page (new tab). */
  gameLink?: GameLink;
  /** The local date — "Tonight in the Cup" on a night with Cup games. */
  today?: string;
  /** The schedule instead of the standings (default: standings). */
  schedule?: Omit<CupScheduleProps, 'data'>;
  /** The history instead (its season, and the season picked). */
  history?: { season?: number; view?: 'groups' | 'bracket'; onSeason: (year: number | undefined) => void; onView: (view: 'groups' | 'bracket') => void };
  /** The live knockout bracket instead. */
  bracket?: { timeZone?: string };
  /** The simulator instead. */
  sim?: Omit<CupSimulatorProps, 'data' | 'gameLink' | 'focusBracket'>;
  /** A Cup label's target, brought into view: a group ("West Group A") or "bracket" (the simulator's). */
  focus?: string;
}

/** CK-127: while a Cup part loads, its title and the loading line where its content will be (the sub-tabs stay above). */
function CupPartLoading({ title, line }: { title: string; line: string }) {
  return (
    <section className="ck-cupview" aria-busy="true" data-testid="cup-part-loading">
      <header className="ck-cup-head">
        <h2 className="ck-cup-title">{title}</h2>
      </header>
      <p className="ck-empty">{line}</p>
    </section>
  );
}

export default function CupView({ data, schedule, gameLink, sim, today, history, focus, bracket }: CupViewProps) {
  if (bracket)
    return (
      <Suspense fallback={<CupPartLoading title="NBA Cup · Knockout bracket" line="Loading the bracket…" />}>
        <CupLiveBracket data={data} gameLink={gameLink} timeZone={bracket.timeZone} />
      </Suspense>
    );
  if (history && CupHistory)
    return (
      <Suspense fallback={<CupPartLoading title="NBA Cup · History" line="Loading the Cup history…" />}>
        <CupHistory data={data} {...history} />
      </Suspense>
    );
  // the simulator's "Tonight in the Cup" is in the page rows (CupDestination): the simulator fills the window
  if (sim) return <CupSimulator data={data} gameLink={gameLink} focusBracket={focus === 'bracket'} {...sim} />;
  return schedule ? <CupSchedule data={data} {...schedule} /> : <CupStandingsView data={data} gameLink={gameLink} focus={focus} tonight={today ? <CupTonight data={data} today={today} gameLink={gameLink} inline /> : null} />;
}

function CupStandingsView({ data, gameLink, tonight, focus }: { data: CalendarData; gameLink?: GameLink; tonight?: ReactNode; focus?: string }) {
  const s = useMemo(() => cupStandings(data.games, data.regulation), [data]);
  // every group game played: the tables are final, no longer "if group play ended today"
  const groupsDone = useMemo(() => data.games.some((g) => g.isCupGroupGame) && data.games.every((g) => !g.isCupGroupGame || g.status === 'final'), [data]);
  // a Cup label's group: in view (it already is on a full-size window) and outlined
  const grid = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (focus) grid.current?.querySelector('[data-focus]')?.scrollIntoView?.({ block: 'nearest' });
  }, [focus]);
  return (
    <section className="ck-cupview ck-cup-groups" aria-label="NBA Cup standings" data-testid="cup">
      <div className="ck-cup-capture" data-testid="cup-grid" data-through={s.through ?? undefined}>
        <header className="ck-cup-head">
          <h2 className="ck-cup-title">NBA Cup · Group play</h2>
          <span className="ck-cup-through" data-testid="cup-through">
            {s.through ? `Through ${fmtThrough(s.through)}` : 'No group games played yet'}
          </span>
          <span className="ck-cup-ifended" data-testid="cup-ifended">{groupsDone ? 'Final group tables' : 'If group play ended today'}</span>
          {tonight}
        </header>
        <div className="ck-cup-grid" ref={grid}>
          {s.groups.map((g) => (
            <GroupCard key={g.group} group={g.group} short={g.short} focus={g.group === focus}>
              {g.teams.map((t) => (
                <TeamPill key={t.teamId} t={t} why={t.tied ? 'Tied: no tiebreaker separates them yet' : t.tiebreak ? `Placed by ${TIEBREAK_TEXT[t.tiebreak]}` : undefined} slots={<Slots slots={t.slots} gameLink={gameLink} />} />
              ))}
            </GroupCard>
          ))}
        </div>
      </div>
      <MarksKey done={groupsDone} />
      <div className="ck-cup-panels">
        <Rules otPending={s.otWithoutRegulation} />
        <WildCards races={s.wildCards} />
      </div>
    </section>
  );
}

/**
 * The team's 4 group games in date order, between the name and W / L — the shared CupSquare
 * ("@PHX" / "vsHOU" over W / L; upcoming games muted, without a result), each one its game page. No per-game margin
 * here (it doesn't fit beside the longest name at 1600 × 1000, e2e/cup.spec.ts); the full final score is the tooltip.
 */
function Slots({ slots, gameLink }: { slots: readonly CupSlot[]; gameLink?: GameLink }) {
  return (
    <>
      {slots.map((s) => (
        <LiveSquare key={s.gameId} s={s} url={gameLink?.(s.game)} />
      ))}
    </>
  );
}

/** A square as it stands now (CK-21): LIVE with the score so far while being played, W / L once ESPN has it final. */
function LiveSquare({ s, url }: { s: CupSlot; url?: string }) {
  const { game, live } = useLive(s.game);
  const now = cupSquareNow(s, game, live);
  // CK-106: a square has no room for the note mark, so its hover text gets the note instead
  const note = useGameNote(game.gameId);
  const lines = useNoteMarks() ? noteTipLines(note) : [];
  const base = now.live?.tip ?? now.final;
  return <CupSquare g={now} url={url} tip={lines.length ? [base, ...lines].filter(Boolean).join('\n') : undefined} />;
}

/** CK-162: the two marks in front of the teams, in words; the same meaning as Marker's tooltips. */
function MarksKey({ done }: { done: boolean }) {
  return (
    <p className="ck-cup-marks" data-testid="cup-marks-key">
      <span>
        <span className="ck-cup-star" aria-hidden="true">
          ★
        </span>{' '}
        {done ? 'won its group' : 'leads its group'}
      </span>
      <span>
        <span className="ck-cup-wc">WC</span> {done ? 'the wild card' : 'holds the wild card'}: the best 2nd-place team in its conference
      </span>
      <span>{done ? 'They went' : 'They go'} to the quarterfinals</span>
    </p>
  );
}

function Rules({ otPending }: { otPending: number }) {
  return (
    <div className="ck-cup-panel" data-testid="cup-rules">
      <h3>Who advances</h3>
      <div className="ck-cup-rules-text">
        <p>The six group winners and one wild card per conference (the 2nd-place team with the best group record) go to the quarterfinals.</p>
        <p>Teams are ranked by record (games over .500, then win %; no games counts as .500). Ties are broken in this order:</p>
        <ol>
          <li>Head-to-head record among the tied teams (group games only).</li>
          <li>Point differential in group games.</li>
          <li>Points scored in group games.</li>
          <li>2025-26 regular-season record.</li>
          <li>Still tied: shown in a fixed order and marked “tied”.</li>
        </ol>
        <p>If a rule settles only part of a tie, the teams still level start again from rule 1. Wild-card ties use the same list without head-to-head; group ties are settled first.</p>
        <p className="ck-cup-ot" data-testid="cup-ot-note">
          A game that went to overtime counts 0 in rule 2 (it was tied after regulation) and only its regulation points in rule 3 (from the NBA's box scores).
          {otPending > 0 && ` ${otPending === 1 ? 'One OT game counts its' : `${otPending} OT games count their`} final score until the next daily update.`}
        </p>
      </div>
    </div>
  );
}

function WildCards({ races }: { races: WildCardRace[] }) {
  return (
    <WildCardPanel
      races={races.map((r) => ({
        conference: r.conference,
        teams: r.teams.map((t) => ({ ...t, group: t.group, rank: 2, tip: t.wcTied ? 'Tied: no tiebreaker separates them yet' : t.wcTiebreak ? `Placed by ${TIEBREAK_TEXT[t.wcTiebreak]}` : undefined })),
        chasing: r.chasing.map((t) => ({ ...t, tip: `${ordinal(t.rank)} in its group today: in the race only by moving up to 2nd` })),
      }))}
    />
  );
}
