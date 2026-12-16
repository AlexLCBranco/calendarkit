// Standings (both conferences side by side): the standings worked out from the schedule already
// loaded (src/data/standings.ts, computed once per data set) — West and East tables next to each other, in one of four
// column sets (both tables at once), one sort for both, with the playoff (after 6) and play-in (after 10) lines, clinch
// markers, and each tied seed’s tiebreakers on hover. Plus the condensed popup the top bar’s "Standings" button opens
// over any view. Desktop only; its own chunk, loaded (and computed) only when the view or the popup is opened.

import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { CalendarData } from '../data/model';
import { addDays, dateFormat } from '../data/model';
import { cellGames, CLINCH_TEXT, fmtPct, fmtRec, leagueStandings, MOVE_DAYS, placesMoved, PLAY_IN_SEEDS, PLAYOFF_SEEDS, standingsDates, standingsOn, tieText, type CellGamesKey, type Rec, type SeededTeam, type SeedMove } from '../data/standings';
import { DatePickButton, DatePicker } from './DatePicker';
import PlayoffPicture from './PlayoffPicture';
import PlayoffRace from './PlayoffRace';
import type { PlayoffPicks } from '../data/playoffPicture';
import { ScenarioBar, type ScenarioControl } from './ScenarioBar';
import { standingsCodec, type StandingsScenario } from '../data/scenarios';
import { fillBetterRecord, gamesLeft, moveTeam, NO_SIM, orderedConfs, pickGame, seasonOn, simStandings, simulated, type SimState } from '../data/standingsSim';
import { SimGames } from './SimGames';
import { CellGamesList, CELL_ATTR } from './StandingsGames';
import { leagueRatings, loadRatings, type RatingsFile, type TeamRating } from '../data/ratings';
import { ordinal } from '../data/scheduleTags';
import { useHoverPopup } from '../slate/hoverPopup';
import type { GameLink } from '../slate/links';
import { TEAM_BY_ID, teamLogo } from '../data/teams';
import { TeamLink } from '../slate/teamLink';
import { CopyButton } from './CopyButton';
import { EDGES, useFloatBox } from './floatBox';
import { COLUMN_SETS, type StandingsSet } from './standingsSets';
import './styles/standings.css';
import { StreakChip } from '../slate/streakPopup';

const fmtThrough = (date: string) => dateFormat('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' }).format(Date.parse(`${date}T12:00:00Z`));
const fmtDay = (date: string) => dateFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }).format(Date.parse(`${date}T12:00:00Z`));
const fmtGb = (gb: number) => (gb === 0 ? '—' : gb.toFixed(1).replace(/\.0$/, ''));
const fmt1 = (n: number) => n.toFixed(1);
const signed1 = (n: number) => (n > 0 ? `+${n.toFixed(1)}` : n < 0 ? `−${(-n).toFixed(1)}` : '0.0');
const recPct = (r: Rec) => (r.w + r.l ? r.w / (r.w + r.l) : -1);
const name = (id: number) => {
  const t = TEAM_BY_ID.get(id);
  return t ? `${t.city} ${t.name}` : String(id);
};

/**
 * A standings line plus its ratings, once ratings.json has loaded, and, on a past date, the game its streak ends with
 * (the streak's popup lists the games up to it).
 */
type Team = SeededTeam & { rating?: TeamRating; streakGame?: string };

interface Column {
  key: string;
  label: string;
  /** Header tooltip. */
  tip: string;
  /** Group header above it. */
  group: string;
  cell: (t: Team) => ReactNode;
  /** Sort value, higher = better. */
  sort: (t: Team) => number;
  /** Lower is better (GB, L, points against): the first click sorts ascending. */
  asc?: boolean;
  className?: string;
}

const rec = (key: string, label: string, group: string, tip: string, get: (t: SeededTeam) => Rec): Column => ({ key, label, group, tip, cell: (t) => fmtRec(get(t)), sort: (t) => recPct(get(t)) * 1000 + get(t).w });
const num = (key: string, label: string, group: string, tip: string, get: (t: SeededTeam) => number, opts: Partial<Column> = {}): Column => ({ key, label, group, tip, cell: (t) => get(t), sort: get, ...opts });

/** A rating with its league rank in small text (CK-19); "—" until ratings.json has loaded. */
const rating = (key: 'ortg' | 'drtg' | 'net', label: string, tip: string, asc = false): Column => ({
  key, label, group: 'Ratings', tip, asc,
  cell: (t) => {
    const r = t.rating;
    if (!r) return '—';
    const v = r[key];
    const text = key === 'net' ? <span className={v > 0 ? 'ck-st-good' : v < 0 ? 'ck-st-bad' : ''}>{signed1(v)}</span> : fmt1(v);
    return <>{text}<span className="ck-st-rank" data-tip={`${ordinal(r[`${key}Rank`])} in the league`}>{ordinal(r[`${key}Rank`])}</span></>;
  },
  // no rating: last either way
  sort: (t) => (t.rating ? t.rating[key] : asc ? Infinity : -Infinity),
});

/** Every column after the team; `group` heads a run of adjacent columns in a set. */
const COLUMNS: Column[] = [
  { key: 'wl', label: 'W-L', group: '', tip: 'Record', cell: (t) => fmtRec(t), sort: (t) => t.pct * 1000 + t.w },
  num('w', 'W', '', 'Wins', (t) => t.w),
  num('l', 'L', '', 'Losses', (t) => t.l, { asc: true }),
  { key: 'pct', label: 'Pct', group: '', tip: 'Win %', cell: (t) => fmtPct(t.pct), sort: (t) => t.pct },
  { key: 'gb', label: 'GB', group: '', tip: 'Games behind the 1st seed', cell: (t) => fmtGb(t.gb), sort: (t) => t.gb, asc: true },
  rec('home', 'Home', 'Splits', 'Home record', (t) => t.home),
  rec('road', 'Road', 'Splits', 'Road record', (t) => t.road),
  rec('conf', 'Conf', 'Splits', 'Conference record', (t) => t.conf),
  rec('div', 'Div', 'Splits', 'Division record', (t) => t.div),
  rec('over500', '.500+', 'Games', 'vs teams at .500 or better going into the game (NBA.com’s “vs. over .500”)', (t) => t.over500),
  rec('close', 'Close', 'Games', 'Games decided by 5 points or fewer', (t) => t.close),
  rec('ot', 'OT', 'Games', 'Overtime games', (t) => t.ot),
  rec('close3', '3-pt', 'Games', 'Games decided by 3 points or fewer — on the final score, overtime included (as ESPN)', (t) => t.close3),
  rec('ten', '10-pt', 'Games', 'Games decided by 10 points or more — on the final score, overtime included (as ESPN)', (t) => t.ten),
  rec('under500', '<.500', 'Games', 'vs teams below .500 going into the game (the rest of the games after “.500+”)', (t) => t.under500),
  rec('l10', 'L10', 'Form', 'Last 10 games', (t) => t.last10),
  {
    key: 'streak', label: 'Strk', group: 'Form', tip: 'Current streak',
    cell: (t) => <Streak t={t} />,
    sort: (t) => (t.streak.startsWith('W') ? 1 : -1) * Number(t.streak.slice(1) || 0),
  },
  num('ppg', 'PF', 'Per game', 'Points for, per game', (t) => t.ppg, { cell: (t) => fmt1(t.ppg) }),
  num('oppg', 'PA', 'Per game', 'Points against, per game', (t) => t.oppg, { cell: (t) => fmt1(t.oppg), asc: true }),
  num('diff', 'Diff', 'Per game', 'Point differential, per game', (t) => t.diffPg, { cell: (t) => <span className={t.diffPg > 0 ? 'ck-st-good' : t.diffPg < 0 ? 'ck-st-bad' : ''}>{signed1(t.diffPg)}</span> }),
  num('left', 'Left', 'Remaining', 'Regular-season games left on the schedule', (t) => t.left.total, { asc: true }),
  num('leftHome', 'Home', 'Remaining', 'Home games left', (t) => t.left.home),
  num('leftRoad', 'Road', 'Remaining', 'Road games left', (t) => t.left.road, { asc: true }),
  num('leftB2b', 'B2B', 'Remaining', 'Back-to-backs left (2nd night still to come)', (t) => t.left.b2b, { asc: true }),
  rec('b2b1', '1st', 'B2B legs', 'Record on the 1st night of back-to-backs', (t) => t.b2bFirst),
  rec('b2b2', '2nd', 'B2B legs', 'Record on the 2nd night of back-to-backs', (t) => t.b2bSecond),
  rating('ortg', 'ORtg', 'Offensive rating: points scored per 100 possessions'),
  rating('drtg', 'DRtg', 'Defensive rating: points allowed per 100 possessions (lower is better)', true),
  rating('net', 'Net', 'Net rating: ORtg − DRtg'),
];
const COLUMN_BY_KEY = new Map(COLUMNS.map((c) => [c.key, c]));


/** The shared streak chip ("W3", the popup); "—" before a team's first game. */
function Streak({ t }: { t: Team }) {
  if (!t.streak) return <>—</>;
  return <StreakChip base="ck-st-streak" teamId={t.teamId} gameId={t.streakGame} streak={{ kind: t.streak[0] as 'W' | 'L', n: Number(t.streak.slice(1)) }} />;
}

type Sort = { key: string; asc: boolean };
const SEED_SORT: Sort = { key: 'seed', asc: true };

function Logo({ teamId }: { teamId: number }) {
  const src = teamLogo(teamId);
  return (
    <TeamLink teamId={teamId} className="ck-logo-backing ck-st-logo" aria-label={TEAM_BY_ID.get(teamId)?.tricode}>
      {src && <img src={src} alt="" width={20} height={20} />}
    </TeamLink>
  );
}

function Seed({ t }: { t: SeededTeam }) {
  const tip = tieText(t);
  return tip ? (
    <span className="ck-st-tied" data-tip={tip} tabIndex={0} data-testid="tied-seed">
      {t.seed}
    </span>
  ) : (
    <>{t.seed}</>
  );
}

/** Places moved against the table a week earlier: green ▲2, red ▼1, grey – ; the old place on hover. */
function Move({ m }: { m?: SeedMove }) {
  if (!m) return null;
  const kind = m.places > 0 ? 'up' : m.places < 0 ? 'down' : 'same';
  return (
    <span className={`ck-st-move ck-st-move-${kind}`} data-tip={`Was ${ordinal(m.was)} on ${fmtDay(m.date)}`} tabIndex={0} data-testid="st-move" data-places={m.places}>
      {m.places > 0 ? `▲${m.places}` : m.places < 0 ? `▼${-m.places}` : '–'}
    </span>
  );
}

function TeamCell({ t }: { t: SeededTeam }) {
  return (
    <span className="ck-st-teamcell">
      <Logo teamId={t.teamId} />
      <TeamLink teamId={t.teamId} className="ck-st-name">
        {name(t.teamId)}
      </TeamLink>
      {t.clinch && (
        <span className={`ck-st-clinch${t.clinch === 'o' ? ' ck-st-out' : ''}`} data-tip={CLINCH_TEXT[t.clinch]} data-testid="clinch">
          {t.clinch}
        </span>
      )}
    </span>
  );
}

/** Line classes under a row: playoffs after seed 6, play-in after 10 (conference tables in seed order only). */
const lineClass = (i: number, lines: boolean) => (!lines ? '' : i + 1 === PLAYOFF_SEEDS ? ' ck-st-line-playoffs' : i + 1 === PLAY_IN_SEEDS ? ' ck-st-line-playin' : '');

export interface StandingsViewProps {
  data: CalendarData;
  /** The column set both tables show. */
  set: StandingsSet;
  /** The game page of the cells' game lists (CK-18); none: plain rows. */
  gameLink?: GameLink;
  timeZone?: string;
  /** Today (ET date): the newest date the table can show, and what "Today" goes back to. */
  today?: string;
  /** The past date shown; none: today's table. */
  date?: string;
  /** With it the title has ◀ ▶, a date picker and Today. */
  onDate?: (date: string | undefined) => void;
  /** "If the season ended today": the play-in and the playoff bracket from the table on show, in place of the wide tables. */
  playoff?: { open: boolean; picks: PlayoffPicks; onOpen: (open: boolean) => void; onPicks: (picks: PlayoffPicks) => void; scenarios?: ScenarioControl<StandingsScenario>; sim?: SimControl };
  /** The playoff race (CK-53): both conferences against the two lines, in place of the wide tables. */
  race?: { open: boolean; onOpen: (open: boolean) => void };
}

/** The standings simulator's state (CK-99), held by the destination so it lasts while another page is on show. */
export interface SimControl {
  on: boolean;
  onOn: (on: boolean) => void;
  state: SimState;
  onState: (state: SimState) => void;
}

/** The cells that open their games on hover (pinned by a click), CK-18. */
const CELL_GAMES: Partial<Record<string, CellGamesKey>> = { wl: 'wl', w: 'wl', l: 'wl', left: 'left', leftHome: 'leftHome', leftRoad: 'leftRoad', leftB2b: 'leftB2b', b2b1: 'b2b1', b2b2: 'b2b2' };

/** West and East side by side, one column set for both, one sort for both (each within its own conference). */
export default function StandingsView({ data, set, gameLink, timeZone, today, date, onDate, playoff, race }: StandingsViewProps) {
  // a past date is worked out when it is opened (cached per date), never ahead of it
  const dated = date ? standingsOn(data, date) : undefined;
  const games = dated?.games ?? data.games;
  const gamesPop = useHoverPopup(
    CELL_ATTR,
    (v) => {
      const [id, key] = v.split(':') as [string, CellGamesKey];
      return <CellGamesList data={data} teamId={Number(id)} cell={key} games={cellGames(games, Number(id), key)} gameLink={gameLink} timeZone={timeZone} />;
    },
    { className: 'ck-series-pop ck-st-games-pop', label: 'Games', testId: 'st-games-popup', pin: true },
  );
  // the simulator (CK-99): today's table only, while the regular season is on
  const simCtl = playoff?.sim;
  const season = useMemo(() => seasonOn(data.games), [data]);
  const simAvail = !!simCtl && !date && season;
  const simOn = simAvail && !!playoff?.open && simCtl.on;
  const simState = simCtl?.state;
  const simmed = useMemo(() => (simOn && simState ? simStandings(data.games, simState) : undefined), [simOn, simState, data]);
  const left = useMemo(() => (simAvail ? gamesLeft(data.games) : []), [simAvail, data]);
  const s = simmed ?? dated?.standings ?? leagueStandings(data);
  const range = useMemo(() => standingsDates(data), [data]);
  const shown = date ?? today ?? range?.last;
  const moves = useMemo(() => (shown ? placesMoved(data, shown, s) : new Map<number, SeedMove>()), [data, shown, s]);
  const [picking, setPicking] = useState(false);
  const pickRef = useRef<HTMLSpanElement>(null);
  const canNav = !!onDate && !!range && !!today && today > range.first;
  const go = (d: string) => onDate?.(!today || d >= today ? undefined : range && d < range.first ? range.first : d);
  const cols = useMemo(() => COLUMN_SETS[set].keys.map((k) => COLUMN_BY_KEY.get(k)!), [set]);
  const [sort, setSort] = useState<Sort>(SEED_SORT);
  // ratings.json (CK-19), fetched the first time the Ratings set is shown
  const [ratingsFile, setRatingsFile] = useState<RatingsFile>();
  useEffect(() => {
    if (set === 'ratings' && !ratingsFile) loadRatings().then(setRatingsFile, () => {});
  }, [set, ratingsFile]);
  const ratings = useMemo(() => (ratingsFile ? leagueRatings(data, ratingsFile) : undefined), [data, ratingsFile]);
  // a sort by a column the new set doesn't show goes back to seeds
  useEffect(() => setSort((cur) => (cur.key === 'seed' || COLUMN_SETS[set].keys.includes(cur.key) ? cur : SEED_SORT)), [set]);
  const lines = sort.key === 'seed' && sort.asc;
  const groups: { group: string; span: number; start: number }[] = [];
  cols.forEach((c, i) => {
    const last = groups[groups.length - 1];
    if (last && last.group === c.group) last.span++;
    else groups.push({ group: c.group, span: 1, start: i });
  });
  const gstart = (i: number) => i > 0 && cols[i - 1]!.group !== cols[i]!.group;
  const click = (key: string, asc: boolean) => setSort((cur) => (cur.key === key ? { key, asc: !cur.asc } : { key, asc }));
  const aria = (key: string) => (sort.key === key ? (sort.asc ? 'ascending' : 'descending') : undefined);
  const arrow = (key: string) => (sort.key === key ? (sort.asc ? ' ▲' : ' ▼') : '');
  const teamsOf = (conf: SeededTeam[]): Team[] => (ratings || dated ? conf.map((t) => ({ ...t, rating: ratings?.get(t.teamId), streakGame: dated?.lastGame.get(t.teamId) })) : conf);
  const sorted = (conf: SeededTeam[]) => {
    const teams = teamsOf(conf);
    if (sort.key === 'seed') return sort.asc ? teams : [...teams].reverse();
    const col = COLUMN_BY_KEY.get(sort.key)!;
    return [...teams].sort((a, b) => (sort.asc ? col.sort(a) - col.sort(b) : col.sort(b) - col.sort(a)) || a.seed - b.seed);
  };
  return (
    <section className="ck-standings" aria-label="Standings" data-testid="standings" {...gamesPop.handlers}>
      <div className={`ck-st-capture${playoff?.open ? ' ck-st-capture-po' : ''}${race?.open ? ' ck-st-capture-race' : ''}`} data-testid="standings-capture" data-set={set}>
        <header className="ck-st-head">
          {canNav && shown && (
            <span className="ck-st-datenav" data-capture-exclude="true">
              <button type="button" className="ck-arrow" aria-label="Previous day" title="The day before" data-testid="st-prev" disabled={shown <= range.first} onClick={() => go(addDays(shown, -1))}>
                ◀
              </button>
              <button type="button" className="ck-arrow" aria-label="Next day" title="The day after" data-testid="st-next" disabled={!date} onClick={() => go(addDays(shown, 1))}>
                ▶
              </button>
              <span className="ck-st-pick" ref={pickRef}>
                <DatePickButton open={picking} onClick={() => setPicking((o) => !o)} />
                {picking && (
                  <DatePicker
                    data={data}
                    date={shown}
                    tvOnly={false}
                    today={today}
                    cell={(d) => ({ enabled: d >= range.first && d <= today })}
                    onPick={(d) => (setPicking(false), go(d))}
                    onClose={(keyboard) => (setPicking(false), keyboard && pickRef.current?.querySelector('button')?.focus())}
                  />
                )}
              </span>
            </span>
          )}
          <h2 className="ck-st-title" data-testid="standings-title" data-date={date ?? ''}>
            {date ? `Standings on ${fmtDay(date)}` : 'Standings'}
          </h2>
          {canNav && date && (
            <button type="button" className="ck-today" data-testid="st-today" data-capture-exclude="true" title="Back to today’s standings" onClick={() => onDate(undefined)}>
              Today
            </button>
          )}
          <span className="ck-st-through" data-testid="standings-through">
            {s.through ? `Through ${fmtThrough(s.through)} · ${s.games} games` : 'No games played yet'}
          </span>
          {playoff && (
            <button type="button" className="ck-today ck-po-toggle" aria-pressed={playoff.open} data-testid="po-toggle" data-capture-exclude="true" title={playoff.open ? 'Back to the full tables' : 'The play-in and the playoff bracket from this table: click teams through to the champion'} onClick={() => playoff.onOpen(!playoff.open)}>
              {date ? `If the season ended on ${fmtDay(date)}` : 'If the season ended today'}
            </button>
          )}
          {race && (
            <button type="button" className="ck-today ck-po-toggle" aria-pressed={race.open} data-testid="race-toggle" data-capture-exclude="true" title={race.open ? 'Back to the full tables' : 'Who is in, who is in the play-in, who is out: every team against the two lines'} onClick={() => race.onOpen(!race.open)}>
              Playoff race
            </button>
          )}
        </header>
        {race?.open ? (
          <PlayoffRace standings={s} games={games} gameLink={gameLink} timeZone={timeZone} when={date ? `on ${fmtDay(date)}` : 'today'} seedCell={(t) => <Seed t={t} />} teamCell={(t) => <TeamCell t={t} />} />
        ) : playoff?.open ? (
          <PlayoffPicture
            standings={s}
            picks={playoff.picks}
            onPicks={playoff.onPicks}
            scenarios={
              playoff.scenarios &&
              ((bracket) => (
                <ScenarioBar
                  {...playoff.scenarios!}
                  codec={standingsCodec}
                  picks={{ bracket, sim: simOn ? simCtl!.state : NO_SIM }}
                  onLoad={(x) => {
                    playoff.onPicks(x.bracket);
                    if (!simCtl) return;
                    simCtl.onState(x.sim);
                    if (simulated(x.sim) && simAvail) simCtl.onOn(true);
                  }}
                />
              ))
            }
            sim={
              simAvail && simCtl
                ? {
                    on: simCtl.on,
                    onOn: simCtl.onOn,
                    changed: simulated(simCtl.state),
                    onReset: () => simCtl.onState(NO_SIM),
                    panel: (
                      <SimGames
                        left={left}
                        picks={simCtl.state.games}
                        onPick={(id, team) => simCtl.onState({ ...simCtl.state, games: pickGame(simCtl.state.games, id, team) })}
                        onFill={() => simCtl.onState({ ...simCtl.state, games: fillBetterRecord(left, simCtl.state.games, s) })}
                        onClear={() => simCtl.onState({ ...simCtl.state, games: new Map() })}
                      />
                    ),
                  }
                : undefined
            }
            table={(conf, out, inAs) => (
              <MiniTable
                conf={conf}
                teams={teamsOf(s[conf])}
                testId="po-mini"
                out={out}
                inAs={inAs}
                brief
                drag={
                  simOn && simCtl
                    ? {
                        ordered: orderedConfs(s, simCtl.state.order).includes(conf),
                        onMove: (from, to) => simCtl.onState({ ...simCtl.state, order: { ...simCtl.state.order, [conf]: moveTeam(s[conf], from, to) } }),
                        onClear: () => simCtl.onState({ ...simCtl.state, order: { ...simCtl.state.order, [conf]: undefined } }),
                      }
                    : undefined
                }
              />
            )}
          />
        ) : (
        <>
        <div className="ck-st-pair">
          {(['West', 'East'] as const).map((conf) => (
            <table key={conf} className="ck-st-table" data-conference={conf} data-testid="standings-table">
              <thead>
                <tr className="ck-st-groups">
                  <th colSpan={3} className="ck-st-conf">
                    {conf}ern Conference
                  </th>
                  {groups.map((g) => (
                    <th key={g.start} colSpan={g.span} className={`${g.group ? 'ck-st-group' : ''}${gstart(g.start) ? ' ck-st-gstart' : ''}`}>
                      {g.group}
                    </th>
                  ))}
                </tr>
                <tr className="ck-st-cols">
                  <th aria-sort={aria('seed')} className="ck-st-seed">
                    <button type="button" onClick={() => click('seed', true)} data-tip="Seed">
                      Seed
                      {arrow('seed')}
                    </button>
                  </th>
                  <th className="ck-st-movecol" data-tip={`Places moved in ${MOVE_DAYS} days`}>
                    ±
                  </th>
                  <th className="ck-st-team">Team</th>
                  {cols.map((c, i) => (
                    <th key={c.key} aria-sort={aria(c.key)} className={gstart(i) ? 'ck-st-gstart' : undefined}>
                      <button type="button" onClick={() => click(c.key, !!c.asc)} data-tip={c.tip} data-col={c.key}>
                        {c.label}
                        {arrow(c.key)}
                      </button>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {sorted(s[conf]).map((t, i) => (
                  <tr key={t.teamId} data-team={t.tricode} data-seed={t.seed} className={`ck-st-row${lineClass(i, lines)}`}>
                    <td className="ck-st-seed">
                      <Seed t={t} />
                    </td>
                    <td className="ck-st-movecol">
                      <Move m={moves.get(t.teamId)} />
                    </td>
                    <td className="ck-st-team">
                      <TeamCell t={t} />
                    </td>
                    {cols.map((c, j) => (
                      <td key={c.key} data-col={c.key} className={gstart(j) ? 'ck-st-gstart' : undefined}>
                        {CELL_GAMES[c.key] ? (
                          <span className="ck-st-games" {...{ [CELL_ATTR]: `${t.teamId}:${CELL_GAMES[c.key]}` }} tabIndex={0} role="button" aria-label={`${t.tricode} ${c.tip}: show the games`}>
                            {c.cell(t)}
                          </span>
                        ) : (
                          c.cell(t)
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          ))}
        </div>
        <Legend ratings={set === 'ratings'} past={!!date} />
        </>
        )}
      </div>
      {gamesPop.node}
    </section>
  );
}

/**
 * A conference in short: seed, team, W-L, GB, last 10, streak, and the lines (the popup; beside the playoff bracket).
 * `brief`: without last 10 and streak (beside the bracket, which needs the width).
 * `out`: teams to dim (the play-in sent them home; seeds 11–15 with them); `inAs`: teams the play-in let in, and their seed.
 */
function MiniTable({ conf, teams, testId, out, inAs, brief = false, drag }: { conf: 'West' | 'East'; teams: Team[]; testId: string; out?: ReadonlySet<number>; inAs?: ReadonlyMap<number, number>; brief?: boolean; drag?: MiniDrag }) {
  // the simulator's drag (CK-99): the row picked up, and the place it would go to
  const [from, setFrom] = useState<number>();
  const [over, setOver] = useState<number>();
  const end = () => (setFrom(undefined), setOver(undefined));
  const rowDrag = (i: number) =>
    drag
      ? {
          draggable: true,
          onDragStart: (e: React.DragEvent) => {
            e.dataTransfer.effectAllowed = 'move';
            e.dataTransfer.setData('text/plain', String(i));
            setFrom(i);
          },
          onDragOver: (e: React.DragEvent) => {
            if (from === undefined) return;
            e.preventDefault();
            e.dataTransfer.dropEffect = 'move';
            if (over !== i) setOver(i);
          },
          onDrop: (e: React.DragEvent) => {
            e.preventDefault();
            if (from !== undefined && from !== i) drag.onMove(from, i);
            end();
          },
          onDragEnd: end,
          onKeyDown: (e: React.KeyboardEvent) => {
            // the keyboard's drag: Alt + ↑ / ↓ moves the focused row one place
            if (!e.altKey || (e.key !== 'ArrowUp' && e.key !== 'ArrowDown')) return;
            e.preventDefault();
            const to = i + (e.key === 'ArrowUp' ? -1 : 1);
            if (to >= 0 && to < teams.length) drag.onMove(i, to);
          },
          tabIndex: 0,
          title: 'Drag to another place in the conference (or Alt + ↑ / ↓)',
        }
      : {};
  const dropClass = (i: number) => (from === undefined || over !== i || over === from ? '' : over < from ? ' ck-sim-drop-above' : ' ck-sim-drop-below');
  return (
    <table className={`ck-st-mini${drag ? ' ck-sim-drag' : ''}`} data-conference={conf} data-testid={testId} data-order={drag?.ordered ? 'yours' : undefined}>
      <thead>
        <tr>
          <th className="ck-st-seed">{conf}</th>
          <th className="ck-st-team">
            {drag?.ordered && (
              <span className="ck-sim-yours" data-testid="sim-yours">
                Your order
                <button type="button" aria-label={`${conf}: back to the table's order`} title="Back to the order of the records" data-testid="sim-yours-clear" onClick={drag.onClear}>
                  ×
                </button>
              </span>
            )}
          </th>
          <th>W-L</th>
          <th>GB</th>
          {!brief && <th>L10</th>}
          {!brief && <th>Strk</th>}
        </tr>
      </thead>
      <tbody>
        {teams.map((t, i) => (
          <tr key={t.teamId} data-team={t.tricode} data-out={out && (out.has(t.teamId) || i >= PLAY_IN_SEEDS) ? 'true' : undefined} className={`ck-st-row${lineClass(i, true)}${out && (out.has(t.teamId) || i >= PLAY_IN_SEEDS) ? ' ck-po-row-out' : ''}${dropClass(i)}${from === i ? ' ck-sim-dragging' : ''}`} {...rowDrag(i)}>
            <td className="ck-st-seed">
              <Seed t={t} />
            </td>
            <td className="ck-st-team">
              <TeamCell t={t} />
              {inAs?.has(t.teamId) && (
                <span className="ck-po-in" data-testid="po-in">
                  seed {inAs.get(t.teamId)}
                </span>
              )}
            </td>
            <td>{fmtRec(t)}</td>
            <td>{fmtGb(t.gb)}</td>
            {!brief && <td>{fmtRec(t.last10)}</td>}
            {!brief && (
              <td>
                <Streak t={t} />
              </td>
            )}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** A conference table's drag in the simulator: `ordered` while its dragged order is on show. */
interface MiniDrag {
  ordered: boolean;
  onMove: (from: number, to: number) => void;
  onClear: () => void;
}

function Legend({ ratings, past }: { ratings: boolean; past: boolean }) {
  return (
    <p className="ck-st-legend" data-testid="standings-legend">
      <span className="ck-st-key ck-st-key-playoffs" /> Playoffs (1–6) <span className="ck-st-key ck-st-key-playin" /> Play-in (7–10) ·{' '}
      x playoffs · pi play-in · o eliminated · w / e conference · a c se nw p sw division · Underlined seed: tied, hover for the tiebreakers (NBA
      rules, L.2) · ▲ ▼ places moved in {MOVE_DAYS} days · Cup games count, the Cup Championship doesn’t
      {ratings && ' · Ratings: points per 100 possessions, possessions from ESPN’s team statistics (updated daily); small text: league rank'}
      {ratings && past && ' · Ratings are today’s, on every date'}
    </p>
  );
}

/** Where the popup's place and size are remembered (shared origin with the whiteboard, hence the prefix). */
export const ST_POP_KEY = 'ck:stpop:v1';
/** The popup's smallest size (px): the header's tools and a few rows of one table. */
export const ST_POP_MIN = { w: 360, h: 200 };

/**
 * The condensed popup: both conferences side by side — seed, team, W-L, GB, last 10, streak, and the lines. Moved by
 * its header, resized from its edges and corners (the tables wrap or scroll inside), kept in the window; its place and
 * size are remembered, "↺" puts the default back.
 */
export function StandingsPopup({ data, onClose }: { data: CalendarData; onClose: () => void }) {
  const s = leagueStandings(data);
  const { ref, box, style, dragProps, edgeProps, reset } = useFloatBox(ST_POP_KEY, ST_POP_MIN);
  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    const outside = (e: PointerEvent) => {
      const t = e.target as Element;
      if (ref.current?.contains(t) || t.closest?.('[data-testid="standings-button"]')) return;
      onClose();
    };
    window.addEventListener('keydown', esc);
    document.addEventListener('pointerdown', outside, true);
    return () => (window.removeEventListener('keydown', esc), document.removeEventListener('pointerdown', outside, true));
  }, [onClose, ref]);
  return (
    <div
      ref={ref}
      className={`ck-st-pop${box ? ' ck-st-pop-placed' : ''}`}
      role="dialog"
      aria-label="Standings"
      data-testid="standings-popup"
      // its own drags move and resize it: never a selection marquee
      data-no-marquee
      style={style}
    >
      {EDGES.map((e) => (
        <div key={e} className={`ck-float-grip ck-float-${e}`} data-grip={e} aria-hidden="true" {...edgeProps(e)} />
      ))}
      <div className="ck-st-pop-scroll" data-testid="standings-popup-scroll">
      <div className="ck-st-pop-body" data-testid="standings-popup-body">
        <header className="ck-st-pop-head" data-testid="standings-popup-head" title="Drag to move" {...dragProps}>
          <h2 className="ck-st-title">Standings</h2>
          <span className="ck-st-through">{s.through ? `Through ${fmtThrough(s.through)}` : 'No games played yet'}</span>
          <span className="ck-st-pop-tools" data-capture-exclude="true">
            {box && (
              <button type="button" className="ck-st-pop-close ck-st-pop-reset" aria-label="Reset position and size" title="Reset position and size" onClick={reset} data-testid="standings-popup-reset">
                ↺
              </button>
            )}
            <CopyButton label="Copy standings as image" of=".ck-st-pop-body" testId="standings-popup-copy" />
            <button type="button" className="ck-st-pop-close" aria-label="Close" onClick={onClose} data-testid="standings-popup-close">
              ×
            </button>
          </span>
        </header>
        <div className="ck-st-pop-grid">
          {(['West', 'East'] as const).map((conf) => (
            <MiniTable key={conf} conf={conf} teams={s[conf]} testId="standings-mini" />
          ))}
        </div>
      </div>
      </div>
    </div>
  );
}
