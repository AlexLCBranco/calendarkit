// Spots (CK-100), the Slate section's second page: every team playing on the Slate's day, one row each. By time, a game's
// two teams share one card with the Slate's time rail and no opponent column (CK-141); sorted by another column or
// filtered by a count, each team is its own rounded row, with its opponent. The columns — tip-off, team, opponent, days of rest, back-to-back night, 3-in-4 stretch, road trip or
// homestand, miles and clock change since the last game, rest edge over the opponent — and above them the night's
// unusual ones counted, each count a filter. "Next 7 days" lists the same teams day by day, to plan ahead. The numbers
// come from src/data/spots.ts (the rules every other view uses); unusual values use the site's colours (B2B yellow,
// stretch purple, rest teal). No score on purpose.

import { useEffect, useMemo, useState, useRef } from 'react';
import type { ScheduleGame } from '../shared/nba-schedule/parse';
import { addDays, dateFormat, tipoff, type CalendarData } from '../data/model';
import { mergedChip, mergedDays, mergedTip, ordinal, stretchMark } from '../data/scheduleTags';
import { markTipProps } from '../data/fatigue';
import { restWords } from '../data/rest';
import { runName, runTip, runTipDays, runTipGames } from '../data/runs';
import { distanceText, useDistanceUnit } from './distance';
import { daysText, edgeText, SPOT_EDGE_DAYS, spotFlags, SPOT_MILES, SPOT_REST_DAYS, SPOT_ROAD_GAME, SPOT_STRETCH_GAMES, spotCounts, spotLine, spotRows, type SpotFlag, type SpotRow } from '../data/spots';
import { clockText } from '../data/tz';
import { RailChips, slateGames } from '../slate/SlateCard';
import { triBadge } from '../gate';
import { TeamLogo, TipTime } from '../slate/parts';
import { oppMark } from '../slate/matchupLink';
import { TeamLink, teamListTip } from '../slate/teamLink';
import { StreakChip } from '../slate/streakPopup';
import type { GameLink } from '../slate/links';
import { NoteMark } from '../slate/NoteMark';

type SortKey = 'time' | 'team' | 'opp' | 'rest' | 'b2b' | 'stretch' | 'run' | 'miles' | 'edge';
const COLUMNS: [SortKey, string, string][] = [
  ['time', 'Time', 'Tip-off'],
  ['team', 'Team', 'Team, record and streak'],
  ['opp', 'Opp.', 'Opponent'],
  ['rest', 'Rest', 'Days since the last game (1 = back-to-back)'],
  ['b2b', 'B2B', 'Back-to-back night and legs (H home, A away)'],
  ['stretch', 'Stretch', 'The 3-in-4 stretch and tonight’s place in it'],
  ['run', 'Run', 'Road trip or homestand, tonight’s game of it'],
  ['miles', 'Travel', 'Distance from the last game’s arena and the clock change'],
  ['edge', 'Rest edge', 'Days of rest more (or fewer) than the opponent'],
];
/** Text columns sort A→Z first; the numbers most unusual first. */
const ASCENDING_FIRST = new Set<SortKey>(['time', 'team', 'opp']);

const tipMs = (g: ScheduleGame) => (g.startTimeUtc ? Date.parse(g.startTimeUtc) : Date.parse(`${g.dateEt}T23:59:00Z`));
function sortValue(r: SpotRow, k: SortKey): number | string {
  switch (k) {
    case 'time':
      return tipMs(r.game);
    case 'team':
      return r.tricode;
    case 'opp':
      return r.oppTricode;
    case 'rest':
      return r.rest ?? -1;
    case 'b2b':
      return r.b2b?.night ?? 0;
    case 'stretch':
      return r.stretch ? r.stretch.games * 100 + r.stretch.position : 0;
    case 'run':
      return r.run ? (r.run.run.kind === 'road' ? 100 : 0) + r.run.index + 1 : 0;
    case 'miles':
      return r.miles ?? -1;
    case 'edge':
      return r.edge ?? -99;
  }
}
const cmp = (a: number | string, b: number | string) => (typeof a === 'number' && typeof b === 'number' ? a - b : String(a).localeCompare(String(b)));

/** The page's cards: with `byGame` a card per game (away team first), else one per team; ordered by the column, then by time. */
export function sortSpots(rows: readonly SpotRow[], key: SortKey, desc: boolean, byGame: boolean): SpotRow[][] {
  const cards = new Map<string | SpotRow, SpotRow[]>();
  for (const r of rows) {
    const k = byGame ? r.game.gameId : r;
    cards.set(k, [...(cards.get(k) ?? []), r]);
  }
  return [...cards.values()].sort(([a], [b]) => (desc ? -1 : 1) * cmp(sortValue(a!, key), sortValue(b!, key)) || tipMs(a!.game) - tipMs(b!.game));
}

/** "Thu 17". */
const dayLabel = (iso: string) => dateFormat('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' }).format(Date.parse(`${iso}T12:00:00Z`));

export interface SpotsViewProps {
  data: CalendarData;
  date: string;
  tvOnly: boolean;
  timeZone?: string;
  gameLink?: GameLink;
  /** An image of the page: no filters, no switch. */
  copy?: boolean;
  /** The count filtering the list, when its owner keeps it (CK-103: it goes in a shared link); none: kept here. */
  filter?: SpotFlag;
  onFilter?: (f: SpotFlag | undefined) => void;
}

export function SpotsView({ data, date, tvOnly, timeZone, gameLink, copy = false, filter: shownFilter, onFilter }: SpotsViewProps) {
  const rows = useMemo(() => spotRows(data, slateGames(data, date, tvOnly)), [data, date, tvOnly]);
  const unit = useDistanceUnit();
  const counts = spotCounts(rows);
  const [ownFilter, setOwnFilter] = useState<SpotFlag>();
  const filter = onFilter ? shownFilter : ownFilter;
  const setFilter = onFilter ?? setOwnFilter;
  const [sort, setSort] = useState<{ key: SortKey; desc: boolean }>({ key: 'time', desc: false });
  const [week, setWeek] = useState(false);
  // another day starts unfiltered (the first day keeps a shared link's filter)
  const dayWas = useRef(date);
  useEffect(() => {
    if (dayWas.current === date) return;
    dayWas.current = date;
    setFilter(undefined);
  }, [date, setFilter]);
  const shown = filter ? rows.filter((r) => r.flags.has(filter)) : rows;
  // a game's two teams in one card: by time, everyone shown (a filter leaves single teams, which need their opponent)
  const byGame = sort.key === 'time' && !filter;
  const cards = sortSpots(shown, sort.key, sort.desc, byGame);
  const sortBy = (key: SortKey) => setSort((s) => (s.key === key ? { key, desc: !s.desc } : { key, desc: !ASCENDING_FIRST.has(key) }));
  return (
    <section className="ck-spots" aria-label="Spots: rest and travel tonight" data-day={date} data-testid="spots">
      <div className="ck-spots-tools" data-capture-exclude={copy ? undefined : 'true'}>
        <span className="ck-spots-chips" role="group" aria-label="Show only">
          {spotFlags(unit).map((f) => (
            <button
              key={f.id}
              type="button"
              className={`ck-tool ck-spot-chip ck-spot-chip-${f.id}`}
              data-testid={`spot-chip-${f.id}`}
              data-count={counts[f.id]}
              aria-pressed={filter === f.id}
              disabled={!counts[f.id] && filter !== f.id}
              title={filter === f.id ? 'Show every team' : `${f.tip}: show only these`}
              onClick={() => setFilter(filter === f.id ? undefined : f.id)}
            >
              {f.label} ({counts[f.id]})
            </button>
          ))}
        </span>
        {!copy && (
          <button type="button" className="ck-tool ck-spots-week" aria-pressed={week} data-testid="spots-week" title="The same teams, day by day, from this day on" onClick={() => setWeek((w) => !w)}>
            Next 7 days
          </button>
        )}
      </div>
      <div className="ck-spots-scroll" data-testid="spots-scroll">
        {week && !copy ? (
          <SpotsWeek data={data} from={date} tvOnly={tvOnly} only={filter} />
        ) : !rows.length ? (
          <p className="ck-empty">No games.</p>
        ) : (
          <table className="ck-spots-table" data-testid="spots-table" data-by-game={byGame || undefined}>
            <thead>
              <tr>
                {COLUMNS.filter(([key]) => !byGame || key !== 'opp').map(([key, label, tip]) => (
                  <th key={key} scope="col" className={`ck-spots-${key}`} aria-sort={sort.key === key ? (sort.desc ? 'descending' : 'ascending') : undefined}>
                    <button type="button" className="ck-spots-sort" title={`${tip} — sort by it`} data-testid={`spots-sort-${key}`} onClick={() => sortBy(key)}>
                      {label}
                      {sort.key === key && <span aria-hidden="true">{sort.desc ? ' ▾' : ' ▴'}</span>}
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            {cards.map((card) => (
              <tbody key={byGame ? card[0]!.game.gameId : card[0]!.teamId} className="ck-spots-game" data-testid="spots-card" data-game-id={card[0]!.game.gameId}>
                {card.map((r, i) => (
                  <SpotLine key={r.teamId} data={data} r={r} first={i === 0} byGame={byGame} timeZone={timeZone} url={gameLink?.(r.game)} />
                ))}
              </tbody>
            ))}
          </table>
        )}
      </div>
    </section>
  );
}

function SpotLine({ data, r, first, byGame, timeZone, url }: { data: CalendarData; r: SpotRow; /** the card's first line: it has the rail and the note mark */ first: boolean; /** in a game's card: the Slate's rail, no opponent */ byGame: boolean; timeZone?: string; url?: string }) {
  const g = r.game;
  const unit = useDistanceUnit();
  const team = r.home ? g.homeTeam : g.awayTeam;
  const tip = tipoff(g, timeZone);
  const rec = r.line?.record;
  const f = r.fatigue;
  const m = f?.tif?.merged;
  const after = f?.rest?.after;
  const restTip = r.rest === undefined ? 'First game of the season' : after ? restWords({ teamId: r.teamId, after }).join('\n') : r.rest === 1 ? 'Played yesterday' : undefined;
  return (
    <tr className="ck-spots-row" data-testid="spot-row" data-team={r.tricode} data-flags={[...r.flags].join(' ')}>
      {first && (
        <td className="ck-spots-time" rowSpan={byGame ? 2 : undefined} data-testid="spots-rail">
          {url && !byGame ? (
            <a href={url} target="_blank" rel="noopener noreferrer" className="ck-mlink" title="Game page" data-testid="spot-time">
              <TipTime tip={tip} />
            </a>
          ) : (
            <span data-testid="spot-time">
              <TipTime tip={tip} />
            </span>
          )}
          {byGame && <RailChips data={data} game={g} url={url} />}
        </td>
      )}
      <td className="ck-spots-team">
        <span className="ck-spots-teamcell">
        {/* a game's card: "@" (or "N") before the home team, as on the Slate */}
        {byGame && <span className="ck-spots-at">{r.home ? (g.isNeutral ? 'N' : '@') : ''}</span>}
        <TeamLogo team={team} beside />
        <TeamLink teamId={r.teamId} className="ck-spots-tri" data-testid="spot-team" {...triBadge(r.teamId)}>
          {r.tricode}
        </TeamLink>
        {rec && (
          <TeamLink teamId={r.teamId} view="list" className="ck-spots-rec" data-tip={teamListTip(r.tricode)}>
            {rec.wins}-{rec.losses}
          </TeamLink>
        )}
        <StreakChip teamId={r.teamId} gameId={g.gameId} streak={r.line?.streak} base="ck-slate-streak" />
        </span>
      </td>
      {!byGame && (
        <td className="ck-spots-opp">
          <span className="ck-spots-at">{oppMark(g, r.home)}</span>{' '}
          <TeamLink teamId={r.oppId} className="ck-spots-tri">
            {r.oppTricode}
          </TeamLink>
        </td>
      )}
      <td className="ck-spots-rest">
        {r.rest !== undefined && (
          <span className={`ck-spot-val${r.rest >= SPOT_REST_DAYS ? ' ck-spot-rest-long' : r.rest === 2 ? ' ck-spot-rest-short' : ''}`} {...markTipProps(f, restTip)}>
            {daysText(r.rest)}
          </span>
        )}
      </td>
      <td className="ck-spots-b2b">
        {r.b2b && (
          <span className={`ck-spot-val ck-spot-b2b${r.b2b.night === 2 ? ' ck-spot-b2b-2' : ''}`} {...markTipProps(f)} data-testid="spot-b2b">
            {ordinal(r.b2b.night)} · {r.b2b.code}
          </span>
        )}
      </td>
      <td className="ck-spots-stretch">
        {r.stretch && m && (
          <span className={`ck-spot-val ck-spot-stretch${r.stretch.games >= SPOT_STRETCH_GAMES ? ' ck-spot-stretch-long' : ''}`} {...stretchMark(m)} data-tip={`${mergedChip(m)}: ${mergedTip(m)}`} data-tip-days={mergedDays(m)} data-tip-games={m.ids.join(' ')}>
            {r.stretch.games}in{r.stretch.days} · {ordinal(r.stretch.position)}
          </span>
        )}
      </td>
      <td className="ck-spots-run">
        {r.run && (
          <span className={`ck-spot-val ck-spot-${r.run.run.kind}${r.run.run.kind === 'road' && r.run.index + 1 >= SPOT_ROAD_GAME ? ' ck-spot-road-long' : ''}`} data-run={r.run.run.kind} data-tip={runTip(r.run.run, r.run.index)} data-tip-days={runTipDays(r.run.run, r.run.index)} data-tip-games={runTipGames(r.run.run)}>
            {runName(r.run.run.kind)} {r.run.index + 1}/{r.run.run.games.length}
          </span>
        )}
      </td>
      <td className="ck-spots-miles">
        {r.miles !== undefined && (
          <span className={`ck-spot-val${r.miles >= SPOT_MILES ? ' ck-spot-far' : ''}`} data-tip={r.miles ? `${distanceText(r.miles, unit)} (straight line) from the last game's arena${r.tz ? `; ${clockText(r.tz)}` : ''}` : 'Same arena as the last game'}>
            {r.miles ? distanceText(r.miles, unit) : 'same arena'}
            {!!r.tz && <span className="ck-spots-tz"> {clockText(r.tz)}</span>}
          </span>
        )}
      </td>
      <td className="ck-spots-edge">
        {r.edge !== undefined && r.edge !== 0 && (
          <span className={`ck-spot-val${r.edge > 0 ? ' ck-spot-edge-plus' : ' ck-spot-edge-minus'}${r.edge >= SPOT_EDGE_DAYS ? ' ck-spot-edge-big' : ''}`} data-testid="spot-edge">
            {edgeText(r.edge)}
          </span>
        )}
        {first && <NoteMark game={g} places={['spot']} />}
      </td>
    </tr>
  );
}

/** "Next 7 days": from `from` on, per day the teams with any of the chips' flags (or only `only`), one short line each. */
function SpotsWeek({ data, from, tvOnly, only }: { data: CalendarData; from: string; tvOnly: boolean; only?: SpotFlag }) {
  const unit = useDistanceUnit();
  const days = useMemo(
    () =>
      Array.from({ length: 7 }, (_, i) => addDays(from, i)).map((d) => {
        const games = slateGames(data, d, tvOnly);
        return { date: d, games: games.length, lines: spotRows(data, games).flatMap((r) => spotLine(r, only, unit) ?? []) };
      }),
    [data, from, tvOnly, only, unit],
  );
  return (
    <ol className="ck-spots-week-list" data-testid="spots-week-list">
      {days.map((d) => (
        <li key={d.date} data-day={d.date} data-testid="spots-week-day">
          <span className="ck-spots-week-day">{dayLabel(d.date)}:</span> {!d.games ? <span className="ck-muted">no games</span> : d.lines.length ? d.lines.join(' · ') : <span className="ck-muted">nothing unusual</span>}
        </li>
      ))}
    </ol>
  );
}

