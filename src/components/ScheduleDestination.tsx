// The Schedule destination: League (List · Calendar · Grid · Slate) or Team (List · Calendar) by the "All teams" button and
// the team box.

import { Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from 'react';
import { LeagueMap, TeamMap } from '../map/parts';
import { addDays, addMonths, hasNationalTv, isOver, monthOf, nbaToday, oppLabel, seasonMonths, teamGames, weekOf, type CalendarData } from '../data/model';
import { TEAM_BY_ID } from '../data/teams';
import type { ScheduleGame } from '../shared/nba-schedule/parse';
import { slateCardWidth, slateCopyCardWidth, slateCopyColumns, slateCopyZoom, slateImageSize, slatePixelRatio, slateWideCardWidth, SLATE_CARD_HEIGHT, SLATE_NOTE_HEIGHT } from '../slate/layout';
import { localNotesStore } from '../slate/notes';
import type { SlateOdds } from '../slate/odds';
import type { SlateCold } from '../slate/weather';
import { slateCopyCup } from '../slate/SlateCard';
import { countdown, nextBigDay } from '../data/holidays';
import { fmtShortMonth, fmtMonthSpan, seasonDay, teamDefaultDate, teamListTarget, isSlateLayout, type CalendarLayout, type CalendarState, type TeamLayout, type TeamSpan, type ViewSnapshot } from './calendarState';
import { CaptureStage, CAPTURE_PAD } from './CaptureStage';
import { capturePixelRatio, copyAsImage, copyElement, COPY_PIXEL_RATIO, type CopyOut } from './copyAsImage';
import { DatePicker } from './DatePicker';
import { WEEK_MIN_WIDTH } from './dayflow';
import { DestinationFrame, leagueListWidth, SelectionCopyStage, useSelectionCopy, type DestinationApi, type DestinationProps } from './destination';
import { usePageKey, type KeyId, type KeyStore } from './PageKey';
import { FATIGUE_SLOTS_MIN_WIDTH, dayTitle, leagueListStyle, LeagueListView, ListDaySection, listDays, listTitle, nearestDay } from './LeagueListView';
import { GRID_KEY_MIN_WIDTH, GridKey, LeagueGridView, type GridSort } from './LeagueGridView';
import { LeagueWeekView } from './LeagueWeekView';
import { hoverHandlers, useClearHover, useHoverRow, usePinRow } from './MapHover';
import { MonthNavigator } from './MonthNavigator';
import { NextFrame } from './NextFrame';
import { monthNav, PeriodNav, type PeriodNavProps } from './PeriodNav';
import { Segmented } from './Segmented';
import { pickDay } from './pickDays';
import { SelectionBar } from './SelectionBar';
import type { SelectionKind } from './SelectionCapture';
import { NightlyLink, PRIVATE_SITE } from '../gate';
import { SlateCopy, slateGames, SlateView, SLATE_MIN_WIDTH } from './SlateView';
import { SpotsView } from './SpotsView';
import { NotesView } from './NotesView';
import type { NotesFilter } from './notesList';
import type { SpotFlag } from '../data/spots';
import { TeamHeader } from './TeamHeader';
import { TeamListView, type TeamListHandle, type TeamListOpen } from './TeamListView';
import { TeamMonthGrid } from './TeamMonthGrid';
import { AllTeamsButton, InjuriesLink, TeamPicker, type TeamPickerHandle } from './TeamPicker';
import { TeamMonthHead } from './TeamMonthHead';
import { TeamStretchView, weekSpan } from './TeamStretchView';
import { addDaysToSpan, parseZoom, spanLength, zoomRange, zoomShort, ZOOM_MAX_DAYS, type ZoomSpan } from '../data/zoom';
import { setFatigueInfo, useFatigueInfo } from './fatigueInfo';
import { PageRow } from './Header';
import { createValueStore, useValue, type ValueStore } from './valueStore';
import { WeekPicker } from './WeekPicker';
import { conferencePositions } from '../data/standings';
import { PLACE_LINK_TIP, TeamLink } from '../slate/teamLink';
import { FITS_PHONE, fmtMonth, fmtRange, fmtSpan, fmtWeek, HALF_WIDTH, HEAD_ROOM, isCompact, LEAGUE_MAP_GAP, leagueSideBySide, LIST_MAX_WIDTH, TEAM_LIST_MAX_WIDTH, teamMapFits, type WidgetSize } from './widget';

/** How long a game's box stays ringed (CK-198): it is looked for in a whole month, so longer than a list's row (FLASH_MS). */
export const RING_MS = 3000;

/** In a low window the public site's map keeps this much height (px) and its side of the page scrolls (CK-202). */
const MAP_LOW = FITS_PHONE ? 620 : 0;
const NO_GAMES: readonly ScheduleGame[] = [];
/** The Slate section's pages (CK-100). */
const SLATE_PAGES: ['slate' | 'spots' | 'notes', string][] = [
  ['slate', 'Slate'],
  ['spots', 'Spots'],
  ['notes', 'Notes'],
];

/**
 * Which Schedule view the state shows at this size. The shell reads it too: the root's sizing and the top bar's
 * auto-hide follow the view. `list` also holds outside the Schedule (the Cup and Standings keep the state's layout).
 */
export function scheduleShape(state: CalendarState, size: WidgetSize) {
  const compact = isCompact(size);
  const team = state.mode === 'team';
  // League → Slate, the Cup and Standings: desktop only. A narrower widget shows the League views meanwhile (the state
  // keeps "slate" or "cup", so they come back).
  const slateFits = !compact && size.width >= SLATE_MIN_WIDTH;
  const other = (state.mode === 'cup' || state.mode === 'standings' || state.mode === 'matchup') && slateFits;
  // the Slate section: the cards, Spots (CK-100) on the same day, or every note (CK-107)
  const slate = !team && !other && isSlateLayout(state.layout) && slateFits;
  const spots = slate && state.layout === 'spots';
  const notesPage = slate && state.layout === 'notes';
  const list = state.layout === 'list' || (isSlateLayout(state.layout) && !slate);
  const teamMap = team && list && !compact && teamMapFits(size.width);
  return { team, slate, spots, notesPage, list, teamMap };
}

export interface ScheduleApi extends DestinationApi {
  /** The date-only parts of the page (a change is a day step). */
  dateKey(): unknown[];
  snap(): Pick<ViewSnapshot, 'leagueMonth' | 'teamMonth' | 'teamWeek' | 'teamListMonth' | 'teamListTo' | 'top' | 'week' | 'zm' | 'sf'>;
  /** The parts of the page that make a new page (CK-79: a zoomed stretch and its length). */
  pageKey(): unknown;
  restore(snap: ViewSnapshot): void;
  /** A team link: the Team view's month, week and List row for `date` (the shell sets the mode and team). */
  showTeam(teamId: number, layout: TeamLayout, date: string, s: CalendarState): void;
  /** Rings this day's box in the Team month about to open, and scrolls to it (CK-198). */
  ringDay(date: string): void;
  /** The Team page's stretch on show, and a way to open one (a run: CK-167). */
  stretch?: ZoomSpan;
  openStretch(span: ZoomSpan): void;
  /** The header's Slate section (CK-48): the league's Slate on the date being looked at (from a team: its game lit). */
  openSlate(): void;
}

export interface ScheduleProps extends DestinationProps {
  odds?: SlateOdds;
  cold?: SlateCold;
  /** A team link opened in a new tab: the Team view opens on this date instead of the next game. */
  teamDate?: string;
  /** A reloaded tab: its months, weeks and Team List row as they were (the shell sets the state). */
  initialSnap?: ViewSnapshot;
  /** A shared link's zoomed stretch (CK-79), for the Team Calendar. */
  initialZoom?: ZoomSpan;
  /** A shared link's Spots filter (CK-103). */
  initialSpots?: SpotFlag;
  /** A team link's or the scope picker's team: that team's Team view (the shell's team-link rule). */
  openTeam: (teamId: number, view?: TeamLayout) => void;
  /** Page history: the Team List's row at the top changed while its page is the one on screen. */
  onTop: (top: string) => void;
  api: RefObject<ScheduleApi | undefined>;
}

export function ScheduleDestination(p: ScheduleProps) {
  const { active, data, size, now, today, timeZone, compact, barShort, slateFits, state, update, root, onOpenGame, gameLink, title, note, slots, selection, jump, odds, cold, openTeam } = p;
  const { team, slate, spots, notesPage, list, teamMap } = scheduleShape(state, size);
  const snap0 = p.initialSnap;
  const [leagueMonth, setLeagueMonth] = useState(() => snap0?.leagueMonth ?? monthOf(state.date));
  const initialTeamDate = p.teamDate && /^\d{4}-\d{2}-\d{2}$/.test(p.teamDate) ? p.teamDate : undefined;
  const [teamMonth, setTeamMonth] = useState(() => snap0?.teamMonth ?? monthOf(initialTeamDate ?? teamDefaultDate(data, state.teamId, now) ?? state.date));
  // Team week views: the first shown day (a Sunday)
  const [teamWeek, setTeamWeek] = useState(() => snap0?.teamWeek ?? weekOf(initialTeamDate ?? teamDefaultDate(data, state.teamId, now) ?? state.date)[0]!);
  // Team List: the row a team link (or a reloaded page) asked for (once; the list scrolls it to the top)
  const [teamOpen, setTeamOpen] = useState<TeamListOpen | undefined>(() => (snap0?.top && state.mode === 'team' ? { date: snap0.top } : initialTeamDate ? { date: teamListTarget(data, state.teamId, state.tvOnly, state.showRest && !compact, initialTeamDate) } : undefined));
  // the League week view's week picker
  const [picking, setPicking] = useState(false);
  // the lists' date picker
  const [datePick, setDatePick] = useState(false);
  const teamPicker = useRef<TeamPickerHandle | null>(null);
  const fatigueOn = useFatigueInfo();
  // Slate notes: the games' notes, saved in localStorage (notes.ts); "Hide all notes" is a view toggle, on at every
  // load and never stored (as "Show rest days"); the stored notes are untouched by it
  const [notes] = useState(localNotesStore);
  useEffect(() => notes.listen(), [notes]);
  const [hideNotes, setHideNotes] = useState(true);
  const [slateFocus, setSlateFocus] = useState<{ teamId: number; date: string }>();
  // CK-79: the Team Calendar's zoomed stretch (cut with the marquee); none: the month or week range
  // Spots: the count filtering the list, here so a shared link carries it (CK-103)
  const [spotsFilter, setSpotsFilter] = useState<SpotFlag | undefined>(() => snap0?.sf ?? p.initialSpots);
  // CK-107: the Notes page's filters, here so they are still set on coming back from a game's night
  const [notesFilter, setNotesFilter] = useState<NotesFilter>({});
  const [zoom, setZoom] = useState<ZoomSpan | undefined>(() => (snap0 ? parseZoom(snap0.zm) : state.mode === 'team' ? p.initialZoom : undefined));

  // CK-152: "Pick days" is on (the Team Calendar's month), and the first day once it is clicked
  const [pickDays, setPickDays] = useState<{ first?: string }>();

  const pickTeam = (teamId: number) => {
    setZoom(undefined);
    update({ teamId });
    const d = teamDefaultDate(data, teamId, now) ?? state.date;
    setTeamMonth(monthOf(d));
    setTeamWeek(weekOf(d)[0]!);
  };
  const setLayout = (layout: CalendarLayout) => {
    setPicking(false);
    setZoom(undefined);
    // Slate is a league-wide day view, always offered. From a team: All teams on the date being looked
    // at, that team's game highlighted and scrolled into view (or a note when it doesn't play that day).
    if (layout === 'slate' && state.mode === 'team') {
      const date = nearestDay(days, lookingAt());
      setSlateFocus({ teamId: state.teamId, date });
      return update({ mode: 'league', layout, date });
    }
    if (layout === 'calendar') setLeagueMonth(monthOf(state.date));
    update({ layout });
  };
  const onSelectDate = useCallback((date: string) => update({ date }), [update]);
  const openDay = (date: string) => update({ date, layout: 'list' });

  // Midnight with the tab open (also on waking from sleep or coming back to the tab — the clock reads the
  // time then): every view still showing the old today moves to the new one; a view moved to another day stays put.
  // On the public site also a tab reloaded, or restored by the browser, on a later day (CK-193): its page was left as
  // "today", so it starts from the today it was left on.
  const shownToday = useRef(PRIVATE_SITE /* @site day-saved */ ? today : p.initialSnap?.now?.today ?? today);
  const stateRef = useRef(state);
  stateRef.current = state;
  useEffect(() => {
    const was = shownToday.current;
    shownToday.current = today;
    if (was === today) return;
    const s = stateRef.current;
    const old = seasonDay(data, was);
    const all = listDays(data, s.tvOnly);
    // the league date: the List's day at the top, or the week view's (and the Grid's) week
    if (s.layout !== 'calendar' && s.layout !== 'grid' ? nearestDay(all, s.date) === nearestDay(all, old) : s.date === old) update({ date: seasonDay(data, today) });
    setLeagueMonth((m) => (m === monthOf(old) ? monthOf(seasonDay(data, today)) : m));
    setTeamMonth((m) => (m === teamMonthOf(data, was) ? teamMonthOf(data, today) : m));
    setTeamWeek((w) => (w === teamWeekOf(data, was) ? teamWeekOf(data, today) : w));
  }, [today, data, update]);
  // All teams, seven days: the Calendar, or the Grid (CK-154) on the same days
  const weekView = !team && !list && !slate && size.width >= WEEK_MIN_WIDTH;
  const grid = weekView && state.layout === 'grid';
  const [gridSort, setGridSort] = useState<GridSort>();
  // Team → Calendar week views (desktop/tablet; phones keep the month)
  const teamWeeks = team && !list && !compact && state.teamSpan !== 'month' ? state.teamSpan : undefined;
  // a zoomed stretch is on show in the Team Calendar and (CK-83) the Team List (desktop / tablet); Back returns to the
  // view it was cut from (the layout stays List or Calendar while zoomed)
  const zoomOn = team && !compact ? zoom : undefined;
  // the Team List as on screen: not while a stretch cut from it is zoomed
  const teamListShown = team && list && !zoomOn;
  // CK-83: the Team List's row at the top when a stretch was cut from it, for Back
  const zoomListTop = useRef('');
  const zoomLast = data.dates.at(-1) ?? '';
  const zoomFirst = data.dates[0] ?? '';
  // Month → week: the week of today if today is in the shown month, else the month's first week. Week → month: the
  // month of the first shown day. 1 ↔ 2 weeks keeps the first day.
  const setTeamSpan = (teamSpan: TeamSpan) => {
    setZoom(undefined);
    setPickDays(undefined);
    if (teamSpan !== 'month' && state.teamSpan === 'month') setTeamWeek(weekOf(monthOf(today) === teamMonth ? today : `${teamMonth}-01`)[0]!);
    if (teamSpan === 'month' && state.teamSpan !== 'month') setTeamMonth(monthOf(teamWeek));
    update({ teamSpan });
  };
  const teamList = useRef<TeamListHandle>(null);
  // the picker closes when the view changes; Escape puts the focus back on its icon
  useEffect(() => (setDatePick(false), setPicking(false), setPickDays(undefined)), [state.mode, state.layout, state.teamId]);
  const picksDays = !!pickDays;
  useEffect(() => {
    if (!picksDays) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setPickDays(undefined);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [picksDays]);
  const datePickOpen = useRef(false);
  datePickOpen.current = datePick || picking;
  const closeDatePick = (keyboard: boolean) => {
    setDatePick(false);
    if (keyboard) root.current?.querySelector<HTMLElement>('[data-testid="date-pick"]')?.focus();
  };
  // Team List picker: game days show the opponent; a day without a game goes to the next game (none after the last)
  const teamPickGames = useMemo(() => (team && list ? teamGames(data, state.teamId).filter((g) => !state.tvOnly || hasNationalTv(g)) : []), [data, state.teamId, state.tvOnly, team, list]);
  const teamPickCell = useMemo(() => {
    const byDate = new Map(teamPickGames.map((g) => [g.dateEt, oppLabel(g, state.teamId)]));
    const last = teamPickGames.at(-1)?.dateEt ?? '';
    return (date: string) => ({ enabled: date <= last, label: byDate.get(date) });
  }, [teamPickGames, state.teamId]);
  // whether the next game is at the top (the Today button): a store, so scrolling away doesn't re-render the view and
  // every row with it
  const [teamAtNext] = useState(() => createValueStore(true));
  // Team List: the date of the row at the top (written while scrolling; read only by the title and the week strip)
  const [teamTop] = useState(() => createValueStore(''));
  // Team List: one calendar month at a time. Opening the list, another team or the TV filter → the month of
  // the next game not over (the row the list opens at); the strip, the date picker and Today move it from there.
  const teamListKey = `${state.teamId}|${state.tvOnly}|${team && list}`;
  const [teamListAt, setTeamListAt] = useState<{ key: string; month: string; to?: string }>(() => (snap0 && team && list ? { key: teamListKey, month: snap0.teamListMonth, to: snap0.teamListTo } : { key: teamListKey, month: teamOpen ? monthOf(teamOpen.date) : teamListMonthOf(data, state.teamId, state.tvOnly, now) }));
  let teamListMonth = teamListAt.month;
  // The last month loaded (Load earlier / more games); one month unless the buttons added some
  let teamListTo = teamListAt.to ?? teamListMonth;
  if (teamListAt.key !== teamListKey) {
    teamListMonth = teamListMonthOf(data, state.teamId, state.tvOnly, now);
    teamListTo = teamListMonth;
    setTeamListAt({ key: teamListKey, month: teamListMonth });
  }
  const setTeamListMonth = useCallback((month: string) => setTeamListAt((a) => ({ key: a.key, month })), []);
  // the same page with more rows: its history entry is updated (replace), so back to it brings the months back
  const loadTeamMonths = useCallback((month: string, to: string) => setTeamListAt((a) => ({ key: a.key, month, to })), []);
  const teamListPeriod = fmtMonthSpan(teamListMonth, teamListTo);

  // Top bar navigation for the view on show.
  const days = useMemo(() => listDays(data, state.tvOnly), [data, state.tvOnly]);
  let nav: PeriodNavProps | undefined;
  if (zoomOn) {
    // ← / → move the same-length window one day
    nav = {
      title: fmtSpan(size.width)(zoomOn.from, zoomOn.to),
      unit: 'day',
      testId: 'zoom-range',
      // a range is wider than the one day the box is sized for: it takes its text's width (CK-105)
      titleClass: ' ck-nav-range',
      onPrev: () => setZoom(addDaysToSpan(zoomOn, -1)),
      onNext: () => setZoom(addDaysToSpan(zoomOn, 1)),
      prevDisabled: zoomOn.from <= zoomFirst,
      nextDisabled: zoomOn.to >= zoomLast,
    };
  } else if (teamWeeks) {
    const span = 7 * teamWeeks;
    nav = {
      title: fmtSpan(size.width)(teamWeek, addDays(teamWeek, span - 1)),
      ...(barShort && { titleClass: ' ck-nav-range' }),
      unit: teamWeeks === 1 ? 'week' : '2 weeks',
      onPrev: () => setTeamWeek(addDays(teamWeek, -span)),
      onNext: () => setTeamWeek(addDays(teamWeek, span)),
      prevDisabled: teamWeek <= weekOf(data.dates[0] ?? teamWeek)[0]!,
      nextDisabled: addDays(teamWeek, span) > (data.dates.at(-1) ?? teamWeek),
    };
  } else if (team && !list) nav = monthNav(teamMonth, seasonMonths(data), setTeamMonth);
  else if (team && compact) nav = { ...monthNav(teamListMonth, teamListMonths(teamPickGames), setTeamListMonth), testId: 'team-month' };
  else if (notesPage) nav = undefined; // a page of every day: no date
  else if (!team && (list || slate)) {
    const cur = nearestDay(days, state.date);
    const i = days.findIndex((d) => d.date === cur);
    nav = {
      title: dayTitle(cur),
      unit: 'day',
      testId: 'day-title',
      onPrev: () => days[i - 1] && update({ date: days[i - 1]!.date }),
      onNext: () => days[i + 1] && update({ date: days[i + 1]!.date }),
      prevDisabled: i <= 0,
      nextDisabled: i < 0 || i >= days.length - 1,
      pick: compact ? undefined : { open: datePick, onToggle: () => setDatePick((o) => !o) },
    };
  } else if (weekView) {
    const start = state.date;
    const span = 7;
    nav = {
      title: (grid ? fmtWeek : fmtSpan(size.width))(start, addDays(start, span - 1)),
      unit: 'week',
      titleClass: ' ck-nav-range ck-nav-week',
      onPrev: () => update({ date: addDays(start, -span) }),
      onNext: () => update({ date: addDays(start, span) }),
      prevDisabled: start <= (data.dates[0] ?? start),
      nextDisabled: addDays(start, span) > (data.dates.at(-1) ?? start),
      pick: { open: picking, onToggle: () => setPicking((p) => !p) },
    };
  } else if (!team) nav = { ...monthNav(leagueMonth, seasonMonths(data), setLeagueMonth), pick: compact ? undefined : { open: datePick, onToggle: () => setDatePick((o) => !o) } };
  // The Team Calendar gets the calendar picker too (every view with a date has one)
  if (team && !list && nav && !compact && !zoomOn) nav = { ...nav, pick: { open: datePick, onToggle: () => setDatePick((o) => !o) } };

  // "Today" (desktop/tablet; phones have no room in the top bar): back to today's games in each view. League:
  // today (the day strip's today, kept inside the season — the rule the page opens with); Team Calendar: the
  // current month; Team List: the next game.
  const def = seasonDay(data, today);
  const asJump = (fn: () => void) => () => (jump(), fn());
  if (nav && !compact && !zoomOn) {
    if (teamWeeks) {
      const w = teamWeekOf(data, today);
      nav = { ...nav, onToday: asJump(() => setTeamWeek(w)), todayDisabled: teamWeek === w };
    } else if (team) {
      const m = teamMonthOf(data, today);
      nav = { ...nav, onToday: asJump(() => setTeamMonth(m)), todayDisabled: teamMonth === m };
    } else if (list || slate) {
      const day = nearestDay(days, def);
      nav = { ...nav, onToday: asJump(() => update({ date: day })), todayDisabled: nearestDay(days, state.date) === day };
    } else if (weekView) nav = { ...nav, onToday: asJump(() => update({ date: def })), todayDisabled: state.date === def };
    else nav = { ...nav, onToday: asJump(() => setLeagueMonth(monthOf(def))), todayDisabled: leagueMonth === monthOf(def) };
  }

  // Slate and the League List: the day changes with ← / → — the top bar's arrows, or the arrow keys
  // anywhere but in a field, a tab row or an open picker (they keep their own arrow keys). Scrolling never changes the
  // day. One listener for whichever of the two is on show, so the keys never act twice.
  const dayKeys = active && ((slate && !notesPage) || (!team && list) || !!zoomOn);
  const navRef = useRef(nav);
  navRef.current = nav;
  useEffect(() => {
    if (!dayKeys) return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || datePickOpen.current) return;
      if ((e.target as Element | null)?.closest?.('input, textarea, select, [contenteditable="true"], [role="tablist"], [role="listbox"], [role="grid"], [role="dialog"]')) return;
      const n = navRef.current;
      if (!n) return;
      e.preventDefault();
      if (e.key === 'ArrowLeft' && !n.prevDisabled) n.onPrev();
      if (e.key === 'ArrowRight' && !n.nextDisabled) n.onNext();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [dayKeys]);

  // Slate copies (whole day or a selection): the cards on a transparent page, in the column count that suits the page
  // (this window's shape — the whiteboard's page is the window), SLATE_COPY_GAP apart, sharp at 2× their fitted size.
  const [slateCapture, setSlateCapture] = useState<{ games: ScheduleGame[]; night: boolean; cols: number; card: { width: number; height: number }; onReady: (node: HTMLElement) => void }>();
  // `night`: the whole day's picture, which has the day's own note too (CK-182); a selection is about its games
  const copySlate = (button: HTMLButtonElement, games: ScheduleGame[], out?: CopyOut, night = false) => {
    if (!games.length) return Promise.reject(new Error('no games to copy'));
    // The image keeps the tight grid (CK-7), whatever the page's cards look like (CK-139). The card size: info-only cards
    // their content's width; with notes no wider than the enlarged info and the label need (slateCopyCardWidth). The
    // height is an estimate (the info drawn larger, the note box as it is); the real heights follow once drawn
    const cup = slateCopyCup(data, games);
    const width = hideNotes ? slateCardWidth(cup) : slateCopyCardWidth(slateWideCardWidth(size.width, cup), cup);
    const zoom = slateCopyZoom(width, cup, !hideNotes);
    const shown = { width, height: SLATE_CARD_HEIGHT * zoom + (hideNotes ? 0 : SLATE_NOTE_HEIGHT) };
    const page = { width: window.innerWidth, height: window.innerHeight };
    return new Promise<HTMLCanvasElement>((resolve, reject) => {
      // the columns from the estimated card; once drawn, from the copy's real card height (zoomed text rounds its own
      // way) — if that picks other columns, it is laid out once more, then taken
      const stage = (card: { width: number; height: number }, again: boolean) => {
        const cols = slateCopyColumns(games.length, card, page);
        setSlateCapture({
          games,
          night,
          cols,
          card,
          onReady: (node) => {
            const real = { width: card.width, height: Math.max(...[...node.querySelectorAll<HTMLElement>('.ck-slate-card')].map((c) => c.getBoundingClientRect().height)) };
            if (again && slateCopyColumns(games.length, real, page) !== cols) return stage(real, false);
            const ratio = capturePixelRatio(node.scrollWidth, node.scrollHeight, slatePixelRatio(slateImageSize(games.length, cols, real), page));
            button.dataset.captured = `${node.offsetWidth}x${node.offsetHeight}@${ratio}`;
            copyAsImage(node, { pixelRatio: ratio, zoom: 1 }, undefined, undefined, out) // no background: transparent around the cards
              .then(resolve, reject)
              .finally(() => setSlateCapture(undefined));
          },
        });
      };
      stage(shown, true);
    });
  };

  // "Copy view as image": render the view off-screen (CaptureStage), copy it, remove it. The button records the size
  // copied (CSS px) and the pixel ratio used: data-captured="1840x1010@4".
  const [capture, setCapture] = useState<(node: HTMLElement) => void>();
  const copyView = (button: HTMLButtonElement, out?: CopyOut) =>
    slate && !spots && !notesPage ? copySlate(button, slateGames(data, nearestDay(days, state.date), state.tvOnly), out, true) :
    new Promise<HTMLCanvasElement>((resolve, reject) =>
      setCapture(() => (node: HTMLElement) => {
        button.dataset.captured = `${node.offsetWidth}x${node.offsetHeight}@${capturePixelRatio(node.scrollWidth, node.scrollHeight, COPY_PIXEL_RATIO)}`;
        copyElement(node, 1, undefined, out)
          .then(resolve, reject)
          .finally(() => setCapture(undefined));
      }),
    );
  // League List copies: the day on show, its rows as on screen (same zoom and column)
  const listDay = days.find((d) => d.date === nearestDay(days, state.date));
  const listStyle = leagueListStyle(size.width);
  const listWidth = leagueListWidth(size);
  const capturePeriod = teamListShown ? undefined : nav?.title; // the Team List's month is in its header
  const fullHeight = { width: size.width, height: 1e6 };

  // Marquee selection of games (desktop/tablet, mouse): only to copy several games as one image
  const selKind: SelectionKind | undefined = compact || spots || notesPage ? undefined : team ? (teamListShown ? 'team-list' : 'team-calendar') : slate ? 'league-slate' : list ? 'league-list' : weekView ? 'league-week' : undefined;
  // another period or day clears it (scrolling the League List doesn't); the shell clears it on the rest
  const shownWeek = weekView ? state.date : '';
  const slateDay = slate ? state.date : '';
  const zoomFrom = zoomOn?.from ?? '';
  useEffect(() => selection.clear(), [teamMonth, teamWeek, leagueMonth, shownWeek, slateDay, zoomFrom, selection]);
  const [selCapture, copyListSelection] = useSelectionCopy(root, selection);
  const teamGameDate = useMemo(() => (team ? new Map(teamGames(data, state.teamId).map((g) => [g.gameId, g.dateEt])) : undefined), [data, state.teamId, team]);
  const teamGameDays = useCallback((ids: ReadonlySet<string>) => [...ids].flatMap((id) => teamGameDate?.get(id) ?? []), [teamGameDate]);
  const copySelection = (button: HTMLButtonElement, out?: CopyOut) => {
    if (!slate) return copyListSelection(button, out);
    const ids = selection.get();
    return copySlate(button, slateGames(data, nearestDay(days, state.date), state.tvOnly).filter((g) => ids.has(g.gameId)), out);
  };
  // The game hovered in the League List or on its map; the list's row is lit without re-rendering it
  const [mapHover] = useState(() => createValueStore(''));
  // The game pinned on the map (a click on its row or dot); another day, view or team unpins it
  const [mapPin] = useState(() => createValueStore(''));
  useHoverRow(mapHover, root);
  usePinRow(mapPin);
  useClearHover(mapHover, `${state.mode}|${state.layout}|${nearestDay(days, state.date)}|${state.tvOnly}|${state.teamId}`, mapPin);

  /** The date on show: the day (League List / Slate), the row at the top (Team List), today if it is in the shown week or month, else its first day. */
  const lookingAt = (): string => {
    const inRange = (from: string, to: string) => (today >= from && today <= to ? today : from);
    if (team) {
      if (list) return teamTop.get() || `${teamListMonth}-01`;
      if (zoomOn) return inRange(zoomOn.from, zoomOn.to);
      if (teamWeeks) return inRange(teamWeek, addDays(teamWeek, 7 * teamWeeks - 1));
      return inRange(`${teamMonth}-01`, `${teamMonth}-31`);
    }
    if (list || slate) return nearestDay(days, state.date);
    if (weekView) {
      return inRange(state.date, addDays(state.date, 6));
    }
    return inRange(`${leagueMonth}-01`, `${leagueMonth}-31`);
  };
  /** The scope picker's "×" / "All teams": the league views on the date being looked at. */
  const toAllTeams = () => {
    const date = lookingAt();
    setZoom(undefined);
    setLeagueMonth(monthOf(date));
    update({ mode: 'league', date, ...(isSlateLayout(state.layout) ? { layout: 'list' as const } : {}) });
  };
  const slateFocusTeam = slate && slateFocus && slateFocus.date === nearestDay(days, state.date) ? slateFocus.teamId : undefined;
  useEffect(() => {
    if (slateFocus && slateFocusTeam === undefined) setSlateFocus(undefined);
  }, [slateFocus, slateFocusTeam]);

  // the Team List's row at the top follows the scrolling into the page's snapshot
  const onTop = p.onTop;
  useEffect(() => teamTop.subscribe(() => onTop(teamTop.get())), [teamTop, onTop]);
  useEffect(() => p.rendered());

  // CK-198: the day asked for, ringed once its month is on the page (an attribute on the box, no re-render)
  const ringAsked = useRef('');
  const ringTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => {
    if (!ringAsked.current || !active) return;
    const cell = root.current?.querySelector<HTMLElement>(`.ck-team-grid .ck-day-cell[data-date="${ringAsked.current}"]`);
    if (!cell) return;
    ringAsked.current = '';
    clearTimeout(ringTimer.current);
    root.current!.querySelectorAll('.ck-day-cell[data-flash]').forEach((c) => c.removeAttribute('data-flash'));
    cell.setAttribute('data-flash', '');
    cell.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    ringTimer.current = setTimeout(() => cell.removeAttribute('data-flash'), RING_MS);
  });
  useEffect(() => () => clearTimeout(ringTimer.current), []);

  // CK-83: zoom from the List remembers its top row; Back (zoomBack) puts that row at the top again
  const zoomTo = (span: ZoomSpan) => {
    if (teamListShown) zoomListTop.current = teamTop.get();
    setPickDays(undefined);
    setZoom(span);
  };
  p.api.current = {
    stretch: zoomOn,
    openStretch: zoomTo,
    openSlate: () => (team ? setLayout('slate') : update({ layout: 'slate', date: lookingAt() })),
    dateKey: () => [leagueMonth, teamMonth, teamWeek, teamListMonth, teamListTo, zoomOn?.from ?? ''],
    pageKey: () => (zoomOn ? spanLength(zoomOn) : 0),
    snap: () => ({ leagueMonth, teamMonth, teamWeek, teamListMonth, teamListTo, top: team && list ? teamTop.get() || undefined : undefined, week: weekView || undefined, zm: zoomOn, sf: spots ? spotsFilter : undefined }),
    restore: (snap) => {
      const s = snap.state;
      const sTeam = s.mode === 'team';
      const sList = s.layout === 'list' || (isSlateLayout(s.layout) && (sTeam || !slateFits));
      setLeagueMonth(snap.leagueMonth);
      setTeamMonth(snap.teamMonth);
      setTeamWeek(snap.teamWeek);
      setTeamListAt({ key: `${s.teamId}|${s.tvOnly}|${sTeam && sList}`, month: snap.teamListMonth, to: snap.teamListTo });
      setTeamOpen(sTeam && sList && snap.top ? { date: snap.top } : undefined);
      setPicking(false);
      setDatePick(false);
      setPickDays(undefined);
      setZoom(parseZoom(snap.zm));
      setSpotsFilter(snap.sf);
    },
    showTeam: (teamId, layout, date, s) => {
      setTeamMonth(monthOf(date));
      setTeamWeek(weekOf(date)[0]!);
      const target = teamListTarget(data, teamId, s.tvOnly, s.showRest && !compact, date);
      setTeamListAt({ key: `${teamId}|${s.tvOnly}|${layout === 'list'}`, month: monthOf(target) });
      setTeamOpen({ date: target });
      setPicking(false);
      setZoom(undefined);
    },
    ringDay: (date) => void (ringAsked.current = date),
    lookingAt,
    label: () => {
      if (team) {
        const t = TEAM_BY_ID.get(state.teamId);
        const period = zoomOn ? zoomRange(zoomOn) : list ? (teamListTo !== teamListMonth ? `${fmtShortMonth(teamListMonth)} – ${fmtShortMonth(teamListTo)}` : fmtShortMonth(teamListMonth)) : teamWeeks ? fmtRange(teamWeek, addDays(teamWeek, 7 * teamWeeks - 1)) : fmtShortMonth(teamMonth);
        return `${t ? `${t.city} ${t.name}` : 'Team'}, ${period}`;
      }
      if (notesPage) return 'Notes';
      const view = spots ? 'Spots' : slate ? 'Slate' : list ? 'List' : grid ? 'Grid' : 'Calendar';
      const when = list || slate ? listTitle(nearestDay(days, state.date), true) : weekView ? fmtRange(state.date, addDays(state.date, 6)) : fmtShortMonth(leagueMonth);
      return `All teams, ${view} · ${when}`;
    },
    copy: copyView,
    selKind,
    selShift: grid,
  };

  if (!active) return null;
  const teamListProps = { data, teamId: state.teamId, tvOnly: state.tvOnly, showRest: state.showRest && !compact, size, now, timeZone, onOpenGame, gameLink, handle: teamList, openAt: teamOpen, onAtNext: teamAtNext.set, topStore: teamTop, month: teamListMonth, monthTo: teamListTo, onLoadMonths: compact ? undefined : loadTeamMonths, onMonthChange: setTeamListMonth, runs: !compact };
  const leagueList = <LeagueListView data={data} date={state.date} onSelectDate={onSelectDate} tvOnly={state.tvOnly} size={size} now={now} today={today} timeZone={timeZone} onOpenGame={onOpenGame} gameLink={gameLink} nav={false} legend={false} />;

  // The controls, in this order: All teams, the team box (and the team's Injuries link); List · Calendar · Slate; the
  // the Team Calendar's span, then the date block; the options in the Options popover
  const position = team && list && !compact ? conferencePositions(data).get(state.teamId) : undefined;
  // the next holiday or big date off screen, 14 days or fewer away (CK-61): a note in the row; a click opens the week
  // that starts on that day
  const nextBig = weekView ? nextBigDay(data, today, Array.from({ length: 7 }, (_, i) => addDays(weekOf(state.date)[0]!, i))) : undefined;
  const date = (
    <>
      {nextBig && (
        <button
          type="button"
          className="ck-next-bigday"
          data-testid="next-bigday"
          data-day={nextBig.date}
          title={`Show the week from ${nextBig.label}`}
          onClick={() => {
            jump();
            update({ date: nextBig.date });
          }}
        >
          {nextBig.label} {countdown(today, nextBig.date)}
        </button>
      )}
    <div className="ck-period-wrap ck-date-block" data-testid="date-block">
      {teamListShown && !compact ? (
        <TeamListNav store={teamTop} games={teamPickGames} atNext={teamAtNext} pick={{ open: datePick, onToggle: () => setDatePick((o) => !o) }} onDate={(d) => teamList.current?.toDate(d)} onToday={() => (jump(), teamList.current?.toNext())} />
      ) : (
        nav && <PeriodNav {...nav} />
      )}
      {slate && !spots && !notesPage && nearestDay(days, state.date) === today && <NightlyLink />}
      {picking && weekView && (
        <WeekPicker
          data={data}
          start={state.date}
          tvOnly={state.tvOnly}
          size={size}
          today={today}
          onPick={(date) => {
            setPicking(false);
            jump();
            update({ date });
          }}
          onClose={() => setPicking(false)}
        />
      )}
      {datePick && !compact && !weekView && (
        <DatePicker
          data={data}
          date={team && list ? teamTop.get() || today : team ? lookingAt() : nearestDay(days, state.date)}
          tvOnly={state.tvOnly}
          today={today}
          cell={team && list ? teamPickCell : undefined}
          onPick={(date) => {
            setDatePick(false);
            jump();
            if (team && list) teamList.current?.toDate(date, { flash: true });
            else if (team) {
              setTeamMonth(monthOf(date));
              setTeamWeek(weekOf(date)[0]!);
            } else if (list || slate) update({ date });
            else setLeagueMonth(monthOf(date));
          }}
          onClose={closeDatePick}
        />
      )}
    </div>
    </>
  );

  const zoomBack = () => {
    if (list && zoomListTop.current) setTeamOpen({ date: zoomListTop.current });
    setZoom(undefined);
  };
  const zoomBackLabel = list ? 'Back to list' : state.teamSpan === 'month' ? 'Back to month' : `Back to ${state.teamSpan === 1 ? 'week' : '2 weeks'}`;

  // The section's parts (CK-48, the second row's left): All teams or a team from the team box (lit, with its logo and
  // full name); How: List · Calendar · Grid (the Slate is its own section). On the Slate the team box alone: a team opens its
  // List in Schedule.
  const pickScope = (id: number | undefined) => (id === undefined ? toAllTeams() : team ? pickTeam(id) : openTeam(id, state.layout === 'calendar' || state.layout === 'grid' ? 'calendar' : 'list'));
  // CK-154: the Grid for All teams only, where its seven columns fit
  const layouts: [CalendarLayout, string][] = [['list', 'List'], ['calendar', 'Calendar'], ...(!team && size.width >= WEEK_MIN_WIDTH ? [['grid', 'Grid'] as [CalendarLayout, string]] : [])];
  const layoutOn: CalendarLayout = list ? 'list' : grid ? 'grid' : 'calendar';
  // CK-64: All teams and the team box are one control; then the team's Injuries link and its place in its conference
  // (the Team List's rows have no room for it), plain text
  // CK-201: half a screen has no room for the link beside the team: it is after the views
  const injuriesLast = size.width < HALF_WIDTH;
  const what = (
    <PageRow label="What" className=" ck-prow-what">
      {slate && <Segmented label="Slate page" className=" ck-parts" value={spots ? 'spots' : notesPage ? 'notes' : 'slate'} options={SLATE_PAGES} onChange={(layout) => update({ layout })} />}
      {/* the Notes page has its own team filter, in the page */}
      {!notesPage && (
        <span className="ck-scope-join" data-testid="scope-join">
          {!slate && <AllTeamsButton on={!team} onClick={() => pickScope(undefined)} />}
          <TeamPicker teamId={team ? state.teamId : undefined} onChange={pickScope} compact={compact} handle={teamPicker} />
        </span>
      )}
      {team && !injuriesLast && <InjuriesLink teamId={state.teamId} />}
      {position && (
        <TeamLink teamId={state.teamId} view="standings" className="ck-team-pos" title={`${position.tip}: ${PLACE_LINK_TIP}`} data-testid="team-pos">
          {`${position.ordinal} in the ${position.conference}`}
        </TeamLink>
      )}
      {/* the months loaded: for screen readers only (the date box already shows where the list is) */}
      {team && list && !compact && (
        <span className="ck-team-period ck-sr" data-testid="team-month">
          {teamListPeriod}
        </span>
      )}
    </PageRow>
  );
  // the views and the Team Calendar's span: the row's right end (none on the Slate)
  // CK-151: a stretch on show is the switch's own entry, lit instead of the range it was cut from; its ✕ goes back there
  const sub = slate ? null : (
    <PageRow label="How">
      {grid && size.width >= GRID_KEY_MIN_WIDTH && <GridKey />}
      <Segmented label="Layout" value={layoutOn} options={layouts} onChange={setLayout} />
      {team && !compact && (!list || zoomOn) && (
        <span className="ck-span-join">
          {!list && (
            <Segmented<'1' | '2' | 'month' | 'zoom'>
              label="Span"
              className=" ck-tabs-small"
              value={zoomOn ? 'zoom' : (String(state.teamSpan) as '1' | '2' | 'month')}
              options={barShort ? [['1', '1w', '1 week'], ['2', '2w', '2 weeks'], ['month', 'Mo', 'Month']] : [['1', '1 week'], ['2', '2 weeks'], ['month', 'Month']]}
              onChange={(v) => setTeamSpan(v === 'month' ? 'month' : v === '2' ? 2 : 1)}
            />
          )}
          {zoomOn && (
            <span className="ck-tabs ck-tabs-small ck-span-zoom" data-testid="span-zoom">
              <span className="ck-tab ck-tab-selected" aria-current="true" data-text={zoomShort(zoomOn)}>
                {zoomShort(zoomOn)}
              </span>
              <button type="button" className="ck-span-close" data-testid="span-zoom-close" aria-label={`Close these days: ${zoomBackLabel.toLowerCase()}`} title={zoomBackLabel} onClick={zoomBack}>
                ✕
              </button>
            </span>
          )}
        </span>
      )}
      {/* CK-152: from a week it goes to the month first, where the days are clicked */}
      {team && !compact && !list && !zoomOn && (
        <button
          type="button"
          className={`ck-button ck-pick-days${pickDays ? ' ck-pick-days-on' : ''}`}
          data-testid="pick-days"
          aria-pressed={!!pickDays}
          title={pickDays ? 'Stop picking (Esc)' : `Click a first and a last day to zoom on them (up to ${ZOOM_MAX_DAYS} days)`}
          onClick={() => {
            if (state.teamSpan !== 'month') setTeamSpan('month');
            setPickDays(pickDays ? undefined : {});
          }}
        >
          Pick days
        </button>
      )}
      {team && injuriesLast && <InjuriesLink teamId={state.teamId} />}
    </PageRow>
  );
  const options = (
    <>
      <label className="ck-check" title="Only games on US national TV">
        <input type="checkbox" aria-label="TV games only" checked={state.tvOnly} onChange={(e) => update({ tvOnly: e.target.checked })} /> TV games only
      </label>
      {team && list && !compact && (
        <label className="ck-check" title="Show the days without a game between the rows">
          <input type="checkbox" aria-label="Show rest days" checked={state.showRest} onChange={(e) => update({ showRest: e.target.checked })} /> Rest days (Team List)
        </label>
      )}
      {team && !list && !compact && state.teamSpan === 'month' && (
        <label className="ck-check" title="Each team's line in the month's game boxes: streak, back-to-back, games-in-days and rest">
          <input type="checkbox" aria-label="Fatigue info" checked={fatigueOn} onChange={(e) => setFatigueInfo(e.target.checked)} /> Fatigue info (Team month)
        </label>
      )}
    </>
  );

  // The header's Key; the Notes page and the narrow windows' month navigator have no marks to explain
  const key: KeyId | undefined = team
    ? list && !zoomOn
      ? teamMap ? 'team-list+map' : 'team-list'
      : 'team-calendar'
    : notesPage
      ? undefined
      : spots
        ? 'spots'
        : slate
          ? 'slate'
          : list
            ? size.width < FATIGUE_SLOTS_MIN_WIDTH ? 'league-list-narrow' : leagueSideBySide(size.width) ? 'league-list+map' : 'league-list'
            : weekView
              ? grid ? 'league-grid' : 'league-week'
              : undefined;

  const pickOn = pickDays && {
    first: pickDays.first,
    onDay: (date: string) => {
      const next = pickDay(pickDays.first, date);
      if ('span' in next) zoomTo(next.span);
      else if (!('tooFar' in next)) setPickDays(next);
    },
  };

  // CK-107: a game's night from the Notes page: the league Slate on its day, its card lit and in view (the TV filter
  // goes off when it would hide the game)
  const openNight = (g: ScheduleGame) => {
    setSlateFocus({ teamId: g.homeTeam.teamId, date: g.dateEt });
    update({ layout: 'slate', date: g.dateEt, ...(state.tvOnly && !hasNationalTv(g) ? { tvOnly: false } : {}) });
  };

  // CK-182: a night from its own note (the TV filter goes off when it would leave the day without cards, and its note out)
  const openNotesDay = (date: string) => update({ layout: 'slate', date, ...(state.tvOnly && !slateGames(data, date, true).length ? { tvOnly: false } : {}) });

  let body: ReactNode;
  if (team) {
    body = zoomOn ? (
      <TeamStretchView data={data} teamId={state.teamId} span={zoomOn} size={size} now={now} today={today} timeZone={timeZone} gameLink={gameLink} tvOnly={state.tvOnly} route onBack={zoomBack} backLabel={zoomBackLabel} />
    ) : teamMap ? (
      <div className="ck-league-split" {...hoverHandlers(mapHover, mapPin)}>
        <TeamListView {...teamListProps} />
        <div className="ck-map-slot">
          <NextFrame>
            <Suspense fallback={null}>
              <TeamMap data={data} teamId={state.teamId} today={today} timeZone={timeZone} room={{ width: size.width - TEAM_LIST_MAX_WIDTH - LEAGUE_MAP_GAP, height: Math.max(size.height - 120, MAP_LOW) }} hover={mapHover} pin={mapPin} />
            </Suspense>
          </NextFrame>
        </div>
      </div>
    ) : list ? (
      <TeamListView {...teamListProps} />
    ) : teamWeeks ? (
      <TeamStretchView data={data} teamId={state.teamId} span={weekSpan(teamWeek, teamWeeks)} weeks={teamWeeks} size={size} now={now} today={today} timeZone={timeZone} gameLink={gameLink} tvOnly={state.tvOnly} route />
    ) : (
      <TeamMonthGrid data={data} teamId={state.teamId} month={teamMonth} onMonthChange={setTeamMonth} size={size} now={now} timeZone={timeZone} onOpenGame={onOpenGame} gameLink={gameLink} tvOnly={state.tvOnly} nav={false} today={today} runs={!compact} onRun={compact ? undefined : (run) => zoomTo({ from: run.from, to: run.to })} pick={compact ? undefined : pickOn} head={<TeamMonthHead data={data} teamId={state.teamId} month={teamMonth} onTeam={() => teamPicker.current?.open()} onStandings={() => (p.openStandings ? p.openStandings(state.teamId) : update({ mode: 'standings' }))} onMonth={() => setDatePick((o) => !o)} />} />
    );
  } else if (notesPage) {
    body = <NotesView data={data} filter={notesFilter} onFilter={setNotesFilter} onOpenNight={openNight} onOpenDay={openNotesDay} onSlate={() => update({ layout: 'slate' })} />;
  } else if (spots) {
    body = <SpotsView data={data} date={nearestDay(days, state.date)} tvOnly={state.tvOnly} timeZone={timeZone} gameLink={gameLink} filter={spotsFilter} onFilter={setSpotsFilter} />;
  } else if (slate) {
    body = <SlateView focusTeam={slateFocusTeam} today={today} data={data} date={nearestDay(days, state.date)} tvOnly={state.tvOnly} timeZone={timeZone} gameLink={gameLink} width={size.width} notes={notes} odds={odds} cold={cold} hideNotes={hideNotes} onHideNotes={setHideNotes} onSpots={(flag) => (setSpotsFilter(flag), update({ layout: 'spots' }))} />;
  } else if (list && leagueSideBySide(size.width)) {
    // The map beside the list (desktop); it stays put while a busy night scrolls
    body = (
      <div className="ck-league-split" {...hoverHandlers(mapHover, mapPin)}>
        {leagueList}
        <div className="ck-map-slot">
          <NextFrame>
            <Suspense fallback={null}>
              <LeagueMap data={data} games={listDay?.games ?? NO_GAMES} room={{ width: size.width - listWidth - LEAGUE_MAP_GAP, height: size.height - HEAD_ROOM }} hover={mapHover} pin={mapPin} timeZone={timeZone} today={today} />
            </Suspense>
          </NextFrame>
        </div>
      </div>
    );
  } else if (list) body = leagueList;
  else if (grid) body = <LeagueGridView data={data} start={state.date} tvOnly={state.tvOnly} size={size} today={today} timeZone={timeZone} onSelectDate={openDay} onStart={(date) => (jump(), update({ date }))} gameLink={gameLink} sort={gridSort} onSort={setGridSort} />;
  else if (weekView) body = <LeagueWeekView data={data} start={state.date} tvOnly={state.tvOnly} size={size} today={today} timeZone={timeZone} onSelectDate={openDay} gameLink={gameLink} />;
  else body = <MonthNavigator today={today} data={data} month={leagueMonth} onMonthChange={setLeagueMonth} selectedDate={state.date} onSelectDate={openDay} tvOnly={state.tvOnly} size={size} nav={false} />;

  return (
    <DestinationFrame slots={slots} what={what} sub={sub} date={date} options={options}>
      <SaysKey store={p.pageKey} id={key} />
      {body}
      {(!list || zoomOn) && !slate && !compact && nav && <SideArrows nav={nav} />}
      {selKind && <SelectionBar store={selection} copy={copySelection} zoom={team && !zoomOn ? zoomTo : undefined} daysOf={teamListShown ? teamGameDays : undefined} />}
      {slateCapture && (
        <CaptureStage key={slateCapture.cols} onReady={slateCapture.onReady} width={slateImageSize(slateCapture.games.length, slateCapture.cols, slateCapture.card).width} className=" ck-slate-capture">
          <SlateCopy data={data} games={slateCapture.games} cols={slateCapture.cols} cardWidth={slateCapture.card.width} timeZone={timeZone} notes={hideNotes ? undefined : notes} dayNote={hideNotes || !slateCapture.night ? undefined : notes} odds={odds?.get(slateCapture.games[0]!.dateEt)} cold={cold?.get(slateCapture.games[0]!.dateEt)} />
        </CaptureStage>
      )}
      {PRIVATE_SITE /* @site copy-pictures */ && selCapture && selKind && selKind !== 'league-slate' && <SelectionCopyStage capture={selCapture} kind={selKind} list={list && !zoomOn} team={team} teamId={state.teamId} period={nav?.title} p={p} />}
      {capture && (
        <CaptureStage onReady={capture} width={(list && !zoomOn ? (team ? Math.min(size.width, TEAM_LIST_MAX_WIDTH) : listWidth) : size.width) + 2 * CAPTURE_PAD} className={`${compact ? ' ck-compact' : ''}${list && !zoomOn ? ' ck-root-fill' : ' ck-root-grow'}`} minHeight={list || zoomOn || teamWeeks || compact ? undefined : size.height}>
          <div className="ck-capture-head">
            {title && <span className="ck-title">{title}</span>}
            {capturePeriod && <span className="ck-capture-period">{capturePeriod}</span>}
            {state.tvOnly && <span className="ck-capture-filter">TV games only</span>}
            {note && <span className="ck-note">{note}</span>}
          </div>
          {spots && <SpotsView data={data} date={nearestDay(days, state.date)} tvOnly={state.tvOnly} timeZone={timeZone} copy />}
          {team && <TeamHeader teamId={state.teamId} compact={compact} period={teamListShown ? teamListPeriod : undefined} position={teamListShown ? conferencePositions(data).get(state.teamId) : undefined} />}
          {spots ? null : team ? (
            zoomOn ? (
              <TeamStretchView data={data} teamId={state.teamId} span={zoomOn} size={size} now={now} today={today} timeZone={timeZone} tvOnly={state.tvOnly} />
            ) : list ? (
              <TeamListView data={data} teamId={state.teamId} tvOnly={state.tvOnly} showRest={state.showRest && !compact} size={fullHeight} now={now} timeZone={timeZone} month={teamListMonth} monthTo={teamListTo} runs={!compact} />
            ) : teamWeeks ? (
              <TeamStretchView data={data} teamId={state.teamId} span={weekSpan(teamWeek, teamWeeks)} weeks={teamWeeks} size={size} now={now} today={today} timeZone={timeZone} tvOnly={state.tvOnly} />
            ) : (
              <TeamMonthGrid data={data} teamId={state.teamId} month={teamMonth} onMonthChange={setTeamMonth} size={size} now={now} timeZone={timeZone} tvOnly={state.tvOnly} nav={false} today={today} runs={!compact} />
            )
          ) : list ? (
            <section className={`ck-league-list${listStyle ? ' ck-league-side' : ''}`} aria-label="League schedule" style={listStyle}>
              <div className="ck-llist">{listDay ? <ListDaySection day={listDay} data={data} compact={compact} fatigueSlots={size.width >= LIST_MAX_WIDTH} now={now} timeZone={timeZone} series /> : <p className="ck-empty">No games.</p>}</div>
            </section>
          ) : grid ? (
            <LeagueGridView data={data} start={state.date} tvOnly={state.tvOnly} size={size} today={today} timeZone={timeZone} onSelectDate={openDay} sort={gridSort} />
          ) : weekView ? (
            <LeagueWeekView data={data} start={state.date} tvOnly={state.tvOnly} size={size} today={today} timeZone={timeZone} onSelectDate={openDay} />
          ) : (
            <MonthNavigator today={today} data={data} month={leagueMonth} onMonthChange={setLeagueMonth} selectedDate={state.date} onSelectDate={openDay} tvOnly={state.tvOnly} size={size} nav={false} />
          )}
        </CaptureStage>
      )}
    </DestinationFrame>
  );
}

/** Says which key this page has (a component: the destination returns early while another one is on show). */
function SaysKey({ store, id }: { store: KeyStore; id: KeyId | undefined }) {
  usePageKey(store, true, id);
  return null;
}

/**
 * The calendar views' second pair of arrows, at the grid's left and right sides (in the page margin beside it): the same
 * step as the bar's ‹ › (1 week, 2 weeks or a month). Never in an image (the copies render the view without them).
 */
function SideArrows({ nav }: { nav: PeriodNavProps }) {
  const prev = useRef<HTMLButtonElement>(null);
  // as wide as the page margin beside the grid (the smaller side), so they never cover a cell
  useLayoutEffect(() => {
    const root = prev.current?.closest<HTMLElement>('.ck-root');
    if (!root) return;
    const fit = () => {
      const r = root.getBoundingClientRect();
      const room = root.classList.contains('ck-has-rail') ? 16 : Math.min(r.left, document.documentElement.clientWidth - r.right);
      root.style.setProperty('--ck-side-w', `${Math.max(14, Math.min(40, Math.floor(room) - 2))}px`);
    };
    fit();
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, []);
  const step = nav.unit === 'week' || nav.unit === 'month' ? `one ${nav.unit}` : nav.unit;
  return (
    <>
      <button type="button" ref={prev} className="ck-side-arrow ck-side-prev" data-testid="side-prev" data-capture-exclude="true" aria-label={`Back ${step}`} title={`Back ${step}`} disabled={nav.prevDisabled} onClick={nav.onPrev}>
        <svg viewBox="0 0 16 48" aria-hidden="true"><path d="M12 6 3 24l9 18" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </button>
      <button type="button" className="ck-side-arrow ck-side-next" data-testid="side-next" data-capture-exclude="true" aria-label={`Forward ${step}`} title={`Forward ${step}`} disabled={nav.nextDisabled} onClick={nav.onNext}>
        <svg viewBox="0 0 16 48" aria-hidden="true"><path d="M4 6l9 18-9 18" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </button>
    </>
  );
}

/** Team Calendar: the month with `today`, kept inside the season's months. */
function teamMonthOf(data: CalendarData, today: string): string {
  const months = seasonMonths(data);
  const cur = monthOf(today);
  return months.length && cur < months[0]! ? months[0]! : months.length && cur > months.at(-1)! ? months.at(-1)! : cur;
}

/** Team Calendar week views: the week (its Sunday) with `today`, kept inside the season's weeks. */
function teamWeekOf(data: CalendarData, today: string): string {
  const first = weekOf(data.dates[0] ?? today)[0]!;
  const last = weekOf(data.dates.at(-1) ?? today)[0]!;
  const w = weekOf(today)[0]!;
  return w < first ? first : w > last ? last : w;
}

/** Team List: the month of the next game not over (TV filter applied), else of the last game. */
function teamListMonthOf(data: CalendarData, teamId: number, tvOnly: boolean, now: number): string {
  const games = teamGames(data, teamId).filter((g) => !tvOnly || hasNationalTv(g));
  return monthOf((games.find((g) => !isOver(g, now)) ?? games.at(-1))?.dateEt ?? data.dates[0] ?? nbaToday(now));
}

/** The months from a team's first to its last game. */
function teamListMonths(games: readonly ScheduleGame[]): string[] {
  const out: string[] = [];
  const last = games.at(-1);
  for (let m = games[0] && monthOf(games[0].dateEt); m && last && m <= monthOf(last.dateEt); m = addMonths(m, 1)) out.push(m);
  return out;
}

/**
 * Team List's date block (the same ‹ date › · calendar · Today as every view): the month of the row at the top
 * ("December 2026", CK-96: it changes only when the top row moves into another month, not day by day while
 * scrolling) from the store, so scrolling re-renders only this; ‹ › go to the first game of the previous / next month
 * (with games); Today (the next game) disabled while the list is there.
 */
function TeamListNav({ store, games, atNext, pick, onDate, onToday }: { store: ValueStore<string>; games: readonly ScheduleGame[]; atNext: ValueStore<boolean>; pick: PeriodNavProps['pick']; onDate: (date: string) => void; onToday: () => void }) {
  const top = useValue(store);
  const at = useValue(atNext);
  const shown = top ? monthOf(top) : '';
  const before = shown ? games.findLast((g) => monthOf(g.dateEt) < shown) : undefined;
  const prev = before && games.find((g) => monthOf(g.dateEt) === monthOf(before.dateEt));
  const next = shown ? games.find((g) => monthOf(g.dateEt) > shown) : undefined;
  return (
    <PeriodNav
      title={shown ? fmtMonth(shown) : ''}
      unit="month"
      testId="team-day-title"
      titleClass=" ck-team-day-title"
      onPrev={() => prev && onDate(prev.dateEt)}
      onNext={() => next && onDate(next.dateEt)}
      prevDisabled={!prev}
      nextDisabled={!next}
      pick={pick}
      onToday={onToday}
      todayDisabled={at}
    />
  );
}
