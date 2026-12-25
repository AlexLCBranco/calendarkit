// CK-102: the travel map's orientation, for someone who doesn't know US geography: the other NBA cities as faint dots
// with their team code, and the four US time zones' names along the top of the frame over the zones' light bands
// (map.css shades the states by zone). Both sit behind the legs; the map is never in a copied image.

import { homeArena } from '../data/geo';
import type { CalendarData } from '../data/model';
import { TEAMS } from '../data/teams';
import type { Zone } from '../data/zones';
import { MAP_W } from './basemap';
import { inMap, project } from './project';
import { natural, toPx, type View } from './view';

/** The faint city labels' font (map.css .ck-map-city). */
export const CITY_FONT = '600 10px sans-serif';

export interface CityDot {
  key: string;
  /** Map units. */
  x: number;
  y: number;
  /** "BOS"; two teams a few miles apart share a dot: "LAL LAC", "NYK BKN". */
  label: string;
}

/** Arenas closer than this (map units, ≈ 2.8 mi each) share a dot. */
const SAME_CITY = 12;

const cache = new WeakMap<CalendarData, CityDot[]>();
/** Every team's home arena (where most of its home games are) on the map, teams of one city on one dot. */
export function cityDots(data: CalendarData): CityDot[] {
  const hit = cache.get(data);
  if (hit) return hit;
  const out: CityDot[] = [];
  for (const t of TEAMS) {
    const a = homeArena(data, t.id);
    if (!a) continue;
    const p = project(a.lon, a.lat);
    if (!inMap(p)) continue;
    const near = out.find((d) => Math.hypot(d.x - p[0], d.y - p[1]) < SAME_CITY);
    if (near) near.label += ` ${t.tricode}`;
    else out.push({ key: `city:${t.tricode}`, x: p[0], y: p[1], label: t.tricode });
  }
  cache.set(data, out);
  return out;
}

/**
 * Where each zone runs, west → east, as longitudes (the state lines the shading follows, roughly: the Nevada / Idaho,
 * the Plains and the Lake Michigan / Georgia lines).
 */
const ZONE_LONS: readonly (readonly [Zone, number, number])[] = [
  ['PT', -125, -115.5],
  ['MT', -115.5, -102.5],
  ['CT', -102.5, -86.5],
  ['ET', -86.5, -67],
];
/** A zone's name shows only where this much (px) of it is in view. */
const MIN_PX = 26;

/** The latitude at map height `y` (map units) down the map's middle, kept within the lower 48's. */
function latAt(y: number): number {
  let [lo, hi] = [24.5, 49];
  for (let i = 0; i < 30; i++) {
    const mid = (lo + hi) / 2;
    if (project(-96, mid)[1] > y) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

/** The zones' names along the top of a box `w` px wide under view `v` (its centre `mid` px down): px x of each label's middle, those in view. */
export function zoneLabels(v: View, w: number, mid = natural(w) / 2): { zone: Zone; x: number }[] {
  const s = (w / MAP_W) * v.k;
  const top = v.cy - mid / s; // the frame's top edge, map units
  const lat = latAt(Math.max(0, top) + 20 / s);
  const out: { zone: Zone; x: number }[] = [];
  for (const [zone, west, east] of ZONE_LONS) {
    const a = Math.max(0, toPx(v, w, { x: project(west, lat)[0], y: 0 }).x);
    const b = Math.min(w, toPx(v, w, { x: project(east, lat)[0], y: 0 }).x);
    if (b - a >= MIN_PX) out.push({ zone, x: (a + b) / 2 });
  }
  return out;
}
