// CK-151: a week's or a cut stretch's route, under its cards: the places the team plays in, in order, from where its last
// game before was, one arrow per trip with its miles (the numbers the title's total adds up). It shares the travel map's
// outline, dots, arcs and label placer; its frame is low and wide, so unlike the lists' maps it can zoom out past the map's
// own width. Days in one arena have no trip: the whole country, the place marked. Never in a copy.

import { useMemo, type CSSProperties } from 'react';
import { distanceText, useDistanceUnit } from '../components/distance';
import { fmtDate } from '../components/widget';
import type { DistanceUnit } from '../data/distance';
import { teamGames, type CalendarData } from '../data/model';
import { TEAM_BY_ID } from '../data/teams';
import { legKey, placeKey as arenaKey } from '../data/trip';
import { milesSincePrev, zoomGames, type ZoomSpan } from '../data/zoom';
import type { ScheduleGame } from '../shared/nba-schedule/parse';
import { MAP_H, MAP_W } from './basemap';
import { arc, arcPoint, Basemap } from './draw';
import { gameLocation } from './location';
import { CITY_FONT, cityDots, zoneLabels, type CityDot } from './orient';
import { anchor, cityLabel, labelSize, Lines, lineBlocks, placed, type LabelLine, type Placed } from './TravelMap';
import { around, between, MAX_ZOOM, MIN_SPAN, natural, placeLabels, stageTransform, textWidth, toPx, type Block, type LabelAsk, type LabelSpot, type Rect, type View } from './view';

export interface RouteStop {
  key: string;
  loc: Placed;
  /** The stretch's games here; none: only where the team comes from. */
  games: ScheduleGame[];
  /** The game before the stretch, where the first trip starts. */
  last?: ScheduleGame;
}
export interface RouteLeg {
  key: string;
  from: Placed;
  to: Placed;
  miles?: number;
}

const placeKey = (l: Placed) => arenaKey(l.arena);

/** The stops (a place once, however often played in) and the trips between them, in order; a trip made twice is one line. */
export function stretchRoute(data: CalendarData, teamId: number, span: ZoomSpan): { stops: RouteStop[]; legs: RouteLeg[] } {
  const games = zoomGames(data, teamId, span);
  const stops = new Map<string, RouteStop>();
  const legs = new Map<string, RouteLeg>();
  const stop = (loc: Placed) => {
    const key = placeKey(loc);
    const hit = stops.get(key);
    if (hit) return hit;
    const s: RouteStop = { key, loc, games: [] };
    stops.set(key, s);
    return s;
  };
  const before = games[0] && teamGames(data, teamId).findLast((g) => g.dateEt < games[0]!.dateEt);
  let at = before && gameLocation(before);
  if (before && at && placed(at)) stop(at).last = before;
  for (const g of games) {
    const to = gameLocation(g);
    if (placed(to)) {
      stop(to).games.push(g);
      if (at && placed(at) && placeKey(at) !== placeKey(to)) {
        const key = legKey(at.arena, to.arena);
        if (!legs.has(key)) legs.set(key, { key, from: at, to, miles: milesSincePrev(data, teamId, g)?.miles });
      }
    }
    at = to; // a place the feed doesn't name breaks the line, never a guess
  }
  return { stops: [...stops.values()], legs: [...legs.values()] };
}

/** "Dec 14, 16, Jan 2"; more than four days: "5 games". */
export function stopDays(games: readonly ScheduleGame[]): string {
  if (games.length > 4) return `${games.length} games`;
  return games.map((g, i) => (i && games[i - 1]!.dateEt.slice(0, 7) === g.dateEt.slice(0, 7) ? String(Number(g.dateEt.slice(8))) : fmtDate(g.dateEt, { month: 'short', day: 'numeric' }))).join(', ');
}

const stopLines = (s: RouteStop): LabelLine[] => [
  { text: cityLabel(s.loc), strong: true },
  { text: s.games.length ? stopDays(s.games) : `from ${fmtDate(s.last!.dateEt, { month: 'short', day: 'numeric' })}` },
];

/** The view of the route in a `w` × `h` frame: the places with room for their labels; without a trip the whole country. */
export function routeView(pts: readonly { x: number; y: number }[], w: number, h: number): View {
  const whole = h / natural(w);
  if (pts.length < 2) return { cx: MAP_W / 2, cy: MAP_H / 2, k: whole };
  const xs = pts.map((p) => p.x);
  const ys = pts.map((p) => p.y);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const s = w / MAP_W;
  const k = Math.min(MAX_ZOOM, (w - 2 * Math.min(110, w * 0.15)) / (s * Math.max(x1 - x0, MIN_SPAN)), (h - 2 * Math.min(48, h * 0.2)) / (s * Math.max(y1 - y0, (MIN_SPAN * MAP_H) / MAP_W)));
  return { cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, k: Math.round(Math.max(k, whole * 0.8) * 1000) / 1000 };
}

/** How a route's labels read: a place's lines, a leg's distance (its font, height and side room, px). */
export interface RouteLook {
  lines: (s: RouteStop) => LabelLine[];
  distFont: string;
  distH: number;
  distPad: number;
  /** Places this close (px) share one label, the first one's. */
  merge: number;
}
const WIDE: RouteLook = { lines: stopLines, distFont: '800 14px sans-serif', distH: 22, distPad: 16, merge: 30 };
const ALONG = [0.5, 0.42, 0.58, 0.34, 0.66, 0.26, 0.74];
export const legText = (l: RouteLeg, unit: DistanceUnit) => (l.miles === undefined ? `? ${unit}` : distanceText(l.miles, unit));

export function routeLayout(route: { stops: RouteStop[]; legs: RouteLeg[] }, w: number, h: number, unit: DistanceUnit, cities: readonly CityDot[], look: RouteLook = WIDE) {
  const view = routeView(route.stops.map((s) => s.loc), w, h);
  const px = (p: { x: number; y: number }) => toPx(view, w, p, h / 2);
  const bounds = { x: 2, y: 2, w: w - 4, h: h - 4 };
  const lines = route.legs.map((l) => ({ ...l, color: 'a' as const, kind: 'prev' as const }));
  const blocked: Block[] = [...route.stops.map((s) => ({ x: px(s.loc).x - 9, y: px(s.loc).y - 9, w: 18, h: 18, weight: 20 })), ...lineBlocks(lines, px)];
  const asks: LabelAsk[] = [];
  const text = new Map<string, LabelLine[]>();
  const done = new Set<RouteStop>();
  for (const s of route.stops) {
    if (done.has(s)) continue;
    const q = px(s.loc);
    const group = route.stops.filter((o) => !done.has(o) && Math.hypot(px(o.loc).x - q.x, px(o.loc).y - q.y) < look.merge);
    group.forEach((o) => done.add(o));
    const t = group.flatMap(look.lines);
    text.set(s.key, t);
    const size = labelSize(t);
    asks.push({ key: s.key, force: true, weight: 5000, options: [12, 28, 46].flatMap((r, i) => [...around(q, size.w, size.h, r), ...between(q, size.w, size.h, r)].map((b) => ({ ...b, variant: 0, cost: [0, 40, 200][i] }))) });
  }
  for (const l of route.legs) {
    const tw = Math.ceil(textWidth(legText(l, unit), look.distFont)) + look.distPad;
    const [a, b] = [px(l.from), px(l.to)];
    const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    asks.push({
      key: `d:${l.key}`,
      force: true,
      weight: 5000,
      options: [0, 20, -20, 40, -40, 62, -62].flatMap((o) =>
        ALONG.map((t) => {
          const q = px(arcPoint(l.from, l.to, 'away', t));
          return { x: q.x - ((b.y - a.y) / len) * o - tw / 2, y: q.y + ((b.x - a.x) / len) * o - look.distH / 2, w: tw, h: look.distH, variant: 0, cost: Math.abs(o) * 2 };
        }),
      ),
    });
  }
  const labels = placeLabels(asks, blocked, bounds);
  // the other NBA cities, faint, only where nothing of the route is
  const taken: Rect[] = [...labels.values()];
  const near = route.stops.map((s) => px(s.loc));
  const cityAsks: LabelAsk[] = cities.flatMap((c) => {
    const q = px(c);
    if (q.x < 0 || q.y < 0 || q.x > w || q.y > h || near.some((n) => Math.hypot(n.x - q.x, n.y - q.y) < look.merge)) return [];
    return [{ key: c.key, options: around(q, Math.ceil(textWidth(c.label, CITY_FONT)) + 4, 13, 5).map((r) => ({ ...r, variant: 0 })) }];
  });
  const cityLabels: Map<string, LabelSpot> = placeLabels(cityAsks, [...blocked, ...taken], bounds);
  return { view, labels, text, cityLabels };
}

export interface StretchMapProps {
  data: CalendarData;
  teamId: number;
  span: ZoomSpan;
  /** The frame (px). */
  width: number;
  height: number;
  /** The leg lit from the words beside the map (its key), and the one pointed at here (CK-195). */
  lit?: string;
  onLit?: (leg: string | undefined) => void;
}

export default function StretchMap({ data, teamId, span, width, height, lit, onLit }: StretchMapProps) {
  const unit = useDistanceUnit();
  const cities = useMemo(() => cityDots(data), [data]);
  const route = useMemo(() => stretchRoute(data, teamId, span), [data, teamId, span]);
  const layout = useMemo(() => routeLayout(route, width, height, unit, cities), [route, width, height, unit, cities]);
  const { view, labels, text, cityLabels } = layout;
  const px = (p: { x: number; y: number }) => toPx(view, width, p, height / 2);
  const s = (width / MAP_W) * view.k;
  // the zones' names just above the states, or at the frame's top when those run past it
  const zoneY = Math.max(0, px({ x: 0, y: 0 }).y - 10);
  const label = (r: Rect, q: { x: number; y: number }): CSSProperties => ({ left: r.x - q.x, top: r.y - q.y, width: r.w });
  const tri = TEAM_BY_ID.get(teamId)?.tricode ?? 'Team';
  // a lit leg stands out by the others fading
  const litLeg = route.legs.some((l) => l.key === lit) ? lit : undefined;
  const litClass = (l: RouteLeg) => (litLeg === undefined ? '' : l.key === litLeg ? ' ck-route-lit' : ' ck-route-dim');
  const point = (l: RouteLeg) => (onLit ? { onPointerEnter: () => onLit(l.key), onPointerLeave: () => onLit(undefined) } : undefined);
  return (
    <aside className="ck-map" data-testid="stretch-map" data-legs={route.legs.length} aria-label={`${tri}'s route in these days`} style={{ width }}>
      <div className="ck-map-box ck-map-focused" style={{ height, '--u': (MAP_W / Math.max(1, width)).toFixed(4) } as CSSProperties}>
        <div className="ck-map-stage" style={{ height: natural(width), transform: stageTransform(view, height / 2 - natural(width) / 2), '--k': view.k } as CSSProperties}>
          <Basemap />
          {zoneLabels(view, width, height / 2).map((z) => (
            <div key={z.zone} className="ck-map-dot ck-map-orient" style={anchor({ x: view.cx + (z.x - width / 2) / s, y: view.cy + (zoneY - height / 2) / s })}>
              <span className="ck-map-zone">{z.zone}</span>
            </div>
          ))}
          {cities.map((c) => {
            const r = cityLabels.get(c.key);
            return (
              r && (
                <div key={c.key} className="ck-map-dot ck-map-orient" style={anchor(c)}>
                  <span className="ck-map-city-dot" aria-hidden="true" />
                  <span className="ck-map-label ck-map-city" style={label(r, px(c))}>
                    {c.label}
                  </span>
                </div>
              )
            );
          })}
          <svg className="ck-map-travel" viewBox={`0 0 ${MAP_W} ${MAP_H}`} aria-hidden="true" preserveAspectRatio="xMidYMid meet">
            <defs>
              <marker id="ck-route-head" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="3.2" markerHeight="3.2" orient="auto">
                <path d="M0 0 L10 5 L0 10 z" className="ck-tv-head ck-tc-a" />
              </marker>
            </defs>
            {route.legs.map((l) => (
              <path key={l.key} className={`ck-tv-line ck-tc-a${litClass(l)}`} d={arc(l.from, l.to, 'away')} markerEnd="url(#ck-route-head)" data-testid="route-leg" data-from={l.from.arena.city} data-to={l.to.arena.city} data-miles={l.miles} data-leg={l.key} data-lit={l.key === litLeg || undefined} />
            ))}
            {/* wide unseen lines to point at */}
            {onLit && route.legs.map((l) => <path key={l.key} className="ck-route-hit" d={arc(l.from, l.to, 'away')} data-testid="route-hit" data-leg={l.key} {...point(l)} />)}
          </svg>
          {route.stops.map((st) => {
            const r = labels.get(st.key);
            return (
              <div key={st.key} className={`ck-map-dot ck-tv-point${st.games.length ? ' ck-tc-a' : ''}`} style={anchor(st.loc)} data-testid="route-stop" data-city={st.loc.arena.city} data-games={st.games.length}>
                <span className="ck-map-pin" aria-hidden="true" />
                {r && (
                  <span className="ck-map-label" style={label(r, px(st.loc))}>
                    <Lines lines={text.get(st.key)!} />
                  </span>
                )}
              </div>
            );
          })}
          {route.legs.map((l) => {
            const r = labels.get(`d:${l.key}`);
            return (
              r && (
                <div key={l.key} className="ck-map-dot ck-tv-dist-at" style={anchor(l.from)}>
                  <span className={`ck-map-label ck-tv-dist ck-tc-a${onLit ? ' ck-route-point' : ''}${litClass(l)}`} {...point(l)} data-testid="route-miles" style={label(r, px(l.from))}>
                    {legText(l, unit)}
                  </span>
                </div>
              )
            );
          })}
        </div>
      </div>
    </aside>
  );
}
