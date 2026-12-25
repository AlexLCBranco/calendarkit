// CK-168 (private site only, parts.tsx): the small map in a Road trip's pop-up, under its day squares: the route the
// stretch's map draws (StretchMap), with the tricode of the team played at each place, the miles on every leg, the game
// the pop-up was opened from ringed like its square. The pop-up is on screen first, with this frame empty; the map is
// drawn into it right after, at the size the pop-up could give it.

import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { useDistanceUnit } from '../components/distance';
import type { CalendarData } from '../data/model';
import { TEAM_BY_ID } from '../data/teams';
import type { ZoomSpan } from '../data/zoom';
import { MAP_H, MAP_W } from './basemap';
import { arc, Basemap } from './draw';
import { legText, routeLayout, stretchRoute, type RouteLook, type RouteStop } from './StretchMap';
import { anchor, cityLabel } from './TravelMap';
import { natural, stageTransform, toPx, type Rect } from './view';
import './run-map.css';

/** A place's tricode(s): the home team of the games there; on neutral ground its city. */
export function stopCodes(s: RouteStop): string[] {
  const games = s.games.length ? s.games : [s.last!];
  return [...new Set(games.map((g) => (!g.isNeutral && g.homeTeam.teamTricode) || cityLabel(s.loc)))];
}
const LOOK: RouteLook = { lines: (s) => stopCodes(s).map((text) => ({ text, strong: true })), distFont: '800 11px sans-serif', distH: 17, distPad: 10, merge: 9 };

export interface RunMapProps {
  data: CalendarData;
  teamId: number;
  /** The run's first and last game. */
  span: ZoomSpan;
  /** The date of the game the pop-up was opened from. */
  at: string;
}

export default function RunMap({ data, teamId, span: { from, to }, at }: RunMapProps) {
  const unit = useDistanceUnit();
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<{ w: number; h: number }>();
  // the frame's size as the pop-up gave it: once it is placed, and again when a scroll leaves it less room
  useEffect(() => {
    const el = box.current!;
    const seen = new ResizeObserver(() => {
      if (el.clientWidth && el.clientHeight) setSize({ w: el.clientWidth, h: el.clientHeight });
    });
    seen.observe(el);
    return () => seen.disconnect();
  }, []);
  const route = useMemo(() => stretchRoute(data, teamId, { from, to }), [data, teamId, from, to]);
  const layout = useMemo(() => size && routeLayout(route, size.w, size.h, unit, [], LOOK), [route, size, unit]);
  // two places on one spot (New York and Brooklyn) share a label: only the opened game's line of it is yellow
  const opened = route.stops.filter((s) => s.games.some((g) => g.dateEt === at)).flatMap(stopCodes);
  return (
    <div ref={box} className="ck-map ck-map-box ck-run-map" data-testid="run-map" data-legs={route.legs.length} role="img" aria-label={`${TEAM_BY_ID.get(teamId)?.tricode ?? 'Team'}'s route: ${route.legs.map((l) => `${l.from.arena.city} to ${l.to.arena.city} ${legText(l, unit)}`).join(', ')}`} style={{ height: '100%', '--u': size && (MAP_W / size.w).toFixed(4) } as CSSProperties}>
      {size && layout && (
        <div className="ck-map-stage" style={{ height: natural(size.w), transform: stageTransform(layout.view, size.h / 2 - natural(size.w) / 2), '--k': layout.view.k } as CSSProperties}>
          <Basemap />
          <svg className="ck-map-travel" viewBox={`0 0 ${MAP_W} ${MAP_H}`} aria-hidden="true" preserveAspectRatio="xMidYMid meet">
            <defs>
              <marker id="ck-run-head" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="4" markerHeight="4" orient="auto">
                <path d="M0 0 L10 5 L0 10 z" className="ck-tv-head ck-tc-a" />
              </marker>
            </defs>
            {route.legs.map((l) => (
              <path key={l.key} className="ck-tv-line ck-tc-a" d={arc(l.from, l.to, 'away')} markerEnd="url(#ck-run-head)" data-testid="run-leg" data-from={l.from.arena.city} data-to={l.to.arena.city} data-miles={l.miles} />
            ))}
          </svg>
          {route.stops.map((s) => {
            const r = layout.labels.get(s.key);
            const here = s.games.some((g) => g.dateEt === at);
            return (
              <div key={s.key} className={`ck-map-dot ck-tv-point${s.games.length ? ' ck-tc-a' : ' ck-run-start'}${here ? ' ck-run-here' : ''}`} style={anchor(s.loc)} data-testid="run-stop" data-city={s.loc.arena.city} data-games={s.games.length} data-here={here || undefined}>
                <span className="ck-map-pin" aria-hidden="true" />
                {r && (
                  <span className="ck-map-label" style={place(r, toPx(layout.view, size.w, s.loc, size.h / 2))}>
                    {layout.text.get(s.key)!.map(({ text }) => (
                      <span key={text} className="ck-ml-strong" data-opened={opened.includes(text) || undefined}>
                        {text}
                      </span>
                    ))}
                  </span>
                )}
              </div>
            );
          })}
          {route.legs.map((l) => {
            const r = layout.labels.get(`d:${l.key}`);
            return (
              r && (
                <div key={l.key} className="ck-map-dot ck-tv-dist-at" style={anchor(l.from)}>
                  <span className="ck-map-label ck-tv-dist ck-tc-a" data-testid="run-miles" style={place(r, toPx(layout.view, size.w, l.from, size.h / 2))}>
                    {legText(l, unit)}
                  </span>
                </div>
              )
            );
          })}
        </div>
      )}
    </div>
  );
}

const place = (r: Rect, q: { x: number; y: number }): CSSProperties => ({ left: r.x - q.x, top: r.y - q.y, width: r.w });
