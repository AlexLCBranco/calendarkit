// The header's Key (CK-132): what the chips and marks of the page that is open mean, each drawn like the mark itself.
// A page says which key is its own (`usePageKey`); a page with nothing to explain says none, and has no Key button.
// Where a page draws a key of its own (Standings, the league week, the Cup schedule, the maps), this has the same one.
// The marks are drawn only while the Key is open, so a page never holds a second, hidden set of them.

import { useLayoutEffect, type ReactNode } from 'react';
import { cupNights, cupStageLabel } from '../data/cupSchedule';
import type { CalendarData } from '../data/model';
import { SPOT_EDGE_DAYS, SPOT_MILES, SPOT_REST_DAYS, SPOT_ROAD_GAME, SPOT_STRETCH_GAMES } from '../data/spots';
import { PRIVATE_SITE } from '../gate';
import { B2BPinKey, FlightNote, LegendKeys, PlainPinKey, STRETCH_TEXT } from '../map/LegendKeys';
import { CupSquare } from '../slate/CupSquare';
import { B2BBadge, NightIcon } from '../slate/Fatigue';
import { WEEK_MARKS } from './FatigueMark';
import { GRID_MARKS } from './LeagueGridView';
import { AwayIcon, BetIcon, Eyes } from '../slate/MarksSpot';
import { HostTag } from '../slate/VenueMarker';
import { distanceText, useDistanceUnit } from './distance';
import { PlaneIcon } from './GameCard';
import { PopoverButton } from './Popover';
import { StandingsLegend } from './StandingsLegend';
import { createValueStore, useValue, type ValueStore } from './valueStore';

/** The pages with a key. `+map`: the travel map is beside the list; `standings-…`: the page's own line's two extras. */
export type KeyId =
  | 'slate'
  | 'spots'
  | 'league-list'
  | 'league-list+map'
  | 'league-list-narrow'
  | 'league-week'
  | 'league-grid'
  | 'team-list'
  | 'team-list+map'
  | 'team-calendar'
  | 'matchup-list'
  | 'matchup-calendar'
  | 'standings'
  | 'standings-games'
  | 'standings-ratings'
  | 'standings-ratings-past'
  | 'playoff-race'
  | 'playoff-picture'
  | 'cup-groups'
  | 'cup-bracket'
  | 'cup-schedule'
  | 'cup-team'
  | 'cup-simulator'
  | 'cup-season'
  | 'cup-season-bracket';

export type KeyStore = ValueStore<KeyId | undefined>;
export const createKeyStore = (): KeyStore => createValueStore<KeyId | undefined>(undefined);

/** The page on show says which key is its own (undefined: none). */
export function usePageKey(store: KeyStore, active: boolean, id: KeyId | undefined) {
  useLayoutEffect(() => {
    if (active) store.set(id);
  }, [store, active, id]);
}

type Row = [mark: ReactNode, text: ReactNode];

const Rest = ({ d, before = false }: { d: number; before?: boolean }) => <span className={`ck-fx-rest ck-fx-rest-${before ? 'before' : 'after'}${d === 2 ? ' ck-fx-rest-short' : ''}`}>{d}d</span>;
const Streak = ({ w }: { w?: boolean }) => <b className={`ck-key-streak ${w ? 'ck-streak-w' : 'ck-streak-l'}`}>{w ? 'W3' : 'L2'}</b>;

const STREAK: Row = [<><Streak w /> <Streak /></>, '3 wins in a row; 2 losses in a row'];
const SERIES: Row[] = [
  [<span className="ck-series">G2/4</span>, 'the 2nd of the two teams’ 4 games this season'],
  [<span className="ck-series ck-series-rematch">G2/4</span>, 'the same: two games in a row against the same team'],
];
const TV: Row = [<span className="ck-tag ck-tv">TV</span>, 'on US national TV (point at it for the channels)'];
const TV_LINE: Row = [<span className="ck-key-green" />, 'green: a game on US national TV'];
const STAR: Row = [<span className="ck-bigday-mark">★</span>, 'a game on a big day, such as Christmas (point at it for the day)'];
const BIG_DAY: Row = [<span className="ck-bigday">Christmas</span>, 'a big day: click it for that day’s Slate'];
const NEUTRAL: Row = [<b>N</b>, 'in place of the @: a neutral court'];
const EYES: Row[] = [
  [<Eyes />, 'you will watch it (with a red dot: recorded)'],
  [<Eyes watched />, 'you watched it'],
];
const NOTE: Row = [<span className="ck-note-mark ck-key-note"><span className="ck-note-n">N</span></span>, 'you wrote a note on this game'];
const CUP: Row = [<span className="ck-tag ck-cup">Cup</span>, 'an NBA Cup game'];

/** The rows with the full marks (Slate, lists): the back-to-back badge with its two nights, the stretch, the rest days. */
const fatigueRows = (stretch: string): Row[] => [
  [<B2BBadge leg={1} />, 'back-to-back, 1st night (again tomorrow)'],
  [<B2BBadge leg={2} />, 'back-to-back, 2nd night (played yesterday)'],
  [<><NightIcon home={false} tonight={false} /> <NightIcon home tonight /></>, 'the two nights: a plane is away, a house is home; tonight is the bright one'],
  [<span className="ck-fx-chip" data-nth={2}>{stretch}</span>, '4 games in 6 days, tonight the 2nd'],
  [<Rest d={4} />, '4 days since the last game'],
  [<Rest d={4} before />, '4 days until the next game'],
  [<Rest d={2} />, '2 days: the same, fainter'],
];
/** The calendars' marks, one line per team. */
const calendarRows: Row[] = [
  [<span className="ck-b2b-label">{PRIVATE_SITE /* @site back-to-back-badge */ ? '' : 'B2B '}1/2 · HA</span>, 'back-to-back, 1st night; HA: home, then away'],
  [<span className="ck-b2b-label ck-b2b-n2">{PRIVATE_SITE /* @site back-to-back-badge */ ? '' : 'B2B '}2/2 <PlaneIcon /></span>, 'back-to-back, 2nd night; the plane: they change cities between the two'],
  [<span className="ck-tif" data-nth={2}>4in6 · 2nd</span>, '4 games in 6 days, this one the 2nd'],
  [<span className="ck-opp-rest">4d</span>, '4 days off before this game (2 days: fainter)'],
];
const RUNS: Row[] = [
  [<span data-run="road"><span className="ck-run-label">Road trip · 2/5</span></span>, 'the 2nd of 5 away games in a row'],
  [<span data-run="home"><span className="ck-run-label">Homestand · 2/5</span></span>, 'the 2nd of 5 home games in a row'],
];
/** The lists' short chips (CK-148). */
const RUN_CHIPS: Row[] = [
  [<span data-run="road"><span className="ck-run-label">Road 2/5</span></span>, 'road trip: the 2nd of 5 away games in a row'],
  [<span data-run="home"><span className="ck-run-label">Home 2/5</span></span>, 'homestand: the 2nd of 5 home games in a row'],
];
/** Cup and league lines without room for badges: the marks on the team's letters. */
const lettersRows: Row[] = [
  [<span className="ck-fm ck-fm-n1">BOS</span>, 'back-to-back, 1st night'],
  [<span className="ck-fm ck-fm-n2">BOS</span>, 'back-to-back, 2nd night'],
  [<span className="ck-key-plane"><PlaneIcon /></span>, 'they change cities between the two nights'],
  [<span className="ck-fm-key-tif">BOS</span>, STRETCH_TEXT],
];
const sq = (win: boolean) => <CupSquare g={{ gameId: 'key', opponent: 'BOS', home: win, played: true, win }} tip="" />;
const CUP_GROUPS: Row[] = [
  [<span className="ck-cup-mark ck-cup-star">★</span>, 'leads its group (won it, once it is over)'],
  [<span className="ck-cup-mark ck-cup-wc">WC</span>, 'the wild card: the best 2nd place in the conference'],
];
const CUP_SQUARES: Row = [<>{sq(true)}{sq(false)}</>, 'its group games: vs at home, @ away; green won, red lost'];
const DIFF: Row = [<span className="ck-cup-chip ck-cup-pos">+12</span>, 'points scored minus points allowed in group games'];
const HOST: Row = [<HostTag />, 'plays at home'];
const SEED: Row = [<b>1</b>, 'the number before a team: its seed in the conference'];

/** The count on the plane and the house (CK-204: the Slate, the League List). */
const tripKey = (kind: 'road' | 'home') => (
  <span className="ck-fx-trip ck-key-trip" data-trip={kind}>
    <i className={`ck-fx-icon ck-fx-${kind === 'home' ? 'home' : 'away'} ck-fx-tonight`} />
    <b className="ck-fx-count">3/5</b>
  </span>
);
const TRIPS: Row[] = [
  [tripKey('road'), 'road trip: the 3rd of 5 away games in a row'],
  [tripKey('home'), 'homestand: the 3rd of 5 home games in a row'],
];
const listRows: Row[] = [STREAK, ...fatigueRows('4in6 · 2nd')];
const ownMarks: Row[] = [...EYES, NOTE];

function rowsOf(id: KeyId, unit: 'mi' | 'km'): Row[] {
  switch (id) {
    case 'slate':
      return [
        STREAK,
        ...fatigueRows('4in6'),
        ...TRIPS,
        ...SERIES,
        TV,
        STAR,
        NEUTRAL,
        ...(PRIVATE_SITE /* @site slate-odds */ ? [[<b>1.85</b>, 'the odds that this team wins'] as Row] : []),
        [<span className="ck-cold-mark">❄</span>, 'very cold there at tip-off'],
        ...EYES,
        ...(PRIVATE_SITE /* @site slate-marks */ ? [[<AwayIcon />, 'stay away'] as Row, [<BetIcon />, 'the one bet'] as Row] : []),
      ];
    case 'spots':
      return [
        STREAK,
        [<span className="ck-spot-val ck-spot-rest-long">{SPOT_REST_DAYS} days</span>, `${SPOT_REST_DAYS} days or more since the last game`],
        [<span className="ck-spot-val ck-spot-b2b ck-spot-b2b-2">2nd · HA</span>, 'back-to-back, 2nd night; HA: home, then away'],
        [<span className="ck-spot-val ck-spot-stretch">4in6 · 3rd</span>, `4 games in 6 days, tonight the 3rd (brighter from ${SPOT_STRETCH_GAMES} games)`],
        [<span className="ck-spot-val ck-spot-road">Road trip 2/5</span>, `the 2nd of 5 away games in a row (framed from the ${SPOT_ROAD_GAME}th)`],
        [<span className="ck-spot-val ck-spot-home">Homestand 2/5</span>, 'the 2nd of 5 home games in a row'],
        [<span className="ck-spot-val ck-spot-far">{distanceText(SPOT_MILES, unit)}</span>, `from the last game’s arena (framed from ${distanceText(SPOT_MILES, unit)}); clock +1h: how the clock changes`],
        [<span className="ck-spot-val ck-spot-edge-plus ck-spot-edge-big">+{SPOT_EDGE_DAYS} days</span>, 'more days of rest than the opponent'],
        // the chips under a card's time (CK-141)
        ...SERIES,
        CUP,
        TV,
        NEUTRAL,
        NOTE,
      ];
    case 'league-list':
    case 'league-list+map':
      return [...listRows, ...TRIPS, [<span className="ck-fm-key-tif">BOS</span>, STRETCH_TEXT], [<b>2nd E</b>, '2nd in the East'], ...SERIES, TV, STAR, NEUTRAL, ...ownMarks];
    case 'league-list-narrow':
      return [...lettersRows, ...SERIES, TV, STAR, NEUTRAL, ...ownMarks];
    case 'league-week':
      return [...WEEK_MARKS.map(([cls, text]): Row => [<span className={`ck-fm ${cls}`}>BOS</span>, text]), TV, TV_LINE, BIG_DAY];
    case 'league-grid':
      return [
        ...GRID_MARKS.map(([cls, sample, text]): Row => [<span className={`ck-gcell ${cls}`}>{sample}</span>, text]),
        [<><span className="ck-gcell ck-gcell-w">W</span> <span className="ck-gcell ck-gcell-l">L</span></>, 'won, lost: the row’s team’s score first'],
        [<span className="ck-slate-tv-pill">TV</span>, TV[1]],
        [<span className="ck-fx-chip" data-nth={2}>4in6</span>, '4 games in 6 days, this one the 2nd'],
        [<Rest d={4} />, '4 days since the last game'],
        [<Rest d={4} before />, '4 days until the next game'],
        NEUTRAL,
        BIG_DAY,
      ];
    case 'team-list':
    case 'team-list+map':
      return [...listRows, ...RUN_CHIPS, ...SERIES, TV, STAR, NEUTRAL, [<b>G30</b>, 'the team’s 30th game of the season'], ...ownMarks];
    case 'team-calendar':
      return [STREAK, ...calendarRows, ...RUNS, ...SERIES, CUP, TV, TV_LINE, BIG_DAY, NEUTRAL, ...ownMarks];
    case 'matchup-list':
      return [...listRows, ...RUN_CHIPS, CUP, TV, NEUTRAL, NOTE];
    case 'matchup-calendar':
      return [...WEEK_MARKS.map(([cls, text]): Row => [<span className={`ck-fm ${cls}`}>BOS</span>, `the opponent: ${text}`]), NEUTRAL, NOTE];
    case 'playoff-race':
      return [
        [<><span className="ck-race-res ck-race-w ck-key-sq">W</span> <span className="ck-race-res ck-race-l ck-key-sq">L</span></>, 'won, lost: the newest at the right'],
        [<span className="ck-race-next ck-race-next-race">BOS</span>, 'blue frame: a game against a team in the same race, it counts double'],
      ];
    case 'playoff-picture':
      return [[<span className="ck-po-home">H</span>, 'home court'], SEED];
    case 'cup-groups':
    case 'cup-season':
      return [...CUP_GROUPS, CUP_SQUARES, DIFF, ...(id === 'cup-season' ? [HOST] : [])];
    case 'cup-bracket':
    case 'cup-season-bracket':
      return [SEED, HOST, CUP_GROUPS[1]!, [<b>3-1 +51</b>, 'group play: won-lost, and points scored minus points allowed'], ...(PRIVATE_SITE /* @site cup-history */ && id === 'cup-season-bracket' ? [[<b>16-8</b>, 'under a team: its season record before the game, its days of rest and its miles to get there'] as Row] : [])];
    case 'cup-simulator':
      return [...CUP_GROUPS, DIFF, [<b>H2H</b>, 'a tie settled by the games between the tied teams'], [<b>PD</b>, 'a tie settled by the points difference'], HOST];
    case 'cup-schedule':
      return [...lettersRows, [<HostTag compact />, 'plays at home'], [<b>BOS</b>, 'won the game'], [<span className="ck-cg-stakes" />, 'a big game tonight: it can decide something in the Cup (point at the row)'], NEUTRAL, NOTE];
    case 'cup-team':
      return [...listRows, CUP, TV, STAR, NEUTRAL];
    default:
      return [];
  }
}

/** The key of one page: one mark a row, then the map's own line where a map is beside the list. */
export function PageKey({ id, data, today }: { id: KeyId; data: CalendarData; today: string }) {
  const unit = useDistanceUnit();
  if (id.startsWith('standings')) return <StandingsLegend games={id === 'standings-games'} ratings={id.startsWith('standings-ratings')} past={id === 'standings-ratings-past'} />;
  return (
    <>
      <dl className="ck-key-rows ck-fm-legend ck-fx-legend">
        {rowsOf(id, unit).map(([mark, text], i) => (
          <div key={i} className="ck-key-row">
            <dt>{mark}</dt>
            <dd>{text}</dd>
          </div>
        ))}
      </dl>
      {id.endsWith('+map') && (
        <div className="ck-key-map" data-testid="key-map">
          <span className="ck-pop-head">Map</span>
          <div className="ck-map-legend">
            {id === 'league-list+map' ? <LegendKeys a="away" b="home" /> : <LegendKeys a="this team" b="opponent" />}
            <FlightNote />
            {id === 'league-list+map' && <B2BPinKey />}
            {id === 'league-list+map' && <PlainPinKey />}
          </div>
        </div>
      )}
      {id.startsWith('cup') && (
        <span className="ck-info-cup">
          NBA Cup: <span data-testid="cup-stage">{cupStageLabel(cupNights(data), today)}</span>
        </span>
      )}
    </>
  );
}

/** The header's "Key" button: nothing on a page without a key. */
export function KeyButton({ store, data, today }: { store: KeyStore; data: CalendarData; today: string }) {
  const id = useValue(store);
  if (!id) return null;
  return (
    <PopoverButton label="Key" text testId="key-button" title="What the chips and marks on this page mean" popClass=" ck-key-pop" onlyOpen icon={<KeyIcon />}>
      <span className="ck-pop-head">Key to this page</span>
      <PageKey id={id} data={data} today={today} />
    </PopoverButton>
  );
}

/** Three marks with their lines of text. */
const KeyIcon = () => (
  <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
    <path fill="currentColor" d="M1.5 2h3v3h-3zM1.5 6.5h3v3h-3zM1.5 11h3v3h-3z" />
    <path fill="currentColor" d="M6.5 2.8h8v1.4h-8zM6.5 7.3h8v1.4h-8zM6.5 11.8h8v1.4h-8z" opacity=".55" />
  </svg>
);
