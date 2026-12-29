// The Standings destination: West | East side by side in one of the column sets (desktop); or a past season (CK-24):
// its final standings, play-in and playoff bracket, picked in the What row's season menu.

import { Suspense, useEffect, useState, type RefObject } from 'react';
import { lazyPart } from '../lazyPart';
import { HISTORY_YEARS, seasonLabel } from '../data/nbaHistory';
import type { PlayoffPicks } from '../data/playoffPicture';
import { standingsCodec } from '../data/scenarios';
import { NO_SIM, type SimState } from '../data/standingsSim';
import { useScenarios } from './ScenarioBar';
import { PRIVATE_SITE, SeasonMenu } from '../gate';
import type { ScheduleGame } from '../shared/nba-schedule/parse';
import { seasonDay } from './calendarState';
import { capturePixelRatio, copyElement, COPY_PIXEL_RATIO } from './copyAsImage';
import { usePageKey } from './PageKey';
import { DestinationFrame, type DestinationApi, type DestinationProps } from './destination';
import { PageRow } from './Header';
import { Segmented } from './Segmented';
import { COLUMN_SETS, FIRST_SET, SET_OPTIONS, type StandingsSet } from './standingsSets';

/** The standings view, its own chunk (shared with the shell's Quick standings popup), loaded on first use. */
const StandingsView = lazyPart(() => import('./Standings'));
/** A past season, its own chunk (and its data) loaded only when one is opened. */
const NbaHistory = PRIVATE_SITE /* @site standings-seasons */ ? lazyPart(() => import('./NbaHistory')) : undefined;

export interface StandingsApi extends DestinationApi {
  /** The column set on show (the address's `set=`, the page's snapshot). */
  set: StandingsSet;
  setSet(set: StandingsSet): void;
  /** The past season on show (its end year), or undefined for this season. */
  season?: number;
  setSeason(year: number | undefined): void;
  /** A past season on one of its playoff series ("View series"): the series outlined and in view. */
  showSeries(year: number, series: string): void;
  /** The team highlighted (CK-145), until another page is opened. */
  team?: number;
  setTeam(teamId: number | undefined): void;
  /** This season's full tables, today, with the team highlighted: a click on its place. */
  showTeam(teamId: number): void;
}

export const isHistoryYear = (y: unknown): y is number => PRIVATE_SITE /* @site standings-seasons */ && typeof y === 'number' && HISTORY_YEARS.includes(y);

export const isStandingsSet = (x: unknown): x is StandingsSet => typeof x === 'string' && Object.hasOwn(COLUMN_SETS, x);

export function StandingsDestination(p: DestinationProps & { initial?: StandingsSet; initialSeason?: number; initialSeries?: string; initialTeam?: number; /** A team's calendar on a game (a click on a square). */ openGame?: (teamId: number, g: ScheduleGame) => void; api: RefObject<StandingsApi | undefined> }) {
  const { active, data, today, root, slots, gameLink, timeZone } = p;
  // The column set both conference tables show — in the address and the page history, never stored
  const [stSet, setStSet] = useState<StandingsSet>(p.initial ?? FIRST_SET);
  // the past date this season's table shows (none: today); not in the address: a fresh visit opens on today
  const [date, setDate] = useState<string>();
  // "If the season ended today": on or off, and its picks (kept while another page is on show)
  const [playoff, setPlayoff] = useState(false);
  // the playoff race (CK-53); one of the two at a time, in place of the wide tables
  const [race, setRace] = useState(false);
  const [playoffPicks, setPlayoffPicks] = useState<PlayoffPicks>(() => new Map());
  const playoffScenarios = useScenarios('playoff', standingsCodec);
  // the standings simulator (CK-99): on or off, and its picks and dragged order (kept while another page is on show)
  const [simOn, setSimOn] = useState(false);
  const [sim, setSim] = useState<SimState>(NO_SIM);
  const [season, setSeason] = useState<number | undefined>(isHistoryYear(p.initialSeason) ? p.initialSeason : undefined);
  // the playoff series a "View series" link asked for, for the season it belongs to
  const [focus, setFocus] = useState<{ year: number; series: string } | undefined>(() => (isHistoryYear(p.initialSeason) && p.initialSeries ? { year: p.initialSeason, series: p.initialSeries } : undefined));
  const [team, setTeam] = useState<number | undefined>(p.initialTeam);
  // the highlight answers one click: it goes when Standings is left (back / forward put it back)
  useEffect(() => {
    if (!active) setTeam(undefined);
  }, [active]);
  // a new column set is a new page (its address, back / forward)
  useEffect(() => p.rendered());
  // a past season's page has no marks to explain
  usePageKey(p.pageKey, active, season ? undefined : race ? 'playoff-race' : playoff ? 'playoff-picture' : PRIVATE_SITE /* @site standings-ratings */ && stSet === 'ratings' ? (date && date < today ? 'standings-ratings-past' : 'standings-ratings') : stSet === 'games' ? 'standings-games' : 'standings');

  p.api.current = {
    set: stSet,
    setSet: setStSet,
    season,
    setSeason,
    showSeries: (year, series) => {
      if (!isHistoryYear(year)) return;
      setSeason(year);
      setFocus({ year, series });
    },
    team,
    setTeam,
    showTeam: (teamId) => {
      setTeam(teamId);
      setSeason(undefined);
      setDate(undefined);
      setPlayoff(false);
      setRace(false);
    },
    lookingAt: () => seasonDay(data, today),
    label: () => (season ? `NBA ${seasonLabel(season)}` : race ? 'Playoff race' : stSet === FIRST_SET ? 'Standings' : `Standings · ${COLUMN_SETS[stSet].label}`),
    // the heading, both conference tables in the current column set and the legend, as on screen
    copy: (button, out) => {
      const node = root.current?.querySelector<HTMLElement>(season ? '[data-testid="nba-history"]' : '[data-testid="standings-capture"]');
      if (!node) return Promise.reject(new Error('the standings are not on screen yet'));
      button.dataset.captured = `${node.scrollWidth}x${node.scrollHeight}@${capturePixelRatio(node.scrollWidth, node.scrollHeight, COPY_PIXEL_RATIO)}`;
      return copyElement(node, 1, undefined, out);
    },
    selKind: undefined,
  };

  if (!active) return null;
  return (
    <DestinationFrame
      slots={slots}
      what={
        // the public site has this season only (CK-121): nothing to pick
        PRIVATE_SITE /* @site standings-seasons */ && <PageRow label="What" className=" ck-prow-what">
          <SeasonMenu value={season} onChange={setSeason} />
        </PageRow>
      }
      sub={
        season || playoff || race ? null : (
          <PageRow label="How">
            <Segmented label="Standings columns" value={stSet} options={SET_OPTIONS} onChange={setStSet} />
          </PageRow>
        )
      }
    >
      {season && NbaHistory ? (
        <Suspense fallback={<p className="ck-empty">Loading {seasonLabel(season)}…</p>}>
          <NbaHistory year={season} onSeason={setSeason} focus={focus?.year === season ? focus.series : undefined} />
        </Suspense>
      ) : (
        <Suspense fallback={<p className="ck-empty">Loading the standings…</p>}>
          <StandingsView data={data} set={stSet} onGame={p.openGame} team={team} gameLink={gameLink} timeZone={timeZone} today={today} date={date && date < today ? date : undefined} onDate={setDate} playoff={{ open: playoff, picks: playoffPicks, onOpen: (o) => (setPlayoff(o), o && setRace(false)), onPicks: setPlayoffPicks, scenarios: playoffScenarios, sim: { on: simOn, onOn: setSimOn, state: sim, onState: setSim } }} race={{ open: race, onOpen: (o) => (setRace(o), o && setPlayoff(false)) }} />
        </Suspense>
      )}
    </DestinationFrame>
  );
}
