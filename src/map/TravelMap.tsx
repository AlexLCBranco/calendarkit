// The maps' shared travel view (League map and Team map). A focused game — hovered or pinned — shows, for both of
// its teams, the leg from the team's previous game to this one (solid) and from this one to its next game (dashed,
// faded), each in the team's colour with its straight-line miles printed on it, and the view zooms to fit those places.
// Under the map, one plain line per team (CK-172, travelLine.ts), then one block per team: last / this / next game with date, time, place, miles, rest and clock change.
// Zoom: a CSS transform on the stage (one composited move; `--k`, the zoom, transitions with it so dots, labels and line
// widths keep their screen size). Labels are placed once per focused game and width (view.ts), never overlapping.

import { atMark, neutralProps } from '../slate/matchupLink';
import { memo, useEffect, useMemo, useState, type CSSProperties, type ReactNode } from 'react';
import { rowDate } from '../components/TeamListView';
import { parseHover } from '../components/MapHover';
import { useValue, type ValueStore } from '../components/valueStore';
import { teamLabel, tipoff, type CalendarData } from '../data/model';
import { stretchMark } from '../data/scheduleTags';
import type { ScheduleGame } from '../shared/nba-schedule/parse';
import { TipTime } from '../slate/parts';
import { TeamLink } from '../slate/teamLink';
import { MAP_H, MAP_W } from './basemap';
import { arc, arcPoint, Basemap, pct } from './draw';
import { placeName, type GameLocation } from './location';
import { clockText, gameTravel, tzLabel, type GameTravel, type Leg, type TeamTravel } from './travel';
import { around, between, boxesAlong, boxOf, fitView, leaderTo, natural, overlap, owns, placeLabels, refitView, stageTransform, textWidth, toPx, WHOLE, type Block, type LabelAsk, type LabelSpot, type Rect, type View } from './view';
import { distanceText, useDistanceUnit, type DistanceUnit } from '../components/distance';
import type { TempUnit } from '../data/temperature';
import { useTempUnit } from '../slate/tempUnit';
import { CITY_FONT, cityDots, zoneLabels, type CityDot } from './orient';
import { legChange, marksOf, wxShort, wxTitle, wxWords, type GameWeather } from '../data/weather';
import { COLD_ATTRIBUTION, COLD_ATTRIBUTION_URL } from '../data/cold';
import { travelLine } from './travelLine';
import { liveMapWeather, useMapWeather, type MapWeather } from './weather';
import './map.css';

export type Placed = Exclude<GameLocation, { kind: 'unknown' }>;
export const placed = (l: GameLocation): l is Placed => l.kind !== 'unknown';
/** A team's colour: 'a' the first team (League map: away; Team map: the selected team), 'b' the other. */
export type TeamColor = 'a' | 'b';

/** Under the map: the panel's detailed lines, and the one-line legend. */
const DETAIL_H = 150;
/** CK-172: the plain lines above them: 13 px letters on 18 px lines, a team's block 5 px apart; as many lines as the longest one of a season needs at this width. */
const SAY_LINE = 18;
const SAY_GAP = 5;
const SAY_LONGEST = 1120;
/** The panel's height under a map `w` px wide (the same for every game: nothing moves when it fills). */
export const panelH = (w: number) => DETAIL_H + 2 * (SAY_GAP + SAY_LINE * Math.min(6, Math.max(1, Math.ceil(SAY_LONGEST / Math.max(1, w - 30)))));
export const LEGEND_H = 26;
/** The panel's own gap to the map (map.css .ck-tv-panel). */
const PANEL_GAP = 8;

/**
 * A frame `tall` px high (the League map: as high as the list), taller than the map at this width. A focused game's panel
 * takes the frame's lower end, so the map's part gets shorter and nothing below it moves. `h`: the height left to the map
 * then; `mid`: where the whole country's middle is drawn — the frame's, or higher where the panel would come over it, so
 * a dot under the pointer never moves nor goes under the panel.
 */
export function frameOf(w: number, tall?: number): { tall: number; h: number; mid: number; panel: number } {
  const nat = natural(w);
  if (!tall) return { tall: nat, h: nat, mid: nat / 2, panel: panelH(w) };
  // a short window: the whole country first, the panel gets the rest
  const panel = Math.min(panelH(w), Math.floor(tall - nat - PANEL_GAP));
  const h = tall - panel - PANEL_GAP;
  return { tall, h, panel, mid: Math.min(tall / 2, h - nat / 2) };
}
/** The lowest frame the whole country and the panel fit in; and with the panel's last lines cut off. */
export const fullTall = (w: number) => natural(w) + panelH(w) + PANEL_GAP;
export const minTall = (w: number) => natural(w) + DETAIL_H + PANEL_GAP;
/** The widest map, up to `max` px, that fits `room` px of height with its panel under it. */
export function widthFor(max: number, room: number, need = fullTall): number {
  let w = Math.max(0, Math.floor(max));
  while (w > 0 && need(w) > room) w--;
  return w;
}

/** How long the map keeps a game after the pointer leaves its row (no zoom-out flicker in the gaps between rows). */
const LINGER_MS = 140;

// ---------------------------------------------------------------- fonts (as map.css draws them)

let family: string | undefined;
const font = (weight: number, size: number) => `${weight} ${size}px ${(family ??= typeof document !== 'undefined' ? getComputedStyle(document.body).fontFamily || 'sans-serif' : 'sans-serif')}`;
/** A label line: its text, look and height. */
export interface LabelLine {
  text: string;
  color?: TeamColor;
  strong?: boolean;
  /** CK-115: the weather at that game's tip-off, after the text. */
  wx?: GameWeather;
}
const lineFont = (l: LabelLine) => (l.strong ? font(700, 14) : font(600, 12));
const lineH = (l: LabelLine) => (l.strong ? 17 : 15);
/** Size (px) of a label of these lines (map.css .ck-map-label: 2 px padding each side). */
export const labelSize = (lines: readonly LabelLine[], temp?: TempUnit) => ({ w: Math.ceil(Math.max(...lines.map((l) => textWidth(l.wx ? `${l.text} ${wxShort(l.wx, temp)}` : l.text, lineFont(l))))) + 4, h: lines.reduce((s, l) => s + lineH(l), 0) + 2 });
const distFont = () => font(800, 14);
const DIST_H = 22;

export const cityLabel = (l: Placed) => (l.kind === 'edge' ? `${l.arena.city} ${l.arrow}` : l.arena.city);
const placeKey = (l: Placed) => `${l.arena.arena}|${l.arena.city}`;

// ---------------------------------------------------------------- the focused game's points, lines and labels

interface FocusPoint {
  key: string;
  loc: Placed;
  isThis: boolean;
  /** The dot's colour: the team's, or none (white) when both teams' places meet here. */
  color?: TeamColor;
  lines: LabelLine[];
  /** The label drawn at this point: its lines and those of places merged into it (none: merged into another). */
  label?: LabelLine[];
}
interface FocusLine {
  key: string;
  color: TeamColor;
  kind: 'prev' | 'next';
  from: Placed;
  to: Placed;
  miles?: number;
  /** CK-115: the big weather change along the leg ("24° → −6°, snow"). */
  change?: string;
  /** Which way it bends (default: its team's side). */
  bend?: 'away' | 'home';
  /** CK-172: the other team's leg over the same stretch: drawn as one line in both colours, this one `dx`, `dy` px beside the middle. */
  pair?: { key: string; dx: number; dy: number };
}
/** Half the width of a travel line (px), and a hair: two of them side by side. */
const BESIDE = 2.4;

/** CK-172: two teams' legs over the same stretch become one line in both colours (the one the other way first: their arcs already lie on each other). */
function pairLines(lines: FocusLine[]) {
  const ends = (l: FocusLine) => [placeKey(l.from), placeKey(l.to)] as const;
  for (const same of [false, true])
    for (const a of lines) {
      if (a.color !== 'a' || a.pair) continue;
      const [f, t] = ends(a);
      const b = lines.find((l) => l.color === 'b' && !l.pair && ends(l).join() === (same ? [f, t] : [t, f]).join());
      const [dx, dy] = [a.to.x - a.from.x, a.to.y - a.from.y];
      if (!b || (!dx && !dy)) continue; // Paris and Manchester: one marker on the map's edge, no line
      if (same) b.bend = bendOf(a);
      const k = BESIDE / Math.hypot(dx, dy);
      a.pair = { key: b.key, dx: -dy * k, dy: dx * k };
      b.pair = { key: a.key, dx: dy * k, dy: -dx * k };
    }
}
export interface FocusLayout {
  view: View;
  /** Where (px down the frame) the view's centre is drawn. */
  mid: number;
  points: FocusPoint[];
  lines: FocusLine[];
  labels: Map<string, Rect>;
  /** The faint NBA cities' labels that fit (by CityDot key): only those drawn. */
  cityLabels: Map<string, Rect>;
}

function focusParts(tv: GameTravel, colorOf: (teamId: number) => TeamColor, w = Infinity, wx?: ReadonlyMap<string, GameWeather>, temp?: TempUnit): { points: FocusPoint[]; lines: FocusLine[] } {
  const here = tv.loc;
  if (!placed(here)) return { points: [], lines: [] };
  const g = tv.game;
  const self: FocusPoint = { key: placeKey(here), loc: here, isThis: true, lines: [{ text: cityLabel(here), strong: true, wx: wx?.get(g.gameId) }, { text: `${teamLabel(g.awayTeam)} @ ${teamLabel(g.homeTeam)}` }] };
  // CK-115: the games at each other place; one game (or several with the same weather): by the city's name, else by each team's line
  const gamesAt = new Map<FocusPoint, Map<LabelLine, string>>();
  const pts = new Map([[self.key, self]]);
  const lines: FocusLine[] = [];
  for (const t of tv.teams) {
    const c = colorOf(t.teamId);
    for (const kind of ['prev', 'next'] as const) {
      const leg = t[kind];
      if (!leg) continue;
      if (leg.stays) continue; // CK-102: no line per team and leg; one "already here" line below
      if (!placed(leg.loc)) continue;
      const k = placeKey(leg.loc);
      let p = pts.get(k);
      if (!p) pts.set(k, (p = { key: k, loc: leg.loc, isThis: false, color: c, lines: [{ text: cityLabel(leg.loc), strong: true }] }));
      else if (p.color !== c) p.color = undefined;
      const line: LabelLine = { text: `${t.team} ${kind === 'prev' ? 'last' : 'next'}`, color: c };
      p.lines.push(line);
      const at = gamesAt.get(p) ?? new Map<LabelLine, string>();
      gamesAt.set(p, at.set(line, leg.game.gameId));
      const [a, b] = kind === 'prev' ? [leg.game, g] : [g, leg.game];
      lines.push({ key: `${t.team}:${kind}`, color: c, kind, from: kind === 'prev' ? leg.loc : here, to: kind === 'prev' ? here : leg.loc, miles: leg.miles, change: legChange(wx?.get(a.gameId), wx?.get(b.gameId), temp) });
    }
  }
  for (const [p, at] of gamesAt) {
    const ws = [...new Set(at.values())].map((id) => wx?.get(id));
    const same = ws.every((x) => x && x.sky === ws[0]!.sky && Math.round(x.temp) === Math.round(ws[0]!.temp) && marksOf(x).join() === marksOf(ws[0]!).join());
    if (ws.length === 1 || same) p.lines[0]!.wx = ws[0];
    else for (const [line, id] of at) line.wx = wx?.get(id);
  }
  pairLines(lines);
  const already = alreadyHereText(tv);
  if (already) {
    // one line; two on a narrow map ("WAS and BOS already here" / "since Mon, Dec 14"), where one would run off it
    const two = labelSize([{ text: already }]).w > w * 0.45 ? /^(.*?) (since .*)$/.exec(already) : null;
    self.lines.push(...(two ? [{ text: two[1]! }, { text: two[2]! }] : [{ text: already }]));
  }
  return { points: [...pts.values()], lines };
}

/**
 * CK-102: the teams that didn't travel to this game (their last game was in this arena), in one line:
 * "WAS and BOS already here since Mon, Dec 14"; one team: "BOS already here since Sat, Dec 6"; two teams there since
 * different days: "BOS already here since Sat, Dec 6, WAS since Mon, Dec 14" (the longer stay first). None: undefined.
 */
export function alreadyHereText(tv: GameTravel): string | undefined {
  const here = tv.teams.filter((t) => t.hereSince);
  if (!here.length) return undefined;
  if (here.every((t) => t.hereSince === here[0]!.hereSince)) return `${here.map((t) => t.team).join(' and ')} already here since ${rowDate(here[0]!.hereSince!)}`;
  const [a, b] = [...here].sort((x, y) => x.hereSince!.localeCompare(y.hereSince!));
  return `${a!.team} already here since ${rowDate(a!.hereSince!)}, ${b!.team} since ${rowDate(b!.hereSince!)}`;
}

export const milesText = (m: number | undefined, unit: DistanceUnit = 'mi') => (m === undefined ? `? ${unit}` : distanceText(m, unit));
/** A leg's label: its miles, and the big weather change next to them (CK-115). */
const distText = (l: FocusLine, unit: DistanceUnit) => (l.change ? `${milesText(l.miles, unit)} · ${l.change}` : milesText(l.miles, unit));
/** The way a line bends (draw.tsx arc). */
export const bendOf = (l: Pick<FocusLine, 'color' | 'bend'>) => l.bend ?? (l.color === 'a' ? 'away' : 'home');
/** Where along a line its distance label may sit (share of the way), best first. */
const ALONG = [0.5, 0.44, 0.56, 0.38, 0.62, 0.32, 0.68, 0.26, 0.74, 0.2, 0.8, 0.15, 0.85];
/** …and how far beside it (px, either side), when nowhere on it is free. */
const SIDEWAYS = [0, 20, -20, 40, -40, 62, -62, 90, -90, 120, -120];
/** What standing that far beside its line costs a distance: past 40 px it belongs to nothing any more, so it rather crosses another line. */
const AWAY_COST = (o: number) => (Math.abs(o) <= 20 ? 0 : Math.abs(o) <= 40 ? 50 : Math.abs(o) * 5);
/** Places closer than this on screen share a label. */
const MERGE_PX = 30;

/** What standing further out costs a city's label, per distance tried: less than sitting on a line. */
const OUT_COST = [0, 40, 200];

export interface FocusOptions {
  /** Zoom to fit the game's places (else the whole map). */
  zoom?: boolean;
  unit?: DistanceUnit;
  /** The other NBA cities, drawn faint where there's room (CK-102). */
  cities?: readonly CityDot[];
  /** CK-115: the weather by game id. */
  wx?: ReadonlyMap<string, GameWeather>;
  /** How its temperatures are written (CK-183); default °C. */
  temp?: TempUnit;
  /** The frame's height (px), and where the whole country's middle is in it (frameOf); default: the map's own. */
  h?: number;
  mid?: number;
}

/** How bad a set of labels is, counted as placeLabels does: what each covers by its weight (another label is worst, then a dot, then a line), and how far off it stands. */
const badness = (labels: Map<string, LabelSpot>, blocked: readonly Block[]) => {
  const all = [...labels];
  let n = 0;
  all.forEach(([k, a], i) => {
    n += a.cost ?? 0;
    for (const [, b] of all.slice(i + 1)) n += overlap(a, b) * CITY_WEIGHT;
    for (const b of blocked) if (!owns(b, k)) n += overlap(a, b) * (b.weight ?? 1);
  });
  return n;
};
/** What a label pays per px² for covering a place's dot, and a travel line (CK-147). */
const DOT_WEIGHT = 20;
const LINE_WEIGHT = 4;
/** A line's boxes: this big (px; the line is 4), one every LINE_STEP. */
const LINE_BOX = 6;
const LINE_STEP = 7;

/** The travel lines as small boxes under `view`, each one's own distance label (and the one of the leg it shares its stretch with) allowed on it. */
export function lineBlocks(lines: readonly FocusLine[], px: (p: { x: number; y: number }) => { x: number; y: number }): Block[] {
  return lines.flatMap((l) => {
    const [a, b] = [px(l.from), px(l.to)];
    const n = Math.max(2, Math.ceil((Math.hypot(b.x - a.x, b.y - a.y) * 1.06) / LINE_STEP)); // the bend makes it a little longer
    const pts = Array.from({ length: n + 1 }, (_, i) => px(arcPoint(l.from, l.to, bendOf(l), i / n)));
    return boxesAlong(pts, LINE_BOX).map((r) => ({ ...r, weight: LINE_WEIGHT, owner: l.pair ? [`d:${l.key}`, `d:${l.pair.key}`] : `d:${l.key}` }));
  });
}

/** A label's weight: another one pays this per px² it would cover, so it goes somewhere else instead. */
const CITY_WEIGHT = 5000;

export function focusLayout(tv: GameTravel, colorOf: (teamId: number) => TeamColor, w: number, opts: boolean | FocusOptions = {}): FocusLayout {
  const o: FocusOptions = typeof opts === 'boolean' ? { zoom: opts } : opts;
  const { zoom = true, unit = 'mi', cities = [], wx, temp } = o;
  const { points, lines } = focusParts(tv, colorOf, w, wx, temp); // fresh objects: label is set below
  const h = o.h ?? natural(w);
  const mid = zoom && points.length ? h / 2 : (o.mid ?? h / 2);
  const bounds = { x: 2, y: 2, w: w - 4, h: h - 4 };
  const at = (view: View) => {
    const px = (p: { x: number; y: number }) => toPx(view, w, p, mid);
    const dots = points.map((p) => {
      const q = px(p.loc);
      const r = p.isThis ? 13 : 9; // the focused game's dot is bigger, with a ring
      return { x: q.x - r, y: q.y - r, w: 2 * r, h: 2 * r, weight: DOT_WEIGHT };
    });
    const blocked = [...dots, ...lineBlocks(lines, px)];
    // the places first (next to the dot, else a little further); places a few px apart on screen (Los Angeles /
    // Inglewood) share one label, on the first of them (the game's own first)
    const asks: LabelAsk[] = [];
    const done = new Set<FocusPoint>();
    for (const p of points) {
      p.label = undefined;
      if (done.has(p)) continue;
      const q = px(p.loc);
      const group = points.filter((o) => !done.has(o) && Math.hypot(px(o.loc).x - q.x, px(o.loc).y - q.y) < MERGE_PX);
      group.forEach((o) => done.add(o));
      p.label = group.flatMap((o) => o.lines);
      const s = labelSize(p.label, temp);
      asks.push({ key: `pt:${p.key}`, weight: CITY_WEIGHT, options: (p.isThis ? [16, 32, 52] : [12, 30, 52]).flatMap((r, i) => [...around(q, s.w, s.h, r), ...between(q, s.w, s.h, r)].map((b) => ({ ...b, variant: 0, cost: OUT_COST[i] }))), force: true });
    }
    // then the distances: on their line, moving along it off a city label (CK-102), else just beside it
    const dists: LabelAsk[] = [];
    for (const l of lines) {
      const tw = Math.ceil(textWidth(distText(l, unit), distFont())) + 14;
      const on = ALONG.map((t) => px(arcPoint(l.from, l.to, bendOf(l), t)));
      const a = px(l.from);
      const b = px(l.to);
      const len = Math.hypot(b.x - a.x, b.y - a.y);
      const [nx, ny] = len ? [-(b.y - a.y) / len, (b.x - a.x) / len] : [0, 1]; // no line (both on one edge marker): above or below
      const options = SIDEWAYS.flatMap((o) => on.map((q) => ({ x: q.x + nx * o - tw / 2, y: q.y + ny * o - DIST_H / 2, w: tw, h: DIST_H, variant: 0, cost: AWAY_COST(o) })));
      dists.push({ key: `d:${l.key}`, weight: CITY_WEIGHT, force: true, options });
    }
    // a crowded corner where a label still lands on another, a dot or a line: the distances first instead, the city labels
    // finding room around them (both orders keep every label; the better one wins)
    let labels = placeLabels([...asks, ...dists], blocked, bounds);
    const bad = badness(labels, blocked);
    if (bad) {
      const other = placeLabels([...dists, ...asks], blocked, bounds);
      if (badness(other, blocked) < bad) labels = other;
    }
    return { labels, content: boxOf([...dots, ...labels.values()]) };
  };
  let view = points.length && zoom ? fitView(points.map((p) => p.loc), w, undefined, h) : WHOLE;
  const first = at(view);
  let labels = first.labels;
  const content = first.content;
  // CK-102: fit again with the labels known, so the places and their labels fill the frame, centred
  if (points.length && zoom && content) {
    const next = refitView(view, w, points.map((p) => p.loc), content, undefined, h);
    if (Math.abs(next.k - view.k) > 0.01 || Math.hypot(next.cx - view.cx, next.cy - view.cy) > 0.5) {
      view = next;
      ({ labels } = at(view));
    }
  }
  // the other NBA cities, faint, only where nothing of the game's is (never forced)
  const taken = [...labels.values()];
  const px = (p: { x: number; y: number }) => toPx(view, w, p, mid);
  const near = points.map((p) => px(p.loc));
  const cityLabels = new Map<string, Rect & { variant: number }>();
  if (cities.length) {
    const blocked: Block[] = [...taken, ...near.map((q) => ({ x: q.x - 9, y: q.y - 9, w: 18, h: 18 })), ...lineBlocks(lines, px)];
    const asks: LabelAsk[] = [];
    for (const c of cities) {
      const q = px(c);
      if (q.x < 0 || q.y < 0 || q.x > w || q.y > h || near.some((n) => Math.hypot(n.x - q.x, n.y - q.y) < MERGE_PX)) continue;
      const tw = Math.ceil(textWidth(c.label, CITY_FONT)) + 4;
      asks.push({ key: c.key, options: around(q, tw, 13, 5).map((r) => ({ ...r, variant: 0 })) });
      blocked.push({ x: q.x - 3, y: q.y - 3, w: 6, h: 6 });
    }
    for (const [k, r] of placeLabels(asks, blocked, bounds)) cityLabels.set(k, r);
  }
  return { view, mid, points, lines, labels, cityLabels };
}

// ---------------------------------------------------------------- the day's dots (League map, nothing focused)

export interface DayDot {
  game: ScheduleGame;
  loc: GameLocation;
  b2b: boolean;
  /** Spread (px) for dots of one place. */
  dx: number;
  dy: number;
}

/** A day dot's label in its variants, longest first: "BOS @ HOU" + city, "BOS @ HOU", "HOU". */
export function dayLabelLines(d: DayDot & { loc: Placed }): LabelLine[][] {
  const m = `${teamLabel(d.game.awayTeam)} @ ${teamLabel(d.game.homeTeam)}`;
  return [[{ text: m, strong: true }, { text: cityLabel(d.loc) }], [{ text: m, strong: true }], [{ text: teamLabel(d.game.homeTeam), strong: true }]];
}

/** How far (px) from its dot a day label may stand in a crowded corner, a thin line back to the dot. */
const LEADER_AT = [20, 32, 46, 62];

/**
 * The day's labels with nothing focused: the longest variant that fits beside each dot; where neither "BOS @ HOU" does
 * (the Northeast), the same a little further out with a line to its dot; then "HOU"; none where nothing fits.
 */
export function dayLayout(dots: readonly DayDot[], w: number, frame: { tall: number; mid: number } = frameOf(w)): Map<string, LabelSpot> {
  const on = dots.filter((d) => placed(d.loc)) as (DayDot & { loc: Placed })[];
  const at = new Map(
    on.map((d) => {
      const q = toPx(WHOLE, w, d.loc, frame.mid);
      return [d.game.gameId, { x: q.x + d.dx, y: q.y + d.dy }];
    }),
  );
  const blocked = on.map((d) => {
    const q = at.get(d.game.gameId)!;
    return { x: q.x - 6, y: q.y - 6, w: 12, h: 12 };
  });
  // crowded places first: they have the fewest free spots
  const near = (d: DayDot) => on.filter((o) => Math.hypot(at.get(o.game.gameId)!.x - at.get(d.game.gameId)!.x, at.get(o.game.gameId)!.y - at.get(d.game.gameId)!.y) < 90).length;
  const crowd = new Map(on.map((d) => [d, near(d)]));
  const order = [...on].sort((a, b) => crowd.get(b)! - crowd.get(a)! || a.loc.x - b.loc.x || a.game.gameId.localeCompare(b.game.gameId));
  const asks = order.map((d) => ({
    key: d.game.gameId,
    options: dayLabelLines(d).flatMap((lines, variant) => {
      const s = labelSize(lines);
      const q = at.get(d.game.gameId)!;
      const beside: LabelSpot[] = around(q, s.w, s.h, 9).map((r) => ({ ...r, variant }));
      if (variant === 0) return beside;
      return [...beside, ...LEADER_AT.flatMap((r) => [...around(q, s.w, s.h, r), ...between(q, s.w, s.h, r)]).map((r) => ({ ...r, variant, leader: leaderTo(q, r) }))];
    }),
  }));
  // one label's place can leave none to the next dot: a few orders, the one that names the most games wins
  const bounds = { x: 2, y: 2, w: w - 4, h: frame.tall - 4 };
  const east = [...order.keys()].sort((a, b) => order[b]!.loc.x - order[a]!.loc.x);
  const north = [...order.keys()].sort((a, b) => order[a]!.loc.y - order[b]!.loc.y);
  let best = new Map<string, LabelSpot>();
  let bestScore = -1;
  for (const idx of [[...order.keys()], east, [...east].reverse(), north, [...north].reverse()]) {
    const got = placeLabels(idx.map((i) => asks[i]!), blocked, bounds);
    const score = [...got.values()].reduce((s, r) => s + [10, 9, 5][r.variant]! - (r.leader ? 1 : 0), 0);
    if (score > bestScore) [best, bestScore] = [got, score];
  }
  return best;
}

// ---------------------------------------------------------------- focus: hover (lingering), pin, default

/** The hover store's value ("list:<id>" / "map:<id>"), kept LINGER_MS after the pointer leaves (the next row's hover comes first). */
function useLingeringHover(hover: ValueStore<string>): string {
  const [id, setId] = useState(() => hover.get());
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const on = () => {
      const h = hover.get();
      clearTimeout(timer);
      if (h) setId(h);
      else timer = setTimeout(() => setId(''), LINGER_MS);
    };
    on();
    const off = hover.subscribe(on);
    return () => {
      off();
      clearTimeout(timer);
    };
  }, [hover]);
  return id;
}

/**
 * The focused game id: hovered, else pinned, else `fallback`; whether it is the pinned one; and whether the view zooms
 * to it — not for a dot hovered on the map (the zoom would move the dot from under the pointer before a click lands
 * on it): the lines and panel show at the view as it is, and a click (pin) zooms.
 */
export function useFocus(hover: ValueStore<string>, pin: ValueStore<string>, known: (id: string) => boolean, fallback?: string): { id?: string; pinned: boolean; zoom: boolean } {
  const hv = parseHover(useLingeringHover(hover));
  const h = hv && known(hv.id) ? hv.id : '';
  const p = useValue(pin);
  const id = h || (p && known(p) ? p : '') || fallback;
  const pinned = !!p && id === p;
  return { id, pinned, zoom: !h || hv!.from === 'list' || pinned };
}

// ---------------------------------------------------------------- drawing

export const anchor = (l: { x: number; y: number }, dx = 0, dy = 0): CSSProperties => ({ left: pct(l.x, MAP_W), top: pct(l.y, MAP_H), transform: dx || dy ? `scale(calc(1 / var(--k))) translate(${dx}px, ${dy}px)` : undefined });

/** How far (px) above the states the zones' names stand. */
const ZONE_UP = 10;
const leaderStyle = ({ from, to }: NonNullable<LabelSpot['leader']>, dot: { x: number; y: number }): CSSProperties => ({ left: from.x - dot.x, top: from.y - dot.y, width: Math.hypot(to.x - from.x, to.y - from.y), transform: `rotate(${Math.atan2(to.y - from.y, to.x - from.x)}rad)` });

export const Lines = ({ lines }: { lines: readonly LabelLine[] }) => (
  <>
    {lines.map((l, i) => (
      <div key={i} className={`${l.strong ? 'ck-ml-strong' : 'ck-ml'}${l.color ? ` ck-tc-${l.color}` : ''}`}>
        {l.text}
        {l.wx && (
          <>
            {' '}
            <WxText wx={l.wx} short />
          </>
        )}
      </div>
    ))}
  </>
);

/** CK-115: a game's weather, "−6° ❄" (map) or "−6° snow" (lines), marked strongly for snow, a storm, extreme cold or heat; feels-like in the hover. */
export function WxText({ wx, short = false }: { wx: GameWeather; short?: boolean }) {
  const m = marksOf(wx);
  const temp = useTempUnit();
  return (
    <span className={`ck-wx${m.length ? ` ck-wx-strong ck-wx-${m[0]}` : ''}`} data-wx={wx.sky} data-temp={Math.round(wx.temp)} data-marks={m.join(' ') || undefined} title={wxTitle(wx, temp)}>
      {short ? wxShort(wx, temp) : wxWords(wx, temp)}
    </span>
  );
}

/** The travel lines (SVG in map units; widths follow the zoom in map.css). */
const LegLines = memo(function LegLines({ lines }: { lines: readonly FocusLine[] }) {
  return (
    <svg className="ck-map-travel" viewBox={`0 0 ${MAP_W} ${MAP_H}`} aria-hidden="true" preserveAspectRatio="xMidYMid meet" data-testid="map-travel">
      <defs>
        {(['a', 'b'] as const).map((c) => (
          <marker key={c} id={`ck-tv-head-${c}`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="3.2" markerHeight="3.2" orient="auto">
            <path d="M0 0 L10 5 L0 10 z" className={`ck-tv-head ck-tc-${c}`} />
          </marker>
        ))}
      </defs>
      {lines.map((l) => (
        <path key={l.key} className={`ck-tv-line ck-tv-${l.kind} ck-tc-${l.color}`} d={arc(l.from, l.to, bendOf(l))} style={l.pair && ({ '--dx': l.pair.dx.toFixed(2), '--dy': l.pair.dy.toFixed(2) } as CSSProperties)} data-pair={l.pair?.key} markerEnd={`url(#ck-tv-head-${l.color})`} data-leg={l.key} data-from={l.from.arena.arena} data-to={l.to.arena.arena} data-miles={l.miles} />
      ))}
    </svg>
  );
});

export interface TravelMapProps {
  data: CalendarData;
  /** The map's width (px). */
  width: number;
  /** The frame's height (px) with nothing focused, taller than the map (frameOf): no panel then, `idle` is not shown. Default: the map's own height. */
  tall?: number;
  /** The focused game, if any. */
  focus?: ScheduleGame;
  pinned: boolean;
  /** Zoom to fit the focused game (else the whole map). */
  zoom?: boolean;
  /** The teams in colour order (a, b). Default: away, home. */
  first?: number;
  /** League map: the day's dots. */
  dots?: readonly DayDot[];
  timeZone?: string;
  /** Today: the plain lines say "tomorrow" for a game today. */
  today?: string;
  testId: string;
  label: string;
  legend: ReactNode;
  /** The legend's height (px). */
  legendH?: number;
  /** Shown in the panel with nothing focused. */
  idle?: ReactNode;
  /** CK-115: the weather store (default: the page's). */
  weather?: MapWeather;
}

export function TravelMap({ data, width, tall, focus, pinned, zoom = true, first, dots, timeZone, today, testId, label, legend, legendH = LEGEND_H, idle, weather = liveMapWeather() }: TravelMapProps) {
  const tv = useMemo(() => (focus ? gameTravel(data, focus) : undefined), [data, focus]);
  const wx = useMapWeather(weather, data, !!focus && width > 0);
  const unit = useDistanceUnit();
  const temp = useTempUnit();
  const cities = useMemo(() => cityDots(data), [data]);
  const colorOf = useMemo(() => {
    const a = first ?? focus?.awayTeam.teamId;
    return (id: number): TeamColor => (id === a ? 'a' : 'b');
  }, [first, focus]);
  const frame = useMemo(() => frameOf(width, tall), [width, tall]);
  const layout = useMemo(() => (tv && width > 0 ? focusLayout(tv, colorOf, width, { zoom, unit, cities, wx, temp, h: frame.h, mid: frame.mid }) : undefined), [tv, colorOf, width, zoom, unit, cities, wx, temp, frame]);
  const day = useMemo(() => (dots && width > 0 ? dayLayout(dots, width, frame) : undefined), [dots, width, frame]);
  const view = layout?.view ?? WHOLE;
  const mid = layout?.mid ?? frame.mid;
  const nat = natural(width);
  const focusId = focus?.gameId;
  // Team map: no day dots, so the focused game's own dot is drawn here (and is hoverable: it lights its row)
  const selfDot = !dots && layout?.points.find((p) => p.isThis);
  const px = (l: { x: number; y: number }) => toPx(view, width, l, mid);
  // px in the box → map units (the stage's anchors)
  const unitAt = (x: number, y: number) => ({ x: view.cx + (x - width / 2) / ((width / MAP_W) * view.k), y: view.cy + (y - mid) / ((width / MAP_W) * view.k) });
  const zones = width > 0 ? zoneLabels(view, width, mid) : [];
  // the zones' names just above the states, or at the frame's top when those run past it
  const zoneY = Math.max(0, px({ x: 0, y: 0 }).y - ZONE_UP);
  return (
    <aside className="ck-map" data-testid={testId} data-capture-exclude="true" aria-label={label} style={{ width }} data-focus={focusId} data-pinned={pinned ? '' : undefined}>
      <div className={`ck-map-box${focus ? ' ck-map-focused' : ''}`} style={{ height: tv ? frame.h : frame.tall, '--u': (MAP_W / Math.max(1, width)).toFixed(4) } as CSSProperties}>
        <div className="ck-map-stage" data-testid="map-stage" data-view={`${view.cx.toFixed(1)},${view.cy.toFixed(1)},${view.k}`} style={{ height: nat, transform: stageTransform(view, mid - nat / 2), '--k': view.k } as CSSProperties}>
          <Basemap />
          {zones.map((z) => (
            <div key={z.zone} className="ck-map-dot ck-map-orient" style={anchor(unitAt(z.x, zoneY))}>
              <span className="ck-map-zone" data-testid="map-zone" data-zone={z.zone}>
                {z.zone}
              </span>
            </div>
          ))}
          {layout &&
            cities.map((c) => {
              const r = layout.cityLabels.get(c.key);
              if (!r) return null;
              const q = px(c);
              return (
                <div key={c.key} className="ck-map-dot ck-map-orient" style={anchor(c)} data-city={c.label}>
                  <span className="ck-map-city-dot" aria-hidden="true" />
                  <span className="ck-map-label ck-map-city" style={{ left: r.x - q.x, top: r.y - q.y, width: r.w }}>
                    {c.label}
                  </span>
                </div>
              );
            })}
          {layout && <LegLines lines={layout.lines} />}
          {dots?.map((d) => {
            if (!placed(d.loc)) return null;
            const hot = d.game.gameId === focusId;
            const r = !focus ? day?.get(d.game.gameId) : undefined;
            const q = px(d.loc);
            return (
              <div
                key={d.game.gameId}
                className={`ck-map-dot${d.b2b ? ' ck-map-b2b' : ''}${d.loc.kind === 'edge' ? ' ck-map-edge' : ''}${hot ? ' ck-map-hot' : ''}${hot && pinned ? ' ck-map-pinned' : ''}`}
                style={anchor(d.loc, d.dx, d.dy)}
                data-map-game={d.game.gameId}
                data-kind={d.loc.kind}
                title={`${teamLabel(d.game.awayTeam)} @ ${teamLabel(d.game.homeTeam)} · ${d.loc.label}${d.loc.kind === 'edge' ? ' (off this map)' : ''}`}
              >
                {r?.leader && <span className="ck-map-leader" aria-hidden="true" style={leaderStyle(r.leader, { x: q.x + d.dx, y: q.y + d.dy })} />}
                <span className="ck-map-pin" aria-hidden="true" />
                {r && (
                  <span className="ck-map-label" data-variant={r.variant} style={{ left: r.x - q.x - d.dx, top: r.y - q.y - d.dy, width: r.w }}>
                    <Lines lines={dayLabelLines(d as DayDot & { loc: Placed })[r.variant]!} />
                  </span>
                )}
              </div>
            );
          })}
          {layout?.points.map((p) => {
            const r = layout.labels.get(`pt:${p.key}`);
            const q = px(p.loc);
            const self = p === selfDot;
            return (
              <div key={p.key} className={`ck-map-dot ck-tv-point${p.isThis ? ' ck-tv-this' : ''}${p.color ? ` ck-tc-${p.color}` : ''}${self && pinned ? ' ck-map-pinned' : ''}${self ? ' ck-map-hot' : ''}`} style={anchor(p.loc)} data-point={p.loc.arena.arena} data-map-game={self ? focusId : undefined}>
                {(!p.isThis || self) && <span className="ck-map-pin" aria-hidden="true" />}
                {r && (
                  <span className="ck-map-label" style={{ left: r.x - q.x, top: r.y - q.y, width: r.w }}>
                    <Lines lines={p.label ?? p.lines} />
                  </span>
                )}
              </div>
            );
          })}
          {layout?.lines.map((l) => {
            const r = layout.labels.get(`d:${l.key}`);
            if (!r) return null;
            const at = l.from; // the label's anchor: the line's start, offset to its place on the line
            const q = px(at);
            return (
              <div key={l.key} className="ck-map-dot ck-tv-dist-at" style={anchor(at)}>
                <span className={`ck-map-label ck-tv-dist ck-tv-dist-${l.kind} ck-tc-${l.color}`} style={{ left: r.x - q.x, top: r.y - q.y, width: r.w }} data-dist={l.key}>
                  {milesText(l.miles, unit)}
                  {l.change && (
                    <span className="ck-tv-change" data-testid="leg-change">
                      {' · '}
                      {l.change}
                    </span>
                  )}
                </span>
              </div>
            );
          })}
        </div>
        {/* CK-115: the weather's credit (as the cold mark's), in the map's corner while a game's weather shows */}
        {tv && wx && [tv.game, ...tv.teams.flatMap((t) => [t.prev?.game, t.next?.game])].some((x) => x && wx.has(x.gameId)) && (
          <a className="ck-wx-credit" data-testid="map-weather-credit" href={COLD_ATTRIBUTION_URL} target="_blank" rel="noopener noreferrer">
            {COLD_ATTRIBUTION}
          </a>
        )}
        {dots?.some((d) => !placed(d.loc)) && (
          <div className="ck-map-unknown" data-testid="map-unknown">
            {dots.filter((d) => !placed(d.loc)).map((d) => (
              <div key={d.game.gameId} className={d.game.gameId === focusId ? 'ck-map-hot' : undefined} data-map-game={d.game.gameId} data-kind="unknown">
                <TeamLink teamId={d.game.awayTeam.teamId}>{teamLabel(d.game.awayTeam)}</TeamLink> @ <TeamLink teamId={d.game.homeTeam.teamId}>{teamLabel(d.game.homeTeam)}</TeamLink>: location unknown ({d.loc.label})
              </div>
            ))}
          </div>
        )}
      </div>
      {(tv || !tall) && <TravelPanel tv={tv} colorOf={colorOf} first={first} pinned={pinned} timeZone={timeZone} today={today} idle={idle} unit={unit} wx={wx} height={frame.panel} />}
      <div className={`ck-map-legend${tall ? ' ck-map-legend-lines' : ''}`} data-testid="map-legend" style={{ height: legendH }}>
        {legend}
      </div>
    </aside>
  );
}

// ---------------------------------------------------------------- the panel

/** "Sun, Dec 20 20:00", the time with its full local date on hover. */
const When = ({ g, timeZone }: { g: ScheduleGame; timeZone?: string }) => (
  <>
    {rowDate(g.dateEt)} <TipTime tip={tipoff(g, timeZone)} />
  </>
);

/** "ORL @ BOS", away team first (CK-135), the opponent a team link. */
function Opp({ g, teamId }: { g: ScheduleGame; teamId: number }) {
  const away = g.awayTeam.teamId === teamId;
  const o = away ? g.homeTeam : g.awayTeam;
  const link = <TeamLink teamId={o.teamId}>{teamLabel(o)}</TeamLink>;
  return (
    <>
      {away ? teamLabel(g.awayTeam) : link} <span {...neutralProps(g.isNeutral)}>{atMark(g)}</span> {away ? link : teamLabel(g.homeTeam)}
    </>
  );
}

const restText = (n: number) => (n === 1 ? <span className="ck-tv-b2b">B2B</span> : n === 0 ? 'same day' : <><b>{n}</b> days rest</>);
const placeText = (l: GameLocation) => (placed(l) ? cityLabel(l) : 'location unknown');

/** CK-115: " · −6° snow" at a line's end; nothing without the weather. */
const WxEnd = ({ wx }: { wx?: GameWeather }) =>
  wx ? (
    <>
      {' · '}
      <WxText wx={wx} />
    </>
  ) : null;

function LegRow({ kind, t, timeZone, unit, wx }: { kind: 'prev' | 'next'; t: TeamTravel; timeZone?: string; unit: DistanceUnit; wx?: ReadonlyMap<string, GameWeather> }) {
  const leg: Leg | undefined = t[kind];
  const k = <span className="ck-tv-k">{kind === 'prev' ? 'last' : 'next'}</span>;
  if (!leg)
    return (
      <div className="ck-tv-row" data-leg={kind}>
        {k} none{kind === 'prev' ? ' (season opener)' : ''}
      </div>
    );
  return (
    <div className="ck-tv-row" data-leg={kind} data-rest={leg.rest} data-miles={leg.miles} data-tz={tzLabel(leg.tz)}>
      {k} <Opp g={leg.game} teamId={t.teamId} /> · <When g={leg.game} timeZone={timeZone} /> · {placeText(leg.loc)} → <b className="ck-tv-mi">{milesText(leg.miles, unit)}</b>
      {leg.stays ? ' (stayed)' : ''} · {restText(leg.rest)}
      {leg.tz ? ` · ${clockText(leg.tz)}` : ''}
      <WxEnd wx={wx?.get(leg.game.gameId)} />
    </div>
  );
}

function TravelPanel({ tv, colorOf, first, pinned, timeZone, today, idle, unit, wx, height }: { tv?: GameTravel; colorOf: (id: number) => TeamColor; first?: number; pinned: boolean; timeZone?: string; today?: string; idle?: ReactNode; unit: DistanceUnit; wx?: ReadonlyMap<string, GameWeather>; height: number }) {
  if (!tv)
    return (
      <div className="ck-tv-panel ck-tv-idle" data-testid="map-panel" style={{ height }}>
        {idle}
      </div>
    );
  const g = tv.game;
  const teams = first ? [...tv.teams].sort((a, b) => (a.teamId === first ? -1 : b.teamId === first ? 1 : 0)) : tv.teams;
  return (
    <div className="ck-tv-panel" data-testid="map-panel" style={{ height }}>
      {teams.map((t) => (
        <div key={t.teamId} className={`ck-tv-say ck-tc-${colorOf(t.teamId)}`} data-testid="travel-line" data-say={t.team}>
          <b className="ck-tv-tri">
            <TeamLink teamId={t.teamId}>{t.team}</TeamLink>
          </b>{' '}
          · {travelLine(tv, t, { unit, timeZone, today })}
        </div>
      ))}
      <div className="ck-tv-head">
        <b>
          <TeamLink teamId={g.awayTeam.teamId}>{teamLabel(g.awayTeam)}</TeamLink> @ <TeamLink teamId={g.homeTeam.teamId}>{teamLabel(g.homeTeam)}</TeamLink>
        </b>{' '}
        · <When g={g} timeZone={timeZone} /> · {placed(tv.loc) ? `${tv.loc.arena.arena}, ${placeName(tv.loc.arena)}${tv.loc.kind === 'edge' ? ' (off this map)' : ''}` : `location unknown (${tv.loc.label})`}
        {pinned && (
          <span className="ck-tv-pin" data-testid="map-pinned">
            pinned · Esc to unpin
          </span>
        )}
      </div>
      {teams.map((t) => (
        <div key={t.teamId} className={`ck-tv-team ck-tc-${colorOf(t.teamId)}`} data-team={t.team}>
          <div className="ck-tv-tri">
            <TeamLink teamId={t.teamId}>{t.team}</TeamLink>
          </div>
          <div className="ck-tv-rows">
            <LegRow kind="prev" t={t} timeZone={timeZone} unit={unit} wx={wx} />
            <div className="ck-tv-row" data-leg="this">
              <span className="ck-tv-k">this</span> <Opp g={g} teamId={t.teamId} /> · <When g={g} timeZone={timeZone} /> · {placeText(tv.loc)}
              {t.tif && <span className={`ck-fx-chip ck-tif-pos-${Math.min(3, t.tif.position)} ck-tv-chip`} {...stretchMark(t.tif)}>{t.tif.label}</span>}
              <WxEnd wx={wx?.get(g.gameId)} />
            </div>
            <LegRow kind="next" t={t} timeZone={timeZone} unit={unit} wx={wx} />
          </div>
        </div>
      ))}
    </div>
  );
}

