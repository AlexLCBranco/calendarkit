// A stretch of a team's schedule (CK-150): 1 week, 2 weeks, or 2 to 14 days cut with the marquee. No calendar grid: one
// or two rows of cards, one per game and as tall as its content (GameCard's stretch card), with a narrow strip for each
// run of days without a game. The text has one size for a window, whatever the days shown: the largest at which four of
// the season's fullest cards fit beside three strips; a row that needs more room lowers it.

import { Suspense, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { StretchTrip } from '../map/parts';
import { addDays, hasNationalTv, isOver, type CalendarData } from '../data/model';
import { opponentB2BTip, opponentSituation, teamStreak, type OpponentSituation } from '../data/opponent';
import { teamThreeInFour, type ThreeInFour } from '../data/scheduleTags';
import type { ScheduleGame } from '../shared/nba-schedule/parse';
import { runChip, runTip, runTipDays, runTipGames, teamRuns, type Run } from '../data/runs';
import { leagueRematches, leagueSeries, seriesStatus, type SeriesGame } from '../data/series';
import { TEAM_BY_ID } from '../data/teams';
import { milesSincePrev, restPlace, restTravel, stretchItems, stripDays, zoomDayHead, stretchSummary, summaryText, zoomDays, zoomRows, zoomTitle, type StretchItem, type ZoomSpan } from '../data/zoom';
import { BigDayLabel } from '../slate/bigDay';
import { DayLink } from './dayLink';
import { CopyButton } from './CopyButton';
import { PRIVATE_SITE } from '../gate';
import { distanceText, useDistanceUnit } from './distance';
import { GameCard, RunLabel, type B2BNight, type GameLink } from './GameCard';
import { probeCard } from './TeamMonthGrid';
import { NextFrame } from './NextFrame';
import { FITS_PHONE, fmtDate, HALF_WIDTH, HEAD_ROOM, isTouch, PHONE_WIDTH, SLIM_WIDTH, useTeamB2B, type WidgetSize } from './widget';

/** The cards' text: the largest scale (CSS zoom, 0.05 steps) at which every card fits, between these. */
export const STRETCH_SCALE_MAX = 1.6;
export const STRETCH_SCALE_MIN = 0.8;
/** The share of the widget's height the rows may take. */
export const STRETCH_ROOM = 0.55;
/** The probe row: a week's usual most games, and the runs of days off between them. */
const PROBE_CARDS = 4;
const PROBE_STRIPS = 3;
/** CK-201: in half a screen a row takes this many half-cards (a card is two, a strip one), a longer one goes on below; its text stays under this scale. */
const HALF_ROW = 10;
const SLIM_ROW = 6;
/** on a phone (CK-202): a game, or two breaks */
const PHONE_ROW = 2;
const HALF_SCALE_MAX = 1.2;

/** The route map (CK-151): the least height (px) worth drawing, the most, how wide for its height, and what stays free under it. */
const ROUTE_MIN = 150;
const ROUTE_MAX = 520;
/** In a low window the public site's map keeps a readable height and the page scrolls (CK-202). */
const ROUTE_LOW = 280;
const ROUTE_SHAPE = 2.4;
const ROUTE_SPARE = 22;

const tri = (id: number) => TEAM_BY_ID.get(id)?.tricode ?? '?';

/**
 * Sets --ck-zoom-scale on the rows' box to the largest step at which every card's text fits its card (the hidden probe
 * row's too) and the rows are no taller than `room` (px), and returns it. Where the rail beside the text leaves no room at size 1
 * (a 1280 px window), the rail goes on top of the text instead (data-rail) if that lets the text be larger.
 */
export function fitStretch(el: HTMLElement, room: number, max = STRETCH_SCALE_MAX): number {
  const cards = [...el.querySelectorAll<HTMLElement>('.ck-scard, .ck-srail, .ck-sbody, .ck-sstrip')];
  const fits = () => cards.every((c) => c.scrollWidth <= c.clientWidth + 0.5) && el.getBoundingClientRect().height <= room;
  const steps = Math.round((max - STRETCH_SCALE_MIN) / 0.05);
  const at = (i: number) => Math.round((STRETCH_SCALE_MIN + i * 0.05) * 100) / 100;
  const best = (rail: 'side' | 'top') => {
    el.dataset.rail = rail;
    let lo = 0;
    let hi = steps;
    while (lo < hi) {
      const mid = Math.ceil((lo + hi) / 2);
      el.style.setProperty('--ck-zoom-scale', String(at(mid)));
      if (fits()) lo = mid;
      else hi = mid - 1;
    }
    return at(lo);
  };
  // nothing to measure (no layout yet): the natural size
  if (!el.getBoundingClientRect().height) return 1;
  let s = best('side');
  if (s < 1) {
    const top = best('top');
    if (top > s) s = top;
    else el.dataset.rail = 'side';
  }
  el.style.setProperty('--ck-zoom-scale', String(s));
  return s;
}

/** A row that holds more than `most` half-cards, cut into as few rows as hold it, about as full as each other. */
export function cutRow<T extends { game?: unknown }>(items: T[], most: number): T[][] {
  const weight = items.reduce((n, it) => n + (it.game ? 2 : 1), 0);
  const each = weight / Math.ceil(weight / most);
  const out: T[][] = [];
  let used = Infinity;
  for (const it of items) {
    const w = it.game ? 2 : 1;
    if (used + w > most || used + w / 2 > each) {
      out.push([]);
      used = 0;
    }
    out[out.length - 1]!.push(it);
    used += w;
  }
  return out;
}

export interface TeamStretchViewProps {
  data: CalendarData;
  teamId: number;
  span: ZoomSpan;
  /** The 1- and 2-week ranges: a row per week; none: a stretch cut by the person, with its title. */
  weeks?: 1 | 2;
  size: WidgetSize;
  now: number;
  today?: string;
  timeZone?: string;
  gameLink?: GameLink;
  tvOnly?: boolean;
  /** CK-151: the route on a map under the cards, where there is room (never in a copy). */
  route?: boolean;
  /** "Back to month" (none: left out, as in a copy). */
  onBack?: () => void;
  backLabel?: string;
}

export function TeamStretchView({ data, teamId, span, weeks, size, now, today, timeZone, gameLink, tvOnly = false, route = false, onBack, backLabel = 'Back to month' }: TeamStretchViewProps) {
  const days = useMemo(() => zoomDays(span), [span]);
  const keep = (g: ScheduleGame) => !tvOnly || hasNationalTv(g);
  const half = size.width < HALF_WIDTH;
  const slim = half && size.width < SLIM_WIDTH;
  const phone = size.width < PHONE_WIDTH;
  const [first] = weeks ? [7] : zoomRows(days.length);
  const rows = [days.slice(0, first), days.slice(first)].filter((r) => r.length).map((r) => stretchItems(data, teamId, r, keep)).flatMap((r) => (half ? cutRow(r, phone ? PHONE_ROW : slim ? SLIM_ROW : HALF_ROW) : [r]));
  const { byGame: b2b } = useTeamB2B(data, teamId);
  const tif = teamThreeInFour(data, teamId);
  const runs = teamRuns(data, teamId).byGame;

  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState({ key: '', s: 1, rail: 'side' });
  const key = `${size.width}x${size.height}|${span.from}|${span.to}|${teamId}|${tvOnly}`;
  const measuring = scale.key !== key;
  const probe = useMemo(() => stretchProbe(data, teamId), [data, teamId]);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- after every render on purpose: the key guard ends it once measured
  useLayoutEffect(() => {
    const el = box.current;
    if (!el || scale.key === key) return;
    const s = half ? fitStretch(el, Infinity, HALF_SCALE_MAX) : fitStretch(el, size.height * STRETCH_ROOM);
    setScale({ key, s, rail: el.dataset.rail ?? 'side' });
  });

  // the title: the range and its counts; with the TV filter on, how many of the games it leaves
  const unit = useDistanceUnit();
  const summary = useMemo(() => stretchSummary(data, teamId, span), [data, teamId, span]);
  const shown = rows.flat().filter((it) => it.game).length;

  // the map takes the height the cards leave on the page, none where that is too little to read
  const head = useRef<HTMLDivElement>(null);
  const [mapH, setMapH] = useState(0);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- after every render on purpose: the cards' height follows their text; an unchanged number ends it
  useLayoutEffect(() => {
    if (!route) return;
    const used = (head.current?.offsetHeight ?? 0) + (box.current?.offsetHeight ?? 0);
    const left = used && !measuring ? Math.floor(size.height - HEAD_ROOM - used - ROUTE_SPARE) : 0;
    const room = used && FITS_PHONE && !isTouch(size.width) ? Math.max(left, ROUTE_LOW) : left;
    const h = room >= ROUTE_MIN ? Math.min(room, ROUTE_MAX) : 0;
    if (!measuring && h !== mapH) setMapH(h);
  });

  return (
    <section className="ck-team-month ck-zoom" aria-label={`${TEAM_BY_ID.get(teamId)?.name ?? 'Team'} schedule, ${days.length} days`} data-testid={weeks ? 'week-view' : 'zoom-view'} data-span={weeks ? `${weeks}w` : 'zoom'} data-from={span.from} data-to={span.to}>
      <div ref={head} className="ck-zoom-head" data-testid="zoom-head">
        <span className="ck-zoom-title" data-testid="zoom-title">
          {zoomTitle(teamId, span)}
          <span className="ck-zoom-sum" data-testid="zoom-summary">
            {' · '}
            {summaryText(summary, unit)}
            {tvOnly && ` (${shown} on national TV)`}
          </span>
        </span>
        {onBack && (
          <button type="button" className="ck-zoom-back" data-testid="zoom-back" data-capture-exclude="true" onClick={onBack}>
            ← {backLabel}
          </button>
        )}
      </div>
      <div ref={box} className="ck-team-grid ck-stretch" role="grid" data-scale={scale.s} data-rail={scale.rail} style={{ '--ck-zoom-scale': scale.s, '--ck-team-scale': 1 } as CSSProperties}>
        {measuring && probe && (
          <div className="ck-srow ck-team-probe ck-srow-probe" aria-hidden="true">
            {Array.from({ length: phone ? 1 : slim ? 2 : PROBE_CARDS }, (_, i) => (
              <div key={i} className="ck-cell ck-scell">
                {i === 0 && (
                  <div className="ck-zoom-in">
                    <StretchCard data={data} teamId={teamId} probe={probe} now={0} timeZone="UTC" gameLink={gameLink} />
                  </div>
                )}
              </div>
            ))}
            {Array.from({ length: phone ? 0 : half ? 2 : PROBE_STRIPS }, (_, i) => (
              <div key={i} className="ck-sstrip" />
            ))}
          </div>
        )}
        {rows.map((items) => (
          <div key={items[0]!.dates[0]} className="ck-srow" role="row" data-testid="stretch-row" data-runs={items.some((it) => it.game && runs.has(it.game.gameId)) || undefined}>
            {items.map((it) => {
              const date = it.dates[0]!;
              const g = it.game;
              if (!g) return <RestStrip key={date} data={data} teamId={teamId} item={it} today={today} />;
              const nights = b2b.get(g.gameId);
              return (
                <div key={date} className={`ck-cell ck-day-cell ck-scell ck-cell-game${isOver(g, now) ? ' ck-cell-past' : ''}${today === date ? ' ck-cell-today' : ''}${hasNationalTv(g) ? ' ck-cell-tv' : ''}`} role="gridcell" data-date={date} data-b2b={nights?.map((n) => n.night).join(' ')} data-testid="stretch-card">
                  <div className="ck-zoom-in">
                    <StretchCard data={data} teamId={teamId} game={g} nights={nights} tif={tif.get(g.gameId)} run={runs.get(g.gameId)} now={now} timeZone={timeZone} gameLink={gameLink} />
                  </div>
                  {PRIVATE_SITE /* @site copy-pictures */ && <CopyButton hover label="Copy day as image" of=".ck-day-cell" testId="copy-day" />}
                </div>
              );
            })}
          </div>
        ))}
      </div>
      {route && mapH > 0 && (
        <div className="ck-stretch-map" style={{ minHeight: mapH }} data-capture-exclude="true">
          <NextFrame>
            <Suspense fallback={null}>
              <StretchTrip data={data} teamId={teamId} span={span} page={size.width} width={Math.min(size.width, Math.round(mapH * ROUTE_SHAPE))} height={mapH} />
            </Suspense>
          </NextFrame>
        </div>
      )}
    </section>
  );
}

/** The 1- or 2-week range from its first day (a Sunday). */
export const weekSpan = (start: string, weeks: 1 | 2): ZoomSpan => ({ from: start, to: addDays(start, 7 * weeks - 1) });

/** A run of days without a game: which days, how many off (its place in the break when the row cuts it), a holiday's label and, when the team moves before its next game, where to and how far. */
function RestStrip({ data, teamId, item, today }: { data: CalendarData; teamId: number; item: StretchItem; today?: string }) {
  const unit = useDistanceUnit();
  const { dates, kind } = item;
  const n = dates.length;
  const days = stripDays(dates);
  const place = kind === 'rest' ? restPlace(data, teamId, dates[0]!) : undefined;
  const move = place && restTravel(data, teamId, dates[0]!);
  const isToday = !!today && dates.includes(today);
  return (
    <div className={`ck-day-cell ck-sstrip${isToday ? ' ck-cell-today' : ''}`} role="gridcell" data-date={dates[0]} data-dates={dates.join(' ')} data-kind={kind} data-testid="rest-strip">
      <div className="ck-zoom-in">
        <span className="ck-sstrip-days">{days.week}</span>
        <span className="ck-sstrip-date">
          <DayLink date={dates[0]!}>{days.first}</DayLink>
          {days.last && (
            <>
              {days.dash}
              <DayLink date={dates.at(-1)!}>{days.last}</DayLink>
            </>
          )}
        </span>
        {isToday && n > 1 && <span className="ck-sstrip-today">Today: {fmtDate(today, { weekday: 'short' })}</span>}
        <span className="ck-sstrip-off" data-testid="zoom-rest" data-day={place?.day} data-of={place?.of}>
          {kind === 'hidden' ? 'Not on national TV' : kind === 'none' ? 'No game' : `${n} day${n === 1 ? '' : 's'} off`}
        </span>
        {place && place.of > n && (
          <span className="ck-sc-muted" data-testid="rest-place">
            {n === 1 ? `day ${place.day}` : `days ${place.day}–${place.day + n - 1}`} of {place.of}
          </span>
        )}
        {dates.map((d) => (
          <BigDayLabel key={d} data={data} date={d} />
        ))}
        {move && (
          <span className="ck-sstrip-move" data-testid="zoom-rest-travel" data-miles={move.miles} title={`Next game: ${fmtDate(move.next.dateEt, { weekday: 'short', month: 'short', day: 'numeric' })} in ${move.city}`}>
            → {move.city} <span className="ck-sc-muted">{distanceText(move.miles, unit)}</span>
          </span>
        )}
      </div>
    </div>
  );
}

/** The season's fullest card: the month cell's probe with the widest record, series status and miles line. */
interface StretchProbe {
  card: Parameters<typeof GameCard>[0];
  opp: OpponentSituation;
  series: SeriesGame;
  trip: { miles: number; from: ScheduleGame };
}
export function stretchProbe(data: CalendarData, teamId: number): StretchProbe | undefined {
  const card = probeCard(data, { teamId, fatigue: true });
  if (!card?.opp) return undefined;
  const g = card.game;
  return { card, opp: card.opp, series: { series: { games: [g, g, g, g], teams: [teamId, card.opp.teamId] }, n: 4 }, trip: { miles: 2888, from: g } };
}

interface StretchCardProps {
  data: CalendarData;
  teamId: number;
  game?: ScheduleGame;
  nights?: B2BNight[];
  tif?: ThreeInFour;
  run?: { run: Run; index: number };
  now: number;
  timeZone?: string;
  gameLink?: GameLink;
  probe?: StretchProbe;
}

/** One game of a stretch (also in a copied selection): GameCard's stretch card with its day, run, series and miles. */
export function StretchCard({ data, teamId, game, nights, tif, run, now, timeZone, gameLink, probe }: StretchCardProps) {
  const unit = useDistanceUnit();
  const g = probe ? probe.card.game : game!;
  const s = probe ? probe.series : leagueSeries(data).get(g.gameId);
  const trip = probe ? probe.trip : milesSincePrev(data, teamId, g);
  const props: Parameters<typeof GameCard>[0] = probe
    ? { ...probe.card, opp: probe.opp }
    : {
        watch: true,
        game: g,
        teamId,
        b2b: nights,
        tif,
        opponentB2B: opponentB2BTip(data, g, teamId),
        opp: opponentSituation(data, g, teamId),
        month: { fatigue: true, streak: teamStreak(data, g, teamId) },
        rematch: leagueRematches(data).get(g.gameId),
        now,
        timeZone,
        bothTeams: true,
        logos: true,
        scores: true,
        tvPill: true,
        size: 'compact',
      };
  return (
    <GameCard
      {...props}
      series={s}
      gameLink={gameLink}
      month={{
        ...props.month!,
        stretch: {
          day: (
            <span className="ck-daynum ck-srail-day" data-testid="zoom-day">
              {probe ? 'Wed, Dec 30' : <DayLink date={g.dateEt}>{zoomDayHead(g.dateEt)}</DayLink>}
            </span>
          ),
          bigDay: probe ? undefined : <BigDayLabel data={data} date={g.dateEt} />,
          run: run && <RunLabel kind={run.run.kind} text={runChip(run.run, run.index)} tip={runTip(run.run, run.index)} days={runTipDays(run.run, run.index)} games={runTipGames(run.run)} />,
          status: s && (
            <span className="ck-sc-line ck-sc-muted" data-testid="zoom-series" data-series={`${s.n}/${s.series.games.length}`}>
              {probe ? 'No games played yet' : seriesStatus(s.series, tri)}
            </span>
          ),
          trip: trip && (
            <span className="ck-sc-line" data-testid="zoom-miles" data-miles={trip.miles} title={`From the previous game, ${fmtDate(trip.from.dateEt, { weekday: 'short', month: 'short', day: 'numeric' })} (${trip.from.arenaCity ?? ''})`}>
              {trip.miles ? distanceText(trip.miles, unit) : 'Same arena'}
              <span className="ck-sc-muted"> since {tri(trip.from.homeTeam.teamId === teamId ? trip.from.awayTeam.teamId : trip.from.homeTeam.teamId)}</span>
            </span>
          ),
        },
      }}
    />
  );
}
