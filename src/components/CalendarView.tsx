// CalendarView: the widget's shell. It holds the state every destination shares (CalendarState: what the host stores
// in the URL), the pinned header (CK-48: page history ← →, the app's name, the main sections, "Go anywhere", the Options / Key /
// Share buttons; under them the open section's parts and the page's own controls: What, How, dates), page history, team links,
// sizing and the overlays; Schedule, Cup and Standings each own their own state and fill the slots with their own parts
// (ScheduleDestination, CupDestination, StandingsDestination). The layout is backlogkit's NAV_PATTERN.md.
// Self-contained: inputs are the calendar data and a size. No routing, no global state, no page layout; the
// host gets user intents through callbacks (onOpenGame, onStateChange, onNavigate).

import { SITE_NAME } from '../pageTitle';
import { PRIVATE_SITE, PrivateMark, RightClick } from '../gate';
import type { RightClickHost } from '../slate/rightClickHost';
import { copyElement } from './copyAsImage';
import { onPartLoadError } from '../lazyPart';
import { createValueStore } from './valueStore';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type MouseEvent as ReactMouseEvent, type PointerEvent as ReactPointerEvent, type RefObject } from 'react';
import { hasNationalTv, nbaToday, type CalendarData } from '../data/model';
import { TEAMS, TEAM_BY_ID } from '../data/teams';
import type { SlateOdds } from '../slate/odds';
import { LiveScores } from '../slate/live';
import type { SlateCold } from '../slate/weather';
import { useSeriesPopup } from '../slate/series';
import { useGameLinksPopup } from '../slate/gameLinks';
import { useStreakPopup } from '../slate/streakPopup';
import { useTeamAroundPopup } from '../slate/teamAround';
import { stripGamesOf } from '../slate/stripGames';
import { TeamLinkContext, teamLinkTarget, type TeamLinks } from '../slate/teamLink';
import { CupLinkContext, cupLinkTarget, useCupPopup, type CupLinks } from '../slate/cupLink';
import { BigDayLinkContext, bigDayLinkTarget, type BigDayLinks } from '../slate/bigDay';
import { DayListContext, dayLinkTarget } from './dayLink';
import { MatchupLinkContext, matchupTarget } from '../slate/matchupLink';
import { MatchupDestination, type MatchupApi } from './MatchupDestination';
import { cupFocusOf, cupFocusParam, type CupFocus } from '../data/cupPopup';
import { useTooltip } from '../slate/tooltip';
import { tripMap } from '../map/tripMap';
import { NotePopHost } from '../slate/NoteMark';
import { setNoteMarks, useNoteMarks } from '../slate/noteMarks';
import type { ScheduleGame } from '../shared/nba-schedule/parse';
import { BAR_SHORT_BELOW, seasonDay, type CalendarHandle, type CalendarState, type CupState, type Destination, type PageHistory, type TeamLayout, type TeamTarget, type ViewSnapshot } from './calendarState';
import { ClockProvider, useClock } from './clock';
import { GameShare, GameShareLines, pictureLines, ShareMenu, StripSwitch, type ShareLine } from './ShareMenu';
import { copyLink, pictureOut, ShareContext, type ShareLinks } from './share';
import { GameShareContext, type GameShareRender } from './share';
import type { SpotFlag } from '../data/spots';
import { CupDestination, type CupApi } from './CupDestination';
import type { BarSlots, DestinationApi, DestinationProps } from './destination';
import type { GameLink } from './GameCard';
import { ScheduleDestination, scheduleShape, type ScheduleApi } from './ScheduleDestination';
import { WEEK_MIN_WIDTH } from './dayflow';
import { createSelectionStore, useMarqueeSelection } from './selection';
import type { ZoomSpan } from '../data/zoom';
import { SelectionStyle } from './SelectionBar';
import { SLATE_MIN_WIDTH } from './SlateView';
import { StandingsDestination, type StandingsApi } from './StandingsDestination';
import { GoAnywhere, OptionsIcon, Sections, StandingsIcon } from './Header';
import { PopoverButton } from './Popover';
import { NotesBackup } from './NotesBackup';
import { sectionsShown, setHideCupTab, useHideCupTab } from './cupTab';
import { entry, SECTIONS, teamEntries, type SearchEntry, type Section } from './nav';
import { cupTabs, CUP_SEASONS } from './CupDestination';
import { FIRST_SET, SET_OPTIONS, type StandingsSet } from './standingsSets';
import { HISTORY_YEARS, seasonLabel } from '../data/nbaHistory';
import { createKeyStore, KeyButton } from './PageKey';
import { PageArrows } from './TopBar';
import { tapShows } from './tap';
import { DistanceSwitch } from './DistanceSwitch';
import { TemperatureSwitch } from './TemperatureSwitch';
import { FITS_PHONE, fullName, HALF_WIDTH, isCompact, isTouch, SizeClassContext, sizeClasses, SLIM_WIDTH, type WidgetSize } from './widget';
import './calendar.css';

// The widgets live in their own files; re-exported here so hosts and tests keep one entry point.
export { monthCellInner, WEEK_MIN_WIDTH, weekScale } from './dayflow';
export { LeagueListView, type LeagueListViewProps } from './LeagueListView';
export { LeagueWeekView, type LeagueWeekViewProps } from './LeagueWeekView';
export { MonthNavigator, type MonthNavigatorProps } from './MonthNavigator';
export { TeamHeader } from './TeamHeader';
export { TeamListView, type TeamListHandle, type TeamListViewProps } from './TeamListView';
export { TEAM_CELL_MIN_HEIGHT, TEAM_SCALE_FILL, TEAM_SCALE_MAX, TEAM_SCALE_MIN, TeamMonthGrid, type TeamMonthGridProps } from './TeamMonthGrid';
export { AllTeamsButton, TeamPicker } from './TeamPicker';
export { COMPACT_WIDTH, fmtRange, LIST_MAX_WIDTH, TEAM_LIST_MAX_WIDTH, useNow, type WidgetSize } from './widget';
export { BAR_SHORT_BELOW, fmtMonthSpan, seasonDay, STALE_AFTER_MS, teamListTarget, type CalendarHandle, type CalendarLayout, type CalendarMode, type CalendarState, type CupState, type Destination, type PageHistory, type PageHistoryLabels, type TeamLayout, type TeamSpan, type TeamTarget, type ViewSnapshot } from './calendarState';

export interface CalendarViewProps {
  data: CalendarData;
  /** The Slate's moneyline odds and every view's live scores (the app shell passes liveOddsStore()); none: no odds, no live scores, no request. */
  odds?: SlateOdds;
  /** The Slate's cold-weather flags (the app shell passes liveColdStore()); none: no flags, no request. */
  cold?: SlateCold;
  size: WidgetSize;
  /**
   * Initial state; anything missing gets a default (League → List, default day). `teamDate` (a team link
   * opened in a new tab): the Team view opens on this date instead of the next game. `snap` (a reloaded tab): the page
   * as it was — its months, weeks, the Team List's row at the top and the scroll position (the state comes in the rest).
   */
  initial?: Partial<CalendarState> & { teamDate?: string; cup?: Partial<CupState>; st?: StandingsSet; sy?: number; /** Standings, a past season: the playoff series outlined */ ss?: string; /** Standings: the team highlighted */ hl?: number; /** The matchup page's game (a shared link) */ mu?: { game: string; from?: string }; /** The Team Calendar's zoomed stretch (CK-79, a shared link) */ zm?: ZoomSpan; /** Spots: the count filtering the list (a shared link) */ sf?: SpotFlag; /** A shared link's games, outlined as a selection (CK-103) */ games?: string[]; snap?: ViewSnapshot };
  /**
   * The URL of a team's Team view (team links: Ctrl / middle-click → new tab). Given → every team name, logo
   * and tricode is a link (a plain click switches to that Team view here); none → no team links.
   */
  teamHref?: (to: TeamTarget) => string;
  /** The URL of the Cup page on a group or the bracket (Cup labels: Ctrl / middle-click → new tab). None → the labels aren't links. */
  cupHref?: (focus: CupFocus) => string;
  /** A big-day label's URL (the league Slate of its date); none: the labels stay plain. */
  dayHref?: (date: string) => string;
  /** The URL of a team calendar's day number (the league List on that day, CK-166); none: the numbers stay plain. */
  dayListHref?: (date: string) => string;
  /** The URL of a past season's page in Standings, on one of its playoff series ("View series": Ctrl / middle-click → new tab). */
  seasonHref?: (year: number, series: string) => string;
  /**
   * CK-103: a page's link for someone else (the page's snapshot, the games to outline): Share's "Copy link" lines.
   * None: Share offers the pictures only.
   */
  shareHref?: (snap: ViewSnapshot, games?: readonly string[]) => string;
  /** Fixed clock (ms) for tests or replays; default: live clock. */
  now?: number;
  timeZone?: string;
  onOpenGame?: (gameId: string) => void;
  /** The game page URL for a game (or undefined): every matchup (lists, calendar cells, week lines) links to it, new tab. */
  gameLink?: GameLink;
  /** Told whenever the user changes mode, layout, team, day, span or the TV filter (e.g. to sync a URL). */
  onStateChange?: (state: CalendarState) => void;
  /** Shown first in the top bar (e.g. "NBA schedule 2026-27"). */
  title?: string;
  /** Small muted note in the pictures' heading (the time zone; on screen it is in the page's bottom line). */
  note?: string;
  /**
   * Told after every change of the view, as a whole snapshot: "push" for a new page (a destination,
   * a team, a view, an option, a picked date, Today), "replace" for a day step (‹ ›, ← →, the strip) or the first render.
   * `prev` (with push): the page being left, with its scroll position, for its history entry.
   */
  onNavigate?: (snap: ViewSnapshot, how: 'push' | 'replace', prev?: ViewSnapshot) => void;
  /** Set to a handle that puts a snapshot back on screen (the shell's back / forward). */
  handle?: RefObject<CalendarHandle | null>;
  /** The in-app ← → (page history), at the far left of the top bar; none: not shown. */
  pageHistory?: PageHistory;
}

const DEFAULT_TEAM = TEAMS[0]!.id;
/** CK-103: a Slate card's Share lines, at the bottom of its game button's pop-up (the card has no free corner for a button). */
const gameShareLines = (g: ScheduleGame) => <GameShareLines game={g} />;
/** CK-64: the least room between the row's centred date box and the zones beside it, and between the box and "Today" (row-zones.css) */
const ZONE_GAP = 16;
const DATE_GAP = 8;
/** The Team mode a team link opens (names, logos, tricodes anywhere: game cards, standings, the Cup, popups). */
export const TEAM_LINK_LAYOUT: TeamLayout = 'calendar';
/** The condensed standings popup, in the Standings destination's chunk, loaded on first use. */

export function CalendarView({ data, odds, cold, size: outerSize, initial, now: fixedNow, timeZone, onOpenGame, gameLink, onStateChange, title, note, teamHref, cupHref, dayHref, dayListHref, seasonHref, shareHref, onNavigate, handle, pageHistory }: CalendarViewProps) {
  // The clock (moves when "today" turns over, at 06:00 local, and on waking, no minute tick); today's date and the stale stamp read it.
  // `now` (the default day, the next game, games over) is the time the widget opened.
  const clock = useClock(fixedNow, timeZone, nbaToday);
  const [openedAt] = useState(() => clock.get());
  const now = fixedNow ?? openedAt;
  const size = outerSize;
  const compact = isCompact(size);
  const [state, setState] = useState<CalendarState>(() => ({
    mode: initial?.mode ?? 'league',
    layout: initial?.layout ?? 'list',
    teamId: initial?.teamId && TEAM_BY_ID.has(initial.teamId) ? initial.teamId : DEFAULT_TEAM,
    date: initial?.date && /^\d{4}-\d{2}-\d{2}$/.test(initial.date) ? initial.date : seasonDay(data, nbaToday(now, timeZone)),
    tvOnly: initial?.tvOnly ?? false,
    showRest: initial?.showRest ?? true,
    teamSpan: initial?.teamSpan === 1 || initial?.teamSpan === 2 ? initial.teamSpan : 'month',
  }));
  const stateRef = useRef(state);
  stateRef.current = state;
  // the day strips' squares: the matchup and its hoopsjunkie page
  const stripGames = useMemo(() => stripGamesOf(data, gameLink), [data, gameLink]);
  const tooltip = useTooltip(stripGames, useMemo(() => tripMap?.(data), [data]));
  // A square of the season-series popup is its game's hoopsjunkie page
  const streakPop = useStreakPopup(data, { gameLink });
  // A Slate card's team name or logo: the team's games around that one (CK-170)
  const aroundPop = useTeamAroundPopup(data, { gameLink, timeZone });
  const seasonHrefRef = useRef(seasonHref);
  seasonHrefRef.current = seasonHref;
  const viewSeriesRef = useRef<(year: number, key: string) => void>(undefined);
  const [viewSeries] = useState(() => ({ href: (year: number, key: string) => seasonHrefRef.current?.(year, key) ?? '', open: (year: number, key: string) => viewSeriesRef.current?.(year, key) }));
  const series = useSeriesPopup(data, { gameLink, viewSeries });
  // A Slate card's game button: the links to that game
  const gameLinksPop = useGameLinksPopup(data, { cold, extra: gameShareLines });
  // A Cup label's group table (or the two teams' way through the Cup)
  const cupPop = useCupPopup(data, { linked: !!cupHref });

  const update = useCallback(
    (patch: Partial<CalendarState>) => {
      const next = { ...stateRef.current, ...patch };
      stateRef.current = next;
      setState(next);
      onStateChange?.(next);
    },
    [onStateChange],
  );
  const { slate, notesPage, list, teamMap } = scheduleShape(state, size);
  // The Cup and Standings: desktop only, like the Slate; a narrower widget shows the League views meanwhile (the state
  // keeps "cup" or "standings").
  const slateFits = !compact && size.width >= SLATE_MIN_WIDTH;
  const cup = state.mode === 'cup' && slateFits;
  const standings = state.mode === 'standings' && slateFits;
  // the matchup page (CK-62): desktop only, like the Cup; narrower, the League views
  const matchup = state.mode === 'matchup' && slateFits;
  const destination: Destination = cup ? 'cup' : standings ? 'standings' : matchup ? 'matchup' : 'schedule';
  // CK-48: the header's main sections. The Slate is its own section (the League's Slate layout); Schedule comes back to
  // the team (or All teams) and the view it was last left on.
  const section: Section = destination === 'schedule' && slate ? 'slate' : destination === 'matchup' ? 'schedule' : destination;
  const lastScope = useRef<'league' | 'team'>(state.mode === 'team' ? 'team' : 'league');
  const scheduleLayout = state.layout === 'calendar' || state.layout === 'grid' ? state.layout : 'list';
  const lastLayout = useRef<'list' | 'calendar' | 'grid'>(scheduleLayout);
  if (destination === 'schedule' && section === 'schedule') {
    lastScope.current = state.mode === 'team' ? 'team' : 'league';
    lastLayout.current = scheduleLayout;
  }
  // CK-90: "Hide the Cup tab" takes the Cup out of the main tabs, except while a Cup page is open
  const hideCup = useHideCupTab();
  const sections: Section[] = slateFits ? sectionsShown<Section>(['slate', 'schedule', 'cup', 'standings'], hideCup, section) : ['schedule'];
  const tvOn = destination === 'schedule' && state.tvOnly;
  // today's date from the clock (nbaToday: still yesterday before 06:00): the view re-renders when it changes, not every minute
  const today = useSyncExternalStore(clock.subscribe, () => nbaToday(clock.get(), timeZone));
  // Below BAR_SHORT_BELOW px the one-row bar takes the short date ("Fri, Nov 6, 2026") and "TV only"
  const barShort = !compact && size.width < BAR_SHORT_BELOW;
  const headRow = !compact;
  // CK-201: half a small monitor has no room for the page's views in the row: they are in its "View" button
  const slim = headRow && size.width < SLIM_WIDTH;
  const root = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  // The bar's slots, filled by the active destination (through portals) once they are in the page. They stay the same
  // elements for the page's life.
  const [slots, setSlots] = useState<BarSlots>();
  useLayoutEffect(() => {
    const q = (sel: string) => root.current!.querySelector<HTMLElement>(sel)!;
    setSlots({ what: q('.ck-bar-what'), sub: q('.ck-bar-sub'), date: q('.ck-bar-date'), options: q('.ck-bar-options') });
  }, [headRow, slim]);
  // which key the Key button holds: the destination on show says it
  const [pageKey] = useState(createKeyStore);

  // What each destination tells the shell (its date on show, page label, copy, selection kind, page-history parts)
  const scheduleApi = useRef<ScheduleApi>(undefined);
  const cupApi = useRef<CupApi>(undefined);
  const standingsApi = useRef<StandingsApi>(undefined);
  const matchupApi = useRef<MatchupApi>(undefined);
  const destRef = useRef(destination);
  destRef.current = destination;
  const apiOf = (): DestinationApi => (destRef.current === 'cup' ? cupApi : destRef.current === 'standings' ? standingsApi : destRef.current === 'matchup' ? matchupApi : scheduleApi).current!;
  /** The date on show in the active destination. */
  const lookingAt = () => apiOf().lookingAt();

  // Marquee selection of games (desktop/tablet, mouse): only to copy several games as one image. The selected ids live
  // in a store, so selecting re-renders only the highlight <style> and the bar, never the views.
  const [selection] = useState(createSelectionStore);
  const marquee = useRef<HTMLDivElement>(null);
  const onMarquee = useMarqueeSelection(selection, marquee);
  // a new view, team, span or toggle clears it; the destinations clear it on their own periods and views
  const viewKey = [state.mode, state.layout, state.teamId, state.tvOnly, state.showRest, state.teamSpan, compact].join('|');
  useEffect(() => selection.clear(), [viewKey, selection]);
  // CK-103: a shared selection's games, outlined as the page opens (after the clear above), the first one scrolled to
  useEffect(() => {
    const ids = initial?.games;
    if (!ids?.length) return;
    selection.set(ids);
    const id = requestAnimationFrame(() => root.current?.querySelector(ids.map((g) => `[data-game-id="${CSS.escape(g)}"]`).join(', '))?.scrollIntoView({ block: 'nearest' }));
    return () => cancelAnimationFrame(id);
    // the page's first render only
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // CK-82: a box may start in the page's empty space around the content (the window's margins), below the header
  const onMarqueeRef = useRef(onMarquee);
  onMarqueeRef.current = onMarquee;
  const apiOfRef = useRef(apiOf);
  apiOfRef.current = apiOf;
  useEffect(() => {
    const onPage = (e: PointerEvent) => {
      const area = root.current;
      if (!area || !(e.target instanceof Element) || e.target === area || !e.target.contains(area)) return;
      const head = area.querySelector('.ck-header');
      if (head && e.clientY < head.getBoundingClientRect().bottom) return;
      const api = apiOfRef.current();
      if (api.selKind) onMarqueeRef.current(e, area, api.selShift);
    };
    document.addEventListener('pointerdown', onPage);
    return () => document.removeEventListener('pointerdown', onPage);
  }, []);

  // Team links open the team's Calendar (List is one click away in its bar). The date being looked at is read when a
  // link is pressed, never rendered into the links (no re-render of the cards when it changes).
  const teamHrefRef = useRef(teamHref);
  teamHrefRef.current = teamHref;
  const [teamLinks] = useState<TeamLinks>(() => ({
    href: (teamId, view) => teamHrefRef.current?.({ teamId, layout: view ?? TEAM_LINK_LAYOUT, date: lookingAt(), state: stateRef.current }) ?? '',
  }));
  /** A team link's plain click (or the scope picker's team, in its own mode): that team's Team view here, on the date being looked at. */
  const openTeam = (teamId: number, view?: TeamLayout, fromRecord = false) => {
    aroundPop.close();
    const date = lookingAt();
    const layout = view ?? TEAM_LINK_LAYOUT;
    const s = stateRef.current;
    // a record's link (the team's List): every game with the rest days between them
    const rest = fromRecord ? { showRest: true } : {};
    update({ mode: 'team', teamId, layout, ...rest });
    scheduleApi.current!.showTeam(teamId, layout, date, { ...s, ...rest });
  };
  /** A team's place in the standings (CK-145): this season's Standings, today's table, the team's row highlighted. */
  const openPlace = (teamId: number) => {
    update({ mode: 'standings' });
    standingsApi.current!.showTeam(teamId);
  };
  const openPlaceRef = useRef(openPlace);
  openPlaceRef.current = openPlace;
  const openTeamRef = useRef(openTeam);
  openTeamRef.current = openTeam;
  const openTeamStable = useCallback((teamId: number, view?: TeamLayout) => openTeamRef.current(teamId, view), []);
  /** A game's square in the Standings (CK-198): the team's month with the game ringed (the TV filter goes off when it would hide it). */
  const openTeamGame = (teamId: number, g: ScheduleGame) => {
    const s = stateRef.current;
    const tvOnly = s.tvOnly && hasNationalTv(g);
    update({ mode: 'team', teamId, layout: 'calendar', teamSpan: 'month', tvOnly });
    scheduleApi.current!.showTeam(teamId, 'calendar', g.dateEt, { ...s, tvOnly });
    scheduleApi.current!.ringDay(g.dateEt);
  };
  const openTeamGameRef = useRef(openTeamGame);
  openTeamGameRef.current = openTeamGame;
  const openTeamGameStable = useCallback((teamId: number, g: ScheduleGame) => openTeamGameRef.current(teamId, g), []);
  /** A main section's button (CK-48): the Slate on the day being looked at; Schedule as it was left; the Cup and Standings as they were. */
  const goSection = (to: Section) => {
    if (to === 'slate') {
      if (destRef.current === 'schedule') scheduleApi.current!.openSlate();
      else update({ mode: 'league', layout: 'slate', date: lookingAt() });
    } else if (to === 'schedule') update({ mode: lastScope.current, layout: lastLayout.current });
    else update({ mode: to });
  };
  const goSectionRef = useRef(goSection);
  goSectionRef.current = goSection;
  // Cup labels: the Cup page on the game's group (Groups) or on the bracket (Simulator)
  const cupHrefRef = useRef(cupHref);
  cupHrefRef.current = cupHref;
  const [cupLinks] = useState<CupLinks>(() => ({ href: (focus) => cupHrefRef.current?.(focus) ?? '' }));
  const openCup = (gameId: string) => {
    const g = data.games.find((x) => x.gameId === gameId);
    const focus = g && cupFocusOf(g);
    if (!focus) return;
    cupPop.close();
    update({ mode: 'cup' });
    cupApi.current!.go({ tab: focus.kind === 'bracket' ? 'simulator' : 'standings', focus: cupFocusParam(focus) });
  };
  // "View series" (the season-series popup's playoff line): Standings on that past season, the series outlined
  viewSeriesRef.current = (year, key) => {
    series.close();
    update({ mode: 'standings' });
    standingsApi.current!.showSeries(year, key);
  };
  /** A game's "@" (CK-62): both teams' schedules around its day, as a new page. */
  const openMatchup = (gameId: string) => {
    update({ mode: 'matchup', layout: lastMatchupView.current });
    matchupApi.current!.open(gameId);
  };
  // the matchup page's view (List first, CK-155), as last left: the next "@" opens it
  const lastMatchupView = useRef<'list' | 'calendar'>(state.mode === 'matchup' && state.layout === 'calendar' ? 'calendar' : 'list');
  if (state.mode === 'matchup') lastMatchupView.current = state.layout === 'calendar' ? 'calendar' : 'list';
  const openMatchupRef = useRef(openMatchup);
  openMatchupRef.current = openMatchup;
  const openCupRef = useRef(openCup);
  openCupRef.current = openCup;
  // Big-day labels (holidays, big NBA dates): the league Slate of that day, as a new page (back returns here)
  const dayHrefRef = useRef(dayHref);
  dayHrefRef.current = dayHref;
  const [dayLinks] = useState<BigDayLinks>(() => ({ href: (date) => dayHrefRef.current?.(date) ?? '' }));
  const openBigDayRef = useRef<(date: string) => void>(() => {});
  // A team calendar's day number (CK-166): every team's games of that day, as a new page
  const openDayListRef = useRef<(date: string) => void>(() => {});
  // CK-202: a tap shows first what a mouse shows on hover; the next tap on the same thing does what a click does
  const touched = useRef<(e: ReactMouseEvent) => boolean>(undefined);
  touched.current = FITS_PHONE ? (e) => tapShows(e, root.current, [series, streakPop, cupPop, tooltip]) : undefined;
  // One handler pair for every team link of the widget (popups included: they render inside it), capture phase so it
  // runs before the game link around a team (MatchLink) or a calendar cell's own click.
  const teamPress = useCallback(
    (e: ReactPointerEvent) => {
      const hit = teamLinkTarget(e.target);
      if (hit) hit.a.href = teamLinks.href(hit.teamId, hit.view); // fresh for the click, middle-click or context menu that follows
    },
    [teamLinks],
  );
  const teamClick = useCallback(
    (e: ReactMouseEvent) => {
      if (touched.current?.(e)) return;
      const dayHit = bigDayLinkTarget(e.target);
      if (dayHit) {
        // never the cell's or the day button's own click behind the label
        e.stopPropagation();
        if (dayHit.el instanceof HTMLAnchorElement && (e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey)) return; // the browser's new tab / window
        e.preventDefault();
        openBigDayRef.current(dayHit.date);
        return;
      }
      const listDay = dayLinkTarget(e.target);
      if (listDay) {
        // never the cell's own click behind the number
        e.stopPropagation();
        if (e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return; // the browser's new tab / window
        e.preventDefault();
        openDayListRef.current(listDay);
        return;
      }
      const matchupHit = matchupTarget(e.target);
      if (matchupHit) {
        // a ctrl / shift / middle click is the browser's (the game link around the "@" opens in a new tab, as before)
        if (e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
        // never the game link around the "@" or a cell's own click
        e.stopPropagation();
        e.preventDefault();
        openMatchupRef.current(matchupHit);
        return;
      }
      const cupHit = cupLinkTarget(e.target);
      if (cupHit) {
        e.stopPropagation();
        if (e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        openCupRef.current(cupHit.gameId);
        return;
      }
      const hit = teamLinkTarget(e.target);
      if (!hit) return;
      e.stopPropagation();
      hit.a.href = teamLinks.href(hit.teamId, hit.view);
      if (e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return; // the browser's new tab / window
      e.preventDefault();
      if (hit.view === 'standings') return openPlaceRef.current(hit.teamId);
      openTeamRef.current(hit.teamId, hit.view === 'list' ? 'list' : undefined, hit.view === 'list');
    },
    [teamLinks],
  );

  // ---- Page history. After every render (the shell's or a destination's) that changed the page, the host is told:
  // a new page (push) or the same page moved by a day step (replace). A restore (back / forward) is told nothing.
  const scrollAt = useRef<{ id: string; top: number }>(undefined);
  const jump = useRef(false); // a picked date or Today: a new page although only the date changed
  const markJump = useCallback(() => void (jump.current = true), []);
  openBigDayRef.current = (date) => {
    jump.current = true;
    update({ mode: 'league', layout: 'slate', date });
  };
  openDayListRef.current = (date) => {
    jump.current = true;
    update({ mode: 'league', layout: 'list', date });
  };
  /** CK-107: every note, the Slate section's Notes page (the note pop-up's "All my notes", Go anywhere). */
  const openAllNotesRef = useRef<() => void>(() => {});
  openAllNotesRef.current = () => update({ mode: 'league', layout: 'notes' });
  const [openAllNotes] = useState(() => () => openAllNotesRef.current());
  /** The name in the header: the page a fresh visit opens on (the league List, today), as a new page. */
  const goHomeRef = useRef<() => void>(() => {});
  goHomeRef.current = () => {
    jump.current = true;
    update({ mode: 'league', layout: 'list', date: today });
  };
  const restoring = useRef(false);
  // a reloaded page's scroll position comes back like a restored one's (the Team List uses its row at the top instead)
  const pendingScroll = useRef<{ id: string; top: number } | undefined>(initial?.snap?.scroll && initial.snap.scroll.id !== 'team-list' ? initial.snap.scroll : undefined);
  const last = useRef<{ page: string; date: string; snap?: ViewSnapshot }>({ page: '', date: '' });
  const onNavigateRef = useRef(onNavigate);
  onNavigateRef.current = onNavigate;
  // the shared state and size as last rendered (the destinations' parts come from their own last render)
  const shown = useRef({ state, slateFits });
  shown.current = { state, slateFits };
  // CK-167: counts the page changes (the right-click menu closes on one)
  const [pageMoves] = useState(() => createValueStore(0));
  const history = {
    /** What makes a new page vs. a day step (the date-only fields); a view's parts that aren't on show don't count. */
    keys: () => {
      const { state: s, slateFits: fits } = shown.current;
      const c = cupApi.current!;
      const inCup = s.mode === 'cup' && fits;
      const inMatchup = s.mode === 'matchup' && fits;
      const other = inCup || inMatchup || (s.mode === 'standings' && fits);
      return {
        page: JSON.stringify([s.mode, other && !inMatchup ? '' : s.layout, s.mode === 'team' || (inCup && c.teamScoped) ? s.teamId : 0, s.tvOnly, s.teamSpan, s.showRest, s.mode === 'team' ? scheduleApi.current!.pageKey() : 0, inCup ? c.pageKey() : '', other && !inCup && !inMatchup ? [standingsApi.current!.set, standingsApi.current!.season ?? 0, standingsApi.current!.team ?? 0] : '', inMatchup ? matchupApi.current!.keys()[0] : '']),
        // today too: the address and the title of a page change as it becomes, or stops being, today's (CK-186)
        date: JSON.stringify([today, s.date, ...scheduleApi.current!.dateKey(), inCup ? c.night : '', inMatchup ? matchupApi.current!.keys()[1] : '']),
      };
    },
    snap: (): ViewSnapshot => {
      const sch = scheduleApi.current!.snap();
      return { state: stateRef.current, leagueMonth: sch.leagueMonth, teamMonth: sch.teamMonth, teamWeek: sch.teamWeek, teamListMonth: sch.teamListMonth, teamListTo: sch.teamListTo, zm: sch.zm, sf: sch.sf, cup: cupApi.current!.state, st: standingsApi.current!.set, sy: standingsApi.current!.season, hl: stateRef.current.mode === 'standings' ? standingsApi.current!.team : undefined, mu: matchupApi.current!.page, top: sch.top, week: sch.week, at: lookingAt(), now: { today, home: seasonDay(data, today) }, label: apiOf().label() };
    },
    check: () => {
      const k = history.keys();
      const was = last.current;
      if (was.page === k.page && was.date === k.date) return;
      pageMoves.set(pageMoves.get() + 1);
      const snap = history.snap();
      const how = !was.snap ? 'replace' : was.page !== k.page || jump.current ? 'push' : 'replace';
      const prev = was.snap && { ...was.snap, scroll: scrollAt.current };
      last.current = { page: k.page, date: k.date, snap };
      jump.current = false;
      if (restoring.current) return void (restoring.current = false);
      if (how === 'push') scrollAt.current = undefined;
      onNavigateRef.current?.(snap, how, how === 'push' ? prev : undefined);
    },
  };
  const historyRef = useRef(history);
  historyRef.current = history;
  const rendered = useCallback(() => historyRef.current.check(), []);
  // CK-103: Share's links, read when a line is pressed (never rendered into the menus)
  const shareHrefRef = useRef(shareHref);
  shareHrefRef.current = shareHref;
  const [shareLinks] = useState<ShareLinks>(() => ({
    page: (games) => shareHrefRef.current?.(historyRef.current.snap(), games),
    // a game's night: the league's Slate on its day, every game (no TV filter), the game outlined
    night: (gameId, date) => {
      const snap = historyRef.current.snap();
      return shareHrefRef.current?.({ ...snap, state: { ...snap.state, mode: 'league', layout: 'slate', date, tvOnly: false, teamSpan: 'month' }, zm: undefined, sf: undefined }, [gameId]);
    },
  }));
  const [gameShare] = useState<GameShareRender>(() => (g: ScheduleGame) => <GameShare game={g} />);
  useEffect(() => rendered());
  // the Team List's row at the top follows the scrolling into the page's snapshot — only while the page on screen is the
  // one last told (a new list writes its store in its own effects, before the change is told)
  const onTop = useCallback((top: string) => {
    const l = last.current;
    const k = historyRef.current.keys();
    if (l.snap?.top !== undefined && k.page === l.page && k.date === l.date) l.snap = { ...l.snap, top: top || l.snap.top };
  }, []);
  // a restored page's scroll position, once its rows are on screen
  useEffect(() => {
    const want = pendingScroll.current;
    if (!want) return;
    pendingScroll.current = undefined;
    if (want.id === PAGE_SCROLL) return void restorePageScroll(want.top);
    const id = requestAnimationFrame(() => {
      const el = root.current?.querySelector<HTMLElement>(`[data-testid="${want.id}"]`);
      if (el) el.scrollTop = want.top;
    });
    return () => cancelAnimationFrame(id);
  });
  // the Standings have no scroller of their own: in a low window the page itself scrolls, and a shorter page (a team's
  // month) would cut the browser's own memory of it (CK-198)
  useEffect(() => {
    const onScroll = () => {
      if (destRef.current === 'standings') scrollAt.current = { id: PAGE_SCROLL, top: window.scrollY };
    };
    document.addEventListener('scroll', onScroll, { passive: true });
    return () => document.removeEventListener('scroll', onScroll);
  }, []);
  const restore = (snap: ViewSnapshot) => {
    restoring.current = true;
    const s = snap.state;
    stateRef.current = s;
    setState(s);
    onStateChange?.(s);
    scheduleApi.current!.restore(snap);
    cupApi.current!.restore(snap.cup);
    standingsApi.current!.setSet(snap.st ?? FIRST_SET);
    standingsApi.current!.setSeason(snap.sy);
    standingsApi.current!.setTeam(snap.hl);
    matchupApi.current!.restore(snap.mu);
    pendingScroll.current = snap.scroll && snap.scroll.id !== 'team-list' ? snap.scroll : undefined;
    scrollAt.current = undefined;
  };
  const restoreRef = useRef(restore);
  restoreRef.current = restore;
  useEffect(() => {
    if (!handle) return;
    handle.current = { restore: (snap) => restoreRef.current(snap), snap: () => ({ ...historyRef.current.snap(), scroll: scrollAt.current }) };
    return () => void (handle.current = null);
  }, [handle]);

  // "Go anywhere": every place, view, team (Calendar and List), Cup view and season and standings column set
  const searchEntries = useCallback((): SearchEntry[] => {
    const go = (fn: () => void) => () => {
      fn();
    };
    const out: SearchEntry[] = SECTIONS.filter(([d]) => shown.current.slateFits || d === 'schedule').map(([d, label, tip]) => entry(label, 'Section', tip + (d === 'slate' ? (PRIVATE_SITE /* @site slate-odds */ ? ' cards notes odds' : ' cards notes') : ''), go(() => goSectionRef.current(d)), 0));
    for (const [layout, label] of [['list', 'List'], ['calendar', 'Calendar'], ...(shown.current.slateFits ? [['grid', 'Grid'] as const] : [])] as const) out.push(entry(`All teams · ${label}`, 'Schedule', 'league every team', go(() => update({ mode: 'league', layout })), 1));
    for (const t of TEAMS) {
      out.push(...teamEntries(fullName(t), `${t.tricode} ${t.conference} ${t.division}`, (view) => openTeamRef.current(t.id, view)));
    }
    if (shown.current.slateFits) {
      out.push(entry('Notes', 'Slate', 'all my notes pre live post written', go(() => openAllNotesRef.current()), 1));
      for (const [tab, label] of cupTabs) out.push(entry(`NBA Cup · ${label}`, 'Cup', 'in-season tournament', go(() => (update({ mode: 'cup' }), cupApi.current!.go({ tab }))), 1));
      for (const y of CUP_SEASONS) out.push(entry(`NBA Cup ${y}`, 'Cup history', 'past cups champion', go(() => (update({ mode: 'cup' }), cupApi.current!.go({ tab: 'history', hs: y }))), 2));
      for (const [set, label] of SET_OPTIONS) out.push(entry(`Standings · ${label}`, 'Standings', 'table columns', go(() => (update({ mode: 'standings' }), standingsApi.current!.setSeason(undefined), standingsApi.current!.setSet(set))), 2));
      if (PRIVATE_SITE /* @site standings-seasons */) for (const y of HISTORY_YEARS) out.push(entry(`NBA ${seasonLabel(y)}`, 'Past season', `${y} standings playoffs bracket champions history`, go(() => (update({ mode: 'standings' }), standingsApi.current!.setSeason(y))), 2));
    }
    return out;
  }, [update]);

  // Standings grows with its content (a past season's page is long, and the pinned header sticks only inside the page's
  // own box); the other pages as before
  // (the Notes page is one long column: the page scrolls, CK-107)
  // (nor the two schedules stacked in half a screen, CK-201)
  const fill = destination !== 'standings' && (list || slate) && !notesPage && !(isTouch(size.width) && !(list && state.mode === 'team')) && !(matchup && size.width < HALF_WIDTH);
  // A narrow window's page rows scroll away under the pinned header. A Schedule calendar fills the window under the
  // header once they have: its height grows by what scrolls away (the page's top padding and the rows). With the
  // controls in the header nothing scrolls away: the calendars fit the window as it is.
  const [scrollAway, setScrollAway] = useState(0);
  const measureAway = useRef<() => void>(undefined);
  measureAway.current = () => {
    const rows = bar.current;
    const r = root.current;
    const header = r?.querySelector<HTMLElement>('.ck-header');
    if (headRow) return setScrollAway(0);
    if (!rows || !r || !header) return;
    const px = (el: Element) => parseFloat(getComputedStyle(el).marginBottom) || 0;
    const contentTop = r.getBoundingClientRect().top + window.scrollY + rows.offsetTop + rows.offsetHeight + px(rows);
    const v = Math.max(0, Math.round(contentTop - header.offsetHeight - px(header)));
    setScrollAway((was) => (was === v ? was : v));
  };
  // before every paint (the rows change with the view, the page's top with the shell's size), and on a resize of the rows
  // between renders (fonts)
  useLayoutEffect(() => measureAway.current!());
  useEffect(() => {
    if (typeof ResizeObserver === 'undefined' || !bar.current) return;
    const ro = new ResizeObserver(() => measureAway.current!());
    ro.observe(bar.current);
    return () => ro.disconnect();
  }, [headRow]);
  // CK-64: the Schedule's and the Slate's second row in three zones (team left, date centre, views right); the date box's
  // middle sits under the main sections' middle, measured, while it clears the zones beside it
  const zones = headRow && destination === 'schedule';
  const placeDate = useRef<() => void>(undefined);
  placeDate.current = () => {
    const row = bar.current;
    const tabs = root.current?.querySelector('.ck-sections');
    if (!row || !tabs || !zones) return;
    const b = row.getBoundingClientRect();
    const t = tabs.getBoundingClientRect();
    const mid = Math.round(t.left + t.width / 2 - b.left);
    row.style.setProperty('--ck-tabs-mid', `${mid}px`);
    const box = row.querySelector('.ck-date-block .ck-date-box')?.getBoundingClientRect();
    const today = row.querySelector('.ck-date-block .ck-today')?.getBoundingClientRect();
    const link = row.querySelector('.ck-date-block .ck-date-link')?.getBoundingClientRect(); // after Today (CK-177)
    const what = row.querySelector('.ck-bar-what')?.getBoundingClientRect();
    const end = row.querySelector('.ck-bar-view, .ck-bar-sub')?.getBoundingClientRect();
    const half = (box?.width ?? 0) / 2;
    const note = row.querySelector('.ck-next-bigday')?.getBoundingClientRect(); // the next big day, right after the team's zone
    const left = Math.max(what?.right ?? b.left, note?.right ?? b.left) - b.left;
    const right = end && end.width ? end.left - b.left : b.width;
    const fits = left + ZONE_GAP <= mid - half && mid + half + (today ? DATE_GAP + today.width : 0) + (link ? DATE_GAP + link.width : 0) + ZONE_GAP <= right;
    row.dataset.centre = fits ? 'on' : 'off';
  };
  useLayoutEffect(() => placeDate.current!());
  useEffect(() => {
    if (typeof ResizeObserver === 'undefined' || !zones) return;
    const ro = new ResizeObserver(() => placeDate.current!());
    const tabs = root.current?.querySelector('.ck-sections');
    if (tabs) ro.observe(tabs);
    if (bar.current) ro.observe(bar.current);
    return () => ro.disconnect();
  }, [zones]);
  const stretch = destination === 'schedule' && !fill && !compact && !headRow ? scrollAway : 0;
  const scheduleSize = useMemo(() => (stretch ? { width: size.width, height: size.height + stretch } : size), [size, stretch]);
  const onScrollCapture = (e: { target: EventTarget }) => {
    const el = e.target as HTMLElement;
    const id = el.dataset?.testid;
    if (id && el.hasAttribute('data-select-scroller')) scrollAt.current = { id, top: el.scrollTop };
  };

  // the header's Share (CK-103): the page as a link, its picture (the old "Copy as image") copied, saved or shared
  const shareLines = (): ShareLine[] => [
    ...(shareHref ? [{ id: 'link', text: 'Copy link', run: () => copyLink(shareLinks.page()!), testId: 'share-link' }] : []),
    // the Notes page: no picture (the notes never leave the browser, CK-107)
    ...(destination === 'schedule' && notesPage ? [] : pictureLines((el, out) => apiOf().copy(el, out), () => apiOf().label(), () => shareLinks.page(), { copy: 'copy-view', save: 'save-view', share: 'share-system' })),
  ];
  // CK-167: what a right-click's menu needs, read when it opens: the actions the left clicks have
  const rightClick = useRef<() => RightClickHost>(undefined);
  rightClick.current = () => ({
    data,
    now: clock.get(),
    timeZone,
    gameLink,
    mode: destination === 'schedule' && state.mode !== 'team' ? 'league' : state.mode,
    layout: state.layout,
    teamId: state.mode === 'team' ? state.teamId : standings ? standingsApi.current!.team : undefined,
    matchup: matchupApi.current?.page?.game,
    stretch: scheduleApi.current?.stretch,
    date: lookingAt(),
    wide: slateFits,
    teamHref: teamHref && ((teamId) => teamLinks.href(teamId)),
    openTeam: (teamId, view) => openTeamRef.current(teamId, view === 'list' ? 'list' : undefined, view === 'list'),
    openPlace,
    openMatchup,
    openList: (date) => openDayListRef.current(date),
    openSlate: (date) => openBigDayRef.current(date),
    openStretch: (teamId, span, map) => {
      if (state.mode !== 'team' || state.teamId !== teamId) openTeamRef.current(teamId);
      scheduleApi.current!.openStretch(span);
      if (map) showRouteMap(root);
    },
    goHome: () => goHomeRef.current(),
    history: pageHistory,
    copyView: destination === 'schedule' && notesPage ? undefined : (button) => apiOf().copy(button, pictureOut(true)),
    copyNode: (node) => copyElement(node, undefined, undefined, pictureOut(true)),
  });
  const [rightClickHost] = useState(() => () => rightClick.current!());
  // CK-181: on the Grid a plain drag moves the days, so its selection box needs Shift; the Share menu says so
  const gridOn = destination === 'schedule' && state.mode === 'league' && state.layout === 'grid' && scheduleSize.width >= WEEK_MIN_WIDTH;
  const shared: DestinationProps = { active: false, data, size, now, today, timeZone, compact, barShort, headRow, slateFits, state, update, root, onOpenGame, gameLink, title, note, slots, pageKey, selection, jump: markJump, rendered };

  // The page's own controls (What, How, dates), filled by the active destination: in the header's second row, or (a
  // narrow window) in page rows under it
  const controls = (
    <div className={`ck-toolbar ck-bar1 ${headRow ? 'ck-hrow' : 'ck-prows'}${zones ? ' ck-zones' : ''}`} data-testid={headRow ? 'head-controls' : 'page-rows'} ref={bar}>
      <div className="ck-bar-what" data-testid="what-row" />
      <div className="ck-bar-local" data-testid="bar-local" data-destination={destination}>
        {slim ? (
          <PopoverButton label="View" text testId="view-button" className=" ck-bar-view" title="This page's views" icon={<StandingsIcon />}>
            <div className="ck-bar-sub" />
          </PopoverButton>
        ) : (
          <div className="ck-bar-sub" />
        )}
        <div className="ck-bar-date" />
      </div>
    </div>
  );

  return (
    <ShareContext.Provider value={shareHref ? shareLinks : undefined}>
    <GameShareContext.Provider value={gameShare}>
    <TeamLinkContext.Provider value={teamHref ? teamLinks : undefined}>
    {/* the Cup is a desktop page: narrower, its labels stay plain */}
    <CupLinkContext.Provider value={cupHref && slateFits ? cupLinks : undefined}>
    {/* the Slate needs a desktop window: narrower, the big-day labels stay plain */}
    <BigDayLinkContext.Provider value={dayHref && slateFits ? dayLinks : undefined}>
    <DayListContext.Provider value={dayListHref}>
    <SizeClassContext.Provider value={sizeClasses(size.width)}>
    {/* the matchup page is a desktop page: narrower, the "@" stays plain */}
    <MatchupLinkContext.Provider value={slateFits}>
    {/* live scores (CK-21) from the odds store: every view reads them through useLive */}
    <LiveScores.Provider value={odds}>
    <ClockProvider clock={clock}>
      <div
        ref={root}
        onPointerDownCapture={teamHref ? teamPress : undefined}
        onClickCapture={teamClick}
        className={`ck-root ck-select-area${compact ? ' ck-compact' : ''}${barShort ? ' ck-bar-short' : ''}${compact || (!headRow && size.width < 1200) ? ' ck-bar-wrap' : ''}${sizeClasses(size.width)}${teamMap ? ' ck-team-side' : ''}${fill ? ' ck-root-fill' : ' ck-root-grow'}`}
        onPointerDown={(e) => {
          const api = apiOf();
          if (api.selKind) onMarquee(e, undefined, api.selShift);
        }}
        style={{ maxWidth: outerSize.width, height: fill ? size.height : undefined, minHeight: fill || compact ? undefined : size.height + stretch }}
        onMouseOver={(e) => (tooltip.handlers.onMouseOver(e), series.handlers.onMouseOver(e), streakPop.handlers.onMouseOver(e), aroundPop.handlers.onMouseOver(e), gameLinksPop.handlers.onMouseOver(e), cupPop.handlers.onMouseOver(e))}
        onFocus={(e) => (tooltip.handlers.onFocus(e), series.handlers.onFocus(e), streakPop.handlers.onFocus(e), aroundPop.handlers.onFocus(e), gameLinksPop.handlers.onFocus(e), cupPop.handlers.onFocus(e))}
        onMouseLeave={() => (tooltip.handlers.onMouseLeave(), series.handlers.onMouseLeave(), streakPop.handlers.onMouseLeave(), aroundPop.handlers.onMouseLeave(), gameLinksPop.handlers.onMouseLeave(), cupPop.handlers.onMouseLeave())}
        onBlur={tooltip.handlers.onBlur}
        // CK-88: a click pins the clicked thing's pop-up (each hook acts only on its own elements)
        onClick={(e) => (tooltip.handlers.onClick(e), series.handlers.onClick(e), streakPop.handlers.onClick(e), aroundPop.handlers.onClick(e), gameLinksPop.handlers.onClick(e), cupPop.handlers.onClick(e))}
        onScrollCapture={onScrollCapture}
      >
        {/* The pinned header (CK-48; the same on every page, never changing height): ← →, the app's name, the main
            sections, Go anywhere, Options, Key and Share — and under
            them the open section's parts, then the page's own controls: nothing with controls sits under its line. */}
        <header className="ck-header" data-testid="top-bar" data-destination={destination}>
          {title && <h1 className="ck-title ck-sr">{title}</h1>}
          <PrivateMark />
          <div className="ck-head-row">
            {pageHistory && <PageArrows h={pageHistory} />}
            {/* the start page: the league List on today, as a new page (← returns); a ctrl / middle click is the browser's */}
            <a
              className="ck-app-name"
              data-testid="app-name"
              href={window.location.pathname}
              title="Start page: every team's schedule, today"
              onClick={(e) => {
                if (e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
                e.preventDefault();
                goHomeRef.current();
              }}
            >
              {SITE_NAME}
            </a>
            <Sections value={section} sections={sections} onChange={goSection} />
            <span className="ck-head-end">
              <GoAnywhere entries={searchEntries} />
              {/* Options on every page: the Schedule's switches (portalled into the slot), then the shell's own */}
              <PopoverButton label="Options" text testId="options-button" buttonClass={tvOn ? ' ck-opt-on' : ''} title={tvOn ? 'Options — TV games only is on' : 'Options'} icon={<OptionsIcon />}>
                <span className="ck-pop-head">Options</span>
                <div className="ck-bar-options" />
                <DistanceSwitch />
                <TemperatureSwitch />
                <NoteMarksSwitch />
                {slateFits && (
                  <label className="ck-check" title="Take the Cup out of the main tabs (it still opens from Go anywhere and Cup links)">
                    <input type="checkbox" aria-label="Hide the Cup tab" checked={hideCup} onChange={(e) => setHideCupTab(e.target.checked)} /> Hide the Cup tab
                  </label>
                )}
                {slateFits && <NotesBackup />}
              </PopoverButton>
              <KeyButton store={pageKey} data={data} today={today} />
              <ShareMenu label="Share" text="Share" testId="share-button" buttonClass="ck-button ck-share-button" menuLabel="Share this page" lines={shareLines()} footer={(gridOn || PRIVATE_SITE /* @site copy-name */) && <>{gridOn && <p className="ck-share-hint" data-testid="share-hint">To share some games: Shift + drag over them</p>}{PRIVATE_SITE /* @site copy-name */ && <StripSwitch />}</>} />
            </span>
          </div>
          <div className="ck-head-row2">{headRow && controls}</div>
        </header>
        {!headRow && controls}
        {/* every destination stays mounted, so its state lasts as long as the page; only the active one renders */}
        <ScheduleDestination {...shared} openStandings={openPlace} size={scheduleSize} active={destination === 'schedule'} odds={odds} cold={cold} teamDate={initial?.teamDate} initialSnap={initial?.snap} initialZoom={initial?.zm} initialSpots={initial?.sf} openTeam={openTeamStable} onTop={onTop} api={scheduleApi} />
        <CupDestination {...shared} active={cup} initial={initial?.cup} api={cupApi} />
        <MatchupDestination {...shared} active={matchup} initial={initial?.snap?.mu ?? initial?.mu} api={matchupApi} />
        <StandingsDestination {...shared} openGame={openTeamGameStable} active={standings} initial={initial?.st ?? initial?.snap?.st} initialSeason={initial?.sy ?? initial?.snap?.sy} initialSeries={initial?.ss} initialTeam={initial?.hl ?? initial?.snap?.hl} api={standingsApi} />
        {tooltip.node}
        {series.node}
        {streakPop.node}
        {aroundPop.node}
        {gameLinksPop.node}
        {cupPop.node}
        {/* CK-106: the page's one note pop-up (the note marks' hover, pinned to edit) */}
        <NotePopHost allNotes={slateFits ? openAllNotes : undefined} />
        <RightClick host={rightClickHost} moves={pageMoves} onLoadError={onPartLoadError} />
        <div ref={marquee} className="ck-marquee" aria-hidden="true" data-testid="marquee" />
        <SelectionStyle store={selection} scope=".ck-select-area" />
      </div>
    </ClockProvider>
    </LiveScores.Provider>
    </MatchupLinkContext.Provider>
    </SizeClassContext.Provider>
    </DayListContext.Provider>
    </BigDayLinkContext.Provider>
    </CupLinkContext.Provider>
    </TeamLinkContext.Provider>
    </GameShareContext.Provider>
    </ShareContext.Provider>
  );
}

/** The id a page's own scroll position is kept under, beside the scrollers' test ids. */
const PAGE_SCROLL = 'page';

/** Scrolls the page back to `top` once it is tall enough again, and after the browser's own try; at most a second. */
function restorePageScroll(top: number, frames = 60, held = 0) {
  requestAnimationFrame(() => {
    const there = Math.abs(window.scrollY - top) < 1;
    if (!there) window.scrollTo({ top, behavior: 'instant' });
    if (frames > 0 && held < 3) restorePageScroll(top, frames - 1, there ? held + 1 : 0);
  });
}

/** "Show it on the map" (CK-167): the stretch's route map, brought into view and outlined for a moment, once it is drawn. */
function showRouteMap(root: RefObject<HTMLElement | null>, until = Date.now() + 4000) {
  setTimeout(() => {
    const map = root.current?.querySelector<HTMLElement>('[data-testid="stretch-map"]');
    if (!map) return void (Date.now() < until && showRouteMap(root, until));
    map.scrollIntoView({ block: 'nearest' });
    map.dataset.shown = '';
    setTimeout(() => delete map.dataset.shown, 1500);
  }, 50);
}

/** "Note marks" (CK-106): the N on every game with a note, outside the Slate. On by default; "off" is remembered. */
function NoteMarksSwitch() {
  const on = useNoteMarks();
  return (
    <label className="ck-check" title="A small N on every game you wrote a note on (hover reads it, a click edits it)">
      <input type="checkbox" aria-label="Note marks" data-testid="note-marks-switch" checked={on} onChange={(e) => setNoteMarks(e.target.checked)} /> Note marks
    </label>
  );
}
