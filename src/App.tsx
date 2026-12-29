// Standalone app shell: loads the schedule, sizes the widget to the window, keeps view state in the URL, and
// handles onOpenGame (private: rotationkit, through src/gate.ts) and gives the widgets the game-page URL rule (gameLink: private hoopsjunkie, public a Google search). Everything else lives in the self-contained components.

import { liveOddsStore } from './slate/odds';
import { liveColdStore } from './slate/weather';
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { addressDay, isViewSnapshot } from './components/calendarState';
import { isHistoryYear, isStandingsSet } from './components/StandingsDestination';
import { FIRST_SET, type StandingsSet } from './components/standingsSets';
import { CalendarView, type CalendarHandle, type CalendarState, type CupState, type PageHistory, type PageHistoryLabels, type TeamTarget, type ViewSnapshot } from './components/CalendarView';
import { createValueStore } from './components/valueStore';
import { appGameLink, openGameHandler, PRIVATE_SITE, SiteFooter } from './gate';
import { BUILD_INFO } from './build-info';
import { PageFacts } from './PageFacts';
import { SiteVersion } from './SiteVersion';
import { loadCalendarData } from './data/load';
import type { CalendarData } from './data/model';
import { TEAMS, TEAM_BY_ID } from './data/teams';
import { pageTitle } from './pageTitle';
import { cupPageUrl } from './slate/cupLink';
import type { CupFocus } from './data/cupPopup';
import { preloadMap } from './map/parts';
import { parseZoom, zoomParam, type ZoomSpan } from './data/zoom';
import { SPOT_FLAGS, type SpotFlag } from './data/spots';

/**
 * URL: ?view=league|team|cup|standings&layout=list|calendar|grid|slate&team=&span=1w|2w&tv=1&set=<standings columns> (no date; span: Team → Calendar
 * weeks, none = month; an old link's `weeks=` (the league calendar's 2 weeks, gone) is ignored). Links from before the List | Calendar switch have no layout: ?view=team opened the
 * team month grid (→ Calendar), ?view=league the day list (→ List). "Show rest days" is not in it (on at
 * every load, unchecking lasts until a reload; an old link's `rest=` is ignored).
 */
export function readUrlState(search = window.location.search): Partial<CalendarState> & { teamDate?: string; cup?: Partial<CupState>; st?: StandingsSet; sy?: number; ss?: string; hl?: number; mu?: { game: string; from?: string }; zm?: ZoomSpan; sf?: SpotFlag; games?: string[] } {
  const p = new URLSearchParams(search);
  const cupTeam = TEAMS.find((t) => t.tricode === p.get('ct')?.toUpperCase());
  const team = TEAMS.find((t) => t.tricode === p.get('team')?.toUpperCase());
  const view = p.get('view');
  const layout = p.get('layout');
  return {
    mode: view === 'team' ? 'team' : view === 'league' ? 'league' : view === 'cup' ? 'cup' : view === 'standings' ? 'standings' : view === 'matchup' && p.get('game') ? 'matchup' : undefined,
    // the Grid is All teams' alone (CK-154)
    layout: layout === 'list' || layout === 'calendar' || (layout === 'grid' && view !== 'team' && view !== 'matchup') || layout === 'slate' || layout === 'spots' || layout === 'notes' ? layout : view === 'team' ? 'calendar' : view === 'matchup' ? 'list' : undefined,
    teamId: team?.id,
    date: p.get('date') ?? undefined,
    tvOnly: p.get('tv') === '1' ? true : undefined,
    teamSpan: p.get('span') === '1w' ? 1 : p.get('span') === '2w' ? 2 : undefined,
    // the matchup page (CK-62): its game; the days on show start a week before it
    mu: view === 'matchup' && p.get('game') ? { game: p.get('game')!, ...(/^\d{4}-\d{2}-\d{2}$/.test(p.get('on') ?? '') ? { from: p.get('on')! } : {}) } : undefined,
    // Spots: the count filtering the list (a shared link, CK-103)
    sf: view === 'league' && layout === 'spots' && SPOT_FLAGS.some((f) => f.id === p.get('sf')) ? (p.get('sf') as SpotFlag) : undefined,
    // a shared selection (CK-103): the games outlined on the page
    games: p.get('games')?.split(',').filter((id) => /^\w{1,20}$/.test(id)).slice(0, SHARE_GAMES_MAX) || undefined,
    // the Team Calendar's zoomed stretch (CK-79): zoom=<first day>..<last day>
    zm: view === 'team' && p.get('zoom') ? parseZoom(p.get('zoom')) : undefined,
    teamDate: /^\d{4}-\d{2}-\d{2}$/.test(p.get('on') ?? '') ? p.get('on')! : undefined,
    // Standings: the column set
    st: view === 'standings' && isStandingsSet(p.get('set')) ? (p.get('set') as StandingsSet) : undefined,
    // Standings: a past season (CK-24)
    sy: view === 'standings' && isHistoryYear(Number(p.get('season'))) ? Number(p.get('season')) : undefined,
    // Standings, a past season: the playoff series a "View series" link asked for
    ss: view === 'standings' ? p.get('series') ?? undefined : undefined,
    // Standings: the team highlighted (CK-145)
    hl: view === 'standings' ? team?.id : undefined,
    // The Cup's sub-view
    // no (or an unknown) cup=: where the Cup opens (Groups, or the Bracket once group play is over: CupDestination)
    cup: view === 'cup' ? { ...(['standings', 'bracket', 'schedule', 'simulator', ...(PRIVATE_SITE /* @site cup-history */ ? ['history'] : [])].includes(p.get('cup') ?? '') ? { tab: p.get('cup') as CupState['tab'] } : {}), hs: /^\d{4}$/.test(p.get('hs') ?? '') ? Number(p.get('hs')) : undefined, hv: /^\d{4}$/.test(p.get('hs') ?? '') && p.get('hv') === 'bracket' ? 'bracket' : undefined, list: p.get('cl') === 'team' ? 'team' : 'league', by: p.get('by') === 'date' ? 'date' : 'group', teamId: cupTeam?.id, focus: p.get('cg') ?? undefined } : undefined,
  };
}

/**
 * A team link's URL — that team's Team view in the mode the link opens (the Calendar), the other toggles as now, and
 * `on=` the date being looked at. `on` is read once at load (the Team view opens there) and dropped from the address
 * then (a reload keeps its page from the tab's history entry instead).
 */
export function teamLinkUrl({ teamId, layout, date, state }: TeamTarget, pathname = window.location.pathname): string {
  const p = new URLSearchParams();
  if (layout === 'standings') return `${pathname}?${new URLSearchParams({ view: 'standings', team: TEAM_BY_ID.get(teamId)?.tricode ?? '' })}`;
  p.set('view', 'team');
  p.set('layout', layout);
  p.set('team', TEAM_BY_ID.get(teamId)?.tricode ?? '');
  if (state.tvOnly) p.set('tv', '1');
  if (state.teamSpan !== 'month') p.set('span', `${state.teamSpan}w`);
  p.set('on', date);
  return `${pathname}?${p}`;
}

/** "View series": a past season's page in Standings, on one of its playoff series. */
export function seasonLinkUrl(year: number, series: string, pathname = window.location.pathname): string {
  return `${pathname}?${new URLSearchParams({ view: 'standings', season: String(year), series })}`;
}

/**
 * A big-day label's URL: the league Slate of that day. `on=` is read once at load, like a team link's (a new tab opens
 * on that day), and dropped from the address then.
 */
export const dayLinkUrl = (date: string, pathname = window.location.pathname) => `${pathname}?${new URLSearchParams({ view: 'league', layout: 'slate', on: date })}`;

/** A team calendar's day number (CK-166): the league List on that day. */
export const dayListUrl = (date: string, pathname = window.location.pathname) => `${pathname}?${new URLSearchParams({ view: 'league', layout: 'list', on: date })}`;

/** A Cup label's URL: the Cup page on a game's group (Groups) or on the bracket (Simulator). */
export const cupLinkUrl = (focus: CupFocus, pathname = window.location.pathname) => cupPageUrl(focus, pathname);

/**
 * End-to-end tests only: the day to open on, set by e2e/fixtures.ts before the page loads (`window.__ckOpenDate`), so a
 * test can start on a given day although the URL's date is ignored. Nothing in the app sets it.
 */
/**
 * The league views' day a link names: `on=` (a big-day label's link, `dayLinkUrl`; Share's link) or the address's own
 * `date=` (CK-128: a copied address opens the day it showed). A visit with neither opens on today.
 * The public site reads `on=` alone and its addresses name a day with it (CK-193): a bookmark of its landing page saved
 * before CK-186 has that day's `date=` for good, and nothing in it says it was meant as "today".
 * @site day-saved different: A bookmark saved before 27 December, or a tab opened again days later: the public site shows today, the private one the day it had
 */
const linkedDay = () => {
  const u = readUrlState();
  if (u.mode !== 'league') return undefined;
  return u.teamDate ?? (PRIVATE_SITE /* @site day-saved */ && u.date && /^\d{4}-\d{2}-\d{2}$/.test(u.date) ? u.date : undefined);
};

const e2eOpenDate = () => (window as { __ckOpenDate?: unknown }).__ckOpenDate as string | undefined;

/**
 * A page's address — the view, the team, the date looked at (`date=`: a link's league view opens on it, CK-128; none
 * while it is today, so a bookmark opens on today every day, CK-186; a reload keeps its page from history.state), the options, and the Cup's sub-view (`cup=`, `cl=`, `by=`, `ct=`).
 */
export function urlOf(snap: ViewSnapshot, pathname = window.location.pathname): string {
  const s = snap.state;
  const p = new URLSearchParams();
  const schedule = s.mode !== 'cup' && s.mode !== 'standings' && s.mode !== 'matchup';
  p.set('view', s.mode);
  if (schedule) p.set('layout', s.layout);
  if (s.mode === 'team') p.set('team', TEAM_BY_ID.get(s.teamId)?.tricode ?? '');
  // the league's seven days start on any day (CK-59, CK-181), so their address has the first one, also while today is in them
  const day = schedule && addressDay(snap);
  if (day) p.set(!PRIVATE_SITE /* @site day-saved */ && s.mode === 'league' ? 'on' : 'date', day);
  if (s.tvOnly) p.set('tv', '1');
  if (s.teamSpan !== 'month') p.set('span', `${s.teamSpan}w`);
  if (s.mode === 'team' && (s.layout === 'calendar' || s.layout === 'list') && snap.zm) p.set('zoom', zoomParam(snap.zm));
  if (s.mode === 'matchup' && snap.mu) {
    p.set('game', snap.mu.game);
    p.set('layout', s.layout === 'calendar' ? 'calendar' : 'list');
  }
  if (s.mode === 'standings' && snap.sy) p.set('season', String(snap.sy));
  else if (s.mode === 'standings' && snap.st && snap.st !== FIRST_SET) p.set('set', snap.st);
  if (s.mode === 'standings' && !snap.sy && snap.hl) p.set('team', TEAM_BY_ID.get(snap.hl)?.tricode ?? '');
  if (s.mode === 'cup') {
    p.set('cup', snap.cup.tab);
    if (snap.cup.tab === 'history' && snap.cup.hs) p.set('hs', String(snap.cup.hs));
    if (snap.cup.tab === 'history' && snap.cup.hs && snap.cup.hv) p.set('hv', snap.cup.hv);
    if (snap.cup.focus && (snap.cup.tab === 'standings' || snap.cup.tab === 'simulator')) p.set('cg', snap.cup.focus);
    if (snap.cup.tab === 'schedule') {
      p.set('cl', snap.cup.list);
      if (snap.cup.list === 'league') p.set('by', snap.cup.by);
      else if (snap.cup.teamId !== undefined) p.set('ct', TEAM_BY_ID.get(snap.cup.teamId)?.tricode ?? '');
    }
  }
  return `${pathname}?${p}`;
}

/** The most games a shared selection carries (a marquee over a whole month is ~15 per team; the address stays short). */
export const SHARE_GAMES_MAX = 60;

/**
 * CK-103: a page's address for someone else — the same view (urlOf) with the date looked at as `on=` (read once at
 * load, so the link opens that day however far off; a league view reads `date=` too, CK-128), the Spots filter (`sf=`) and, given, the games
 * to outline (`games=`). Nothing personal: notes, marks and scenarios live in this browser only and never get in.
 */
export function shareUrlOf(snap: ViewSnapshot, games: readonly string[] = [], origin = window.location.origin, pathname = window.location.pathname): string {
  const s = snap.state;
  const p = new URL(urlOf(snap, pathname), 'http://x').searchParams;
  p.delete('date');
  const team = s.mode === 'team';
  const on =
    s.mode === 'league' ? s.date
    : team && snap.zm ? snap.zm.from
    : team && s.layout === 'calendar' ? (s.teamSpan === 'month' ? `${snap.teamMonth}-01` : snap.teamWeek)
    : team ? snap.top ?? snap.at
    : s.mode === 'matchup' ? snap.mu?.from
    : undefined;
  // the Notes page has no day (and its link never carries a note or a filter)
  if (on && !(s.mode === 'league' && s.layout === 'notes')) p.set('on', on);
  if (s.mode === 'league' && s.layout === 'spots' && snap.sf) p.set('sf', snap.sf);
  if (games.length) p.set('games', games.slice(0, SHARE_GAMES_MAX).join(','));
  return `${origin}${pathname}?${p}`;
}

/** One history entry of ours: its place in this tab's pages, the furthest page known, every page's label, the page. */
export interface HistEntry {
  ck: 1;
  i: number;
  max: number;
  trail: string[];
  snap: ViewSnapshot;
}
const isEntry = (x: unknown): x is HistEntry => !!x && (x as HistEntry).ck === 1 && typeof (x as HistEntry).i === 'number';

/**
 * A reloaded tab's starting point: the page its history entry holds (its state, months, weeks, Team List row, scroll),
 * or undefined for a fresh visit (no entry of ours) or an entry this version can't read. "Show rest days" goes back to
 * its default as on every load (the defaults are never kept).
 */
export function reloadedState(entry: unknown): (Partial<CalendarState> & { cup?: Partial<CupState>; st?: StandingsSet; sy?: number; snap: ViewSnapshot }) | undefined {
  if (!isEntry(entry) || !isViewSnapshot(entry.snap)) return undefined;
  const snap = entry.snap;
  return { ...snap.state, showRest: true, cup: snap.cup, st: snap.st, sy: snap.sy, snap };
}

/**
 * The widget's pages as real history entries, so the browser's back / forward (buttons, Alt+← →, the
 * mouse's side buttons) and the in-app ← → walk them; back / forward puts the whole page back (handle.restore). The
 * tab's title follows every page and day step (pageTitle.ts).
 */
export function usePageHistory(handle: RefObject<CalendarHandle | null>) {
  // the position lives outside React state: only the ← → buttons read it (a state here re-rendered the whole widget
  // after its first render, on the load path)
  const [arrows] = useState(() => createValueStore<PageHistoryLabels>({}));
  const posRef = useRef<{ i: number; max: number; trail: string[] }>(undefined!);
  if (!posRef.current) {
    const e: unknown = window.history.state;
    posRef.current = isEntry(e) ? { i: e.i, max: e.max, trail: e.trail } : { i: 0, max: 0, trail: [] };
  }
  const setPos = useCallback((p: { i: number; max: number; trail: string[] }) => {
    const back = p.i > 0 ? p.trail[p.i - 1] ?? 'the previous page' : undefined;
    const forward = p.i < p.max ? p.trail[p.i + 1] ?? 'the next page' : undefined;
    const was = arrows.get();
    if (was.back !== back || was.forward !== forward) arrows.set({ back, forward });
  }, [arrows]);
  const onNavigate = useCallback((snap: ViewSnapshot, how: 'push' | 'replace', prev?: ViewSnapshot) => {
    const cur = posRef.current;
    let next: typeof cur;
    if (how === 'push') {
      // the page being left keeps its scroll position and top row
      const was: unknown = window.history.state;
      if (isEntry(was) && prev) window.history.replaceState({ ...was, snap: prev }, '');
      const i = cur.i + 1;
      next = { i, max: i, trail: [...cur.trail.slice(0, i), snap.label] };
      window.history.pushState({ ck: 1, ...next, snap } satisfies HistEntry, '', urlOf(snap));
    } else {
      const trail = [...cur.trail];
      trail[cur.i] = snap.label;
      next = { ...cur, trail };
      window.history.replaceState({ ck: 1, ...next, snap } satisfies HistEntry, '', urlOf(snap));
    }
    posRef.current = next;
    setPos(next);
    document.title = pageTitle(snap);
  }, [setPos]);
  useEffect(() => {
    const onPop = (e: PopStateEvent) => {
      const st: unknown = e.state;
      if (!isEntry(st)) return;
      const cur = posRef.current;
      const max = Math.max(cur.max, st.max);
      const trail = cur.trail.length > st.trail.length ? cur.trail : st.trail;
      const next = { i: st.i, max, trail };
      // this entry remembers how far the pages go (after a reload of it, forward still knows)
      // and its address and title are today's: a page left open as "today" may be yesterday's by now (CK-186)
      const snap = { ...st.snap, now: handle.current?.snap().now ?? st.snap.now };
      window.history.replaceState({ ...st, max, trail, snap }, '', urlOf(snap));
      posRef.current = next;
      setPos(next);
      handle.current?.restore(snap);
      document.title = pageTitle(snap);
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [handle, setPos]);
  const [pageHistory] = useState<PageHistory>(() => ({ labels: arrows, onBack: () => window.history.back(), onForward: () => window.history.forward() }));
  return { onNavigate, pageHistory };
}

/** Page content width cap (app.css `.app` max-width minus its padding): ~40 px side margins at a 1920 px window. */
export const MAX_CONTENT_WIDTH = 1840;

/** Smallest widget height the shell passes (list layouts scroll inside it). */
const MIN_WIDGET_HEIGHT = 360;

/**
 * The widget's size = the app's real content box (not window.innerWidth, which includes the scrollbar), so the
 * month view's column maths matches the cells it renders; height = the window below the widget's top, so the list
 * layouts fill the screen and scroll inside. Measured before paint, then on every resize, and again before the paint
 * that replaces the "Loading schedule…" line with the widget (`ready`): the widget's top moves up then, and measured
 * later (the resize observer runs after paint) the views grew after they were on screen — a layout shift.
 */
function useContentSize(ref: RefObject<HTMLElement | null>, widgetRef: RefObject<HTMLElement | null>, ready: boolean) {
  const fallback = () => ({ width: Math.min(document.documentElement.clientWidth - 32, MAX_CONTENT_WIDTH), height: window.innerHeight });
  const [size, setSize] = useState(fallback);
  useLayoutEffect(() => {
    const el = ref.current;
    const measure = () => {
      if (!el) return setSize(fallback());
      const cs = getComputedStyle(el);
      const width = Math.floor(el.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight));
      const top = (widgetRef.current?.getBoundingClientRect().top ?? 0) + window.scrollY;
      const height = Math.max(MIN_WIDGET_HEIGHT, Math.floor(window.innerHeight - top - parseFloat(cs.paddingBottom)));
      setSize((s) => (s.width === width && s.height === height ? s : { width, height }));
    };
    measure();
    window.addEventListener('resize', measure);
    const ro = typeof ResizeObserver === 'undefined' || !el ? undefined : new ResizeObserver(measure);
    if (el) ro?.observe(el);
    return () => {
      window.removeEventListener('resize', measure);
      ro?.disconnect();
    };
    // the refs are stable; fallback only reads the window
  }, [ref, widgetRef, ready]);
  return size;
}

export function App() {
  const [data, setData] = useState<CalendarData>();
  const [error, setError] = useState<string>();
  const appRef = useRef<HTMLDivElement>(null);
  const widgetRef = useRef<HTMLDivElement>(null);
  const size = useContentSize(appRef, widgetRef, !!data);
  // A fresh visit opens on the league day its address names (`linkedDay`: `date=` or `on=`, CK-128: the owner chose that a bookmark
  // opens on its day too), else on today; view, layout, team, weeks and the toggles come from it as well. A reload of the same
  // tab keeps the page it showed — its day, month or week — from the tab's own history entry (history.state, which a
  // reload keeps and a new visit doesn't have), never from the address.
  const [initial] = useState(() => reloadedState(window.history.state) ?? { ...readUrlState(), date: e2eOpenDate() ?? linkedDay() });
  // A team link's `on=` is for this load only — the widget's first page replaces the address (its
  // own URL, without `on=`) as it renders
  const view = useRef<CalendarHandle>(null);
  const { onNavigate, pageHistory } = usePageHistory(view);
  // The entry is written on every change of page or day. The Team List's row at the top and the scroll position change
  // by scrolling: written a moment after the scrolling stops, so a reload puts them back too (Chrome drops a history
  // write made while the page unloads, so pagehide alone is too late)
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const keep = () => {
      const e: unknown = window.history.state;
      if (isEntry(e) && view.current) window.history.replaceState({ ...e, snap: view.current.snap() } satisfies HistEntry, '');
    };
    const later = () => {
      clearTimeout(timer);
      timer = setTimeout(keep, 250);
    };
    document.addEventListener('scroll', later, { capture: true, passive: true });
    window.addEventListener('pagehide', keep);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('scroll', later, { capture: true });
      window.removeEventListener('pagehide', keep);
    };
  }, []);
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  // "Rotations ↗": private only (CK-120), and no handler while it is switched off (ROTATIONS_ON_CARDS) (GameCard offers it only with one)
  const onOpenGame = openGameHandler();

  const load = () => {
    setError(undefined);
    loadCalendarData().then(setData, (e: Error) => setError(e.message));
  };
  useEffect(load, []);
  // the map beside the list the page opens on comes with the schedule, not after it
  useEffect(() => preloadMap(initial, size.width), []); // eslint-disable-line react-hooks/exhaustive-deps -- the page it opens on, once

  return (
    <div className="app" ref={appRef}>
      {error && (
        <div className="app-status">
          <p role="alert">Couldn’t load the schedule: {error}</p>
          <button type="button" className="app-retry" onClick={load}>
            Try again
          </button>
        </div>
      )}
      {!data && !error && <p className="app-status">Loading schedule…</p>}
      <div ref={widgetRef}>
        {data && (
          <CalendarView
            odds={PRIVATE_SITE /* @site slate-live, slate-odds */ ? liveOddsStore() : undefined}
            cold={liveColdStore()}
            data={data}
            size={size}
            initial={initial}
            onOpenGame={onOpenGame}
            gameLink={appGameLink}
            teamHref={teamLinkUrl}
            cupHref={cupLinkUrl}
            dayHref={dayLinkUrl}
            dayListHref={dayListUrl}
            seasonHref={seasonLinkUrl}
            shareHref={shareUrlOf}
            onNavigate={onNavigate}
            handle={view}
            pageHistory={pageHistory}
            title={`NBA schedule ${data.seasonYear}`}
            note={`Times in your time zone (${timeZone})`}
          />
        )}
      </div>
      <SiteFooter facts={<PageFacts timeZone={timeZone} updatedAt={data?.updatedAt} />}>
        <SiteVersion {...BUILD_INFO} />
      </SiteFooter>
    </div>
  );
}
