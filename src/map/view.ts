// The maps' view and label geometry, pure: zoom-to-fit (the part of the map shown: centre + zoom), map units ↔
// pixels in the box, text widths, and a greedy label placer that never lets two labels (or a label and a dot) overlap.

import { MAP_H, MAP_W } from './basemap';

export interface View {
  /** Centre of the shown part, map units. */
  cx: number;
  cy: number;
  /** Zoom: 1 = the whole map fills the box. */
  k: number;
}

export const WHOLE: View = { cx: MAP_W / 2, cy: MAP_H / 2, k: 1 };
/** The map's own height (px) at a width: the box's height unless a taller frame is asked for (the League map's). */
export const natural = (w: number) => (w * MAP_H) / MAP_W;
/** The most a view zooms in. */
export const MAX_ZOOM = 4;
/** The smallest stretch of map (units, ≈ 2.8 mi each) a view shows: a 0-mile game doesn't zoom into one city. */
export const MIN_SPAN = 170;

/** Zoom to fit `pts` (map units) in a box `w` × `h` px, with `pad` px left free around them (labels). */
export function fitView(pts: readonly { x: number; y: number }[], w: number, pad = { x: Math.min(110, w * 0.15), y: Math.min(46, w * 0.07) }, h = natural(w)): View {
  if (!pts.length || w <= 0) return WHOLE;
  const xs = pts.map((p) => p.x);
  const ys = pts.map((p) => p.y);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const span = Math.max(x1 - x0, MIN_SPAN);
  const spanY = Math.max(y1 - y0, (MIN_SPAN * MAP_H) / MAP_W);
  const s = w / MAP_W; // px per unit at k = 1
  const k = Math.max(1, Math.min(MAX_ZOOM, (w - 2 * pad.x) / (span * s), (h - 2 * pad.y) / (spanY * s)));
  // not zoomed: the whole map. Zoomed: centred on the places, even if a little sea or Canada shows (clamping to the map
  // would push a West Coast place against the box's edge, where its label has no room)
  if (k <= 1.001) return WHOLE;
  return { cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, k: Math.round(k * 1000) / 1000 };
}

/**
 * CK-102: the view again, now that the labels are known, so the places and everything drawn beside them (`content`: the
 * labels' and dots' box, px under `v`) fill the frame with `margin` px to spare, centred. Labels keep their screen size
 * whatever the zoom, so the points' span scales and the labels' overhang beyond it doesn't. Never past REFIT_MAX_ZOOM nor
 * closer than REFIT_MIN_SPAN; at or under 1, the whole map.
 */
export function refitView(v: View, w: number, pts: readonly { x: number; y: number }[], content: Rect, margin = 10, h = natural(w)): View {
  if (!pts.length || w <= 0) return v;
  const xs = pts.map((p) => p.x);
  const ys = pts.map((p) => p.y);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const a = toPx(v, w, { x: x0, y: y0 }, h / 2);
  const b = toPx(v, w, { x: x1, y: y1 }, h / 2);
  const over = { l: Math.max(0, a.x - content.x), r: Math.max(0, content.x + content.w - b.x), t: Math.max(0, a.y - content.y), b: Math.max(0, content.y + content.h - b.y) };
  const s = w / MAP_W;
  const kx = (w - 2 * margin - over.l - over.r) / (s * Math.max(x1 - x0, REFIT_MIN_SPAN));
  const ky = (h - 2 * margin - over.t - over.b) / (s * Math.max(y1 - y0, (REFIT_MIN_SPAN * MAP_H) / MAP_W));
  // labels too wide for a narrow frame: zooming out wouldn't make room (they keep their size), it would only shrink the
  // trip; so never much below the first fit
  const k = Math.max(Math.min(REFIT_MAX_ZOOM, kx, ky), v.k * REFIT_MIN_SHARE);
  if (!(k > 1.001)) return WHOLE;
  const S2 = s * k;
  return { cx: (x0 + x1) / 2 + (over.r - over.l) / (2 * S2), cy: (y0 + y1) / 2 + (over.b - over.t) / (2 * S2), k: Math.round(k * 1000) / 1000 };
}

/** The bounding box of some boxes. */
export const boxOf = (rs: readonly Rect[]): Rect | undefined => {
  if (!rs.length) return undefined;
  const x = Math.min(...rs.map((r) => r.x));
  const y = Math.min(...rs.map((r) => r.y));
  return { x, y, w: Math.max(...rs.map((r) => r.x + r.w)) - x, h: Math.max(...rs.map((r) => r.y + r.h)) - y };
};

/** The most the label-aware fit (refitView) zooms in: a short trip fills the frame. */
export const REFIT_MAX_ZOOM = 6;
/** …and the least it lets the places span (map units, ≈ 280 mi), so a short trip isn't blown up to one metro area. */
export const REFIT_MIN_SPAN = 100;

/** …and the least, as a share of the first fit's zoom. */
export const REFIT_MIN_SHARE = 0.85;

/**
 * The stage's CSS transform for a view (origin top left; % of the stage, which has the map's own shape, so it holds at
 * any width); `dy`: how far (px) below the stage's middle the view's centre is drawn, in a frame taller than the map.
 */
export const stageTransform = (v: View, dy = 0) => {
  const y = `${(50 - (v.k * v.cy * 100) / MAP_H).toFixed(3)}%`;
  return `translate(${(50 - (v.k * v.cx * 100) / MAP_W).toFixed(3)}%, ${dy ? `calc(${y} + ${dy.toFixed(2)}px)` : y}) scale(${v.k})`;
};

/** Map units → px in a box `w` px wide, under view `v`, whose centre is drawn `mid` px down the box. */
export function toPx(v: View, w: number, p: { x: number; y: number }, mid = natural(w) / 2): { x: number; y: number } {
  const s = (w / MAP_W) * v.k;
  return { x: (p.x - v.cx) * s + w / 2, y: (p.y - v.cy) * s + mid };
}

// ---------------------------------------------------------------- text widths

let ctx: CanvasRenderingContext2D | null | undefined;
const widths = new Map<string, number>();
/** Width (px) of `text` in `font` (a CSS font shorthand): measured once on a canvas; estimated where there's none (tests). */
export function textWidth(text: string, font: string): number {
  const key = `${font}|${text}`;
  const hit = widths.get(key);
  if (hit !== undefined) return hit;
  if (ctx === undefined) ctx = typeof navigator !== 'undefined' && !/jsdom/i.test(navigator.userAgent) && typeof document !== 'undefined' ? document.createElement('canvas').getContext('2d') : null;
  let w: number;
  if (ctx) {
    ctx.font = font;
    w = ctx.measureText(text).width;
  } else w = text.length * (parseFloat(/(\d+(\.\d+)?)px/.exec(font)?.[1] ?? '12') * 0.62);
  widths.set(key, w);
  return w;
}

// ---------------------------------------------------------------- label placement

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}
/** The area (px²) two boxes share. */
export const overlap = (a: Rect, b: Rect) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));

/** What a label sticking out of the frame costs: more than anything it could cover. */
const OUTSIDE = 1e9;
/** Something already drawn: a dot, a piece of a line. `weight`: what covering it costs, per px² (default 1); `owner`: the ask (or asks) that may sit on it. */
export type Block = Rect & { weight?: number; owner?: string | readonly string[] };
export const owns = (b: Block, key: string) => (typeof b.owner === 'string' ? b.owner === key : !!b.owner?.includes(key));

/** A place for a label: its box, which text it is (`variant`), the thin line back to its dot when it stands away from it, and what taking it costs by itself (never less than the options before it). */
export type LabelSpot = Rect & { variant: number; leader?: Leader; cost?: number };
export interface Leader {
  from: { x: number; y: number };
  to: { x: number; y: number };
  /** The line as small boxes: it covers nothing either, and nothing covers it. */
  boxes: Rect[];
}

export interface LabelAsk {
  key: string;
  /** Candidate boxes (px in the box), best first; one per variant and position. `variant` tells which text it is. */
  options: LabelSpot[];
  /** Must be shown even when every option overlaps (the least overlapping one is taken). */
  force?: boolean;
  /** How much covering this label costs a later forced one, per px² (default 1): a city label is dear (CK-102). */
  weight?: number;
}

/**
 * Greedy: each ask in order takes its first option that overlaps nothing placed (labels, `blocked` boxes such as dots)
 * and stays inside `bounds` (with a 2 px gap kept between labels). An ask with no free option is left out — or, `force`,
 * takes the least overlapping one.
 */
export function placeLabels(asks: readonly LabelAsk[], blocked: readonly Block[], bounds: Rect, gap = 2): Map<string, LabelSpot> {
  const taken: Block[] = [...blocked];
  const out = new Map<string, LabelSpot>();
  const inside = (r: Rect) => r.x >= bounds.x && r.y >= bounds.y && r.x + r.w <= bounds.x + bounds.w && r.y + r.h <= bounds.y + bounds.h;
  const grown = (r: Rect): Rect => ({ x: r.x - gap, y: r.y - gap, w: r.w + 2 * gap, h: r.h + 2 * gap });
  for (const a of asks) {
    let best: LabelSpot | undefined;
    let bestCost = Infinity;
    for (const o of a.options) {
      const g = grown(o);
      const own = (o.cost ?? 0) + (inside(o) ? 0 : OUTSIDE);
      let cost = own;
      for (const t of taken) {
        if (cost >= bestCost) break; // already no better than the best one
        if (t.owner && owns(t, a.key)) continue;
        cost += overlap(g, t) * (t.weight ?? 1);
        if (o.leader) for (const b of o.leader.boxes) cost += overlap(b, t) * (t.weight ?? 1);
      }
      if (cost < bestCost) [best, bestCost] = [o, cost];
      if (cost === own && own < OUTSIDE) break; // free: the ones after it are no better
    }
    if (!best || (bestCost > 0 && !a.force)) continue;
    out.set(a.key, best);
    taken.push(a.weight ? { ...best, weight: a.weight } : best, ...(best.leader?.boxes ?? []));
  }
  return out;
}

/** Boxes of a w × h label around a point (px), nearest first: right, left, above, below, then the four corners. */
export function around(p: { x: number; y: number }, w: number, h: number, r = 9): Rect[] {
  return [
    { x: p.x + r, y: p.y - h / 2, w, h },
    { x: p.x - r - w, y: p.y - h / 2, w, h },
    { x: p.x - w / 2, y: p.y - r - h, w, h },
    { x: p.x - w / 2, y: p.y + r, w, h },
    { x: p.x + r * 0.7, y: p.y - r * 0.7 - h, w, h },
    { x: p.x + r * 0.7, y: p.y + r * 0.7, w, h },
    { x: p.x - r * 0.7 - w, y: p.y - r * 0.7 - h, w, h },
    { x: p.x - r * 0.7 - w, y: p.y + r * 0.7, w, h },
  ];
}

/** More boxes at the same distance, between those of `around`: for a label whose first spots are all on a line. */
export function between(p: { x: number; y: number }, w: number, h: number, r = 9): Rect[] {
  return [
    { x: p.x + r, y: p.y - h * 0.85, w, h },
    { x: p.x + r, y: p.y - h * 0.15, w, h },
    { x: p.x - r - w, y: p.y - h * 0.85, w, h },
    { x: p.x - r - w, y: p.y - h * 0.15, w, h },
    { x: p.x - w * 0.2, y: p.y - r - h, w, h },
    { x: p.x - w * 0.8, y: p.y - r - h, w, h },
    { x: p.x - w * 0.2, y: p.y + r, w, h },
    { x: p.x - w * 0.8, y: p.y + r, w, h },
  ];
}

/** Small boxes (`size` px) along points closer together than that: a line as something labels keep off. */
export const boxesAlong = (pts: readonly { x: number; y: number }[], size: number): Rect[] => pts.map((q) => ({ x: q.x - size / 2, y: q.y - size / 2, w: size, h: size }));

/** The line from a dot (px, `r` its radius) to the nearest point of a box beside it. */
export function leaderTo(dot: { x: number; y: number }, box: Rect, r = 7): Leader {
  const to = { x: Math.min(Math.max(dot.x, box.x), box.x + box.w), y: Math.min(Math.max(dot.y, box.y), box.y + box.h) };
  const len = Math.hypot(to.x - dot.x, to.y - dot.y) || 1;
  const at = (d: number) => ({ x: dot.x + ((to.x - dot.x) * d) / len, y: dot.y + ((to.y - dot.y) * d) / len });
  const from = at(Math.min(r, len));
  const pts = [];
  for (let d = r + 4; d < len - 3; d += 5) pts.push(at(d));
  return { from, to, boxes: boxesAlong(pts, 7) };
}
