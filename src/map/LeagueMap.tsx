// The League List's map — where the day's games are played, beside the list (desktop). A static SVG outline
// bundled with the app (src/map/basemap.ts, its own chunk), one dot per game at the feed's arena, yellow when either team
// is on a back-to-back, labeled "AWAY @ HOME" and the city where there's room (shorter where there isn't, never
// overlapping). Hover a game (row or dot) to focus it, click to pin it: the travel view (TravelMap.tsx). Never in a
// copied image (outside the copied nodes, and data-capture-exclude).

import { useCallback, useMemo } from 'react';
import type { ScheduleGame } from '../shared/nba-schedule/parse';
import { leagueFatigue } from '../data/fatigue';
import type { CalendarData } from '../data/model';
import type { ValueStore } from '../components/valueStore';
import { gameLocation, type GameLocation } from './location';
import { B2BPinKey, FlightNote, LegendKeys, PlainPinKey, STRETCH_TEXT } from './LegendKeys';
import { fullTall, minTall, TravelMap, widthFor, useFocus, type DayDot } from './TravelMap';

export type MapGame = DayDot;

/** Dots closer than this (map units) are spread around their middle. */
const NEAR = 14;
/** How far (CSS px) spread dots move from their middle. */
const SPREAD = 7;

export function mapGames(data: CalendarData, games: readonly ScheduleGame[]): MapGame[] {
  const fatigue = leagueFatigue(data);
  const out: MapGame[] = games.map((game) => {
    const f = fatigue.get(game.gameId);
    const b2b = [game.awayTeam.teamId, game.homeTeam.teamId].some((t) => (f?.get(t)?.nights.length ?? 0) > 0);
    return { game, loc: gameLocation(game), b2b, dx: 0, dy: 0 };
  });
  // groups of placed dots within NEAR of each other: spread on a small circle
  const placed = out.filter((m) => m.loc.kind !== 'unknown') as (MapGame & { loc: Exclude<GameLocation, { kind: 'unknown' }> })[];
  const seen = new Set<MapGame>();
  for (const m of placed) {
    if (seen.has(m)) continue;
    const group = placed.filter((o) => !seen.has(o) && Math.hypot(o.loc.x - m.loc.x, o.loc.y - m.loc.y) < NEAR);
    group.forEach((o) => seen.add(o));
    if (group.length < 2) continue;
    group.sort((a, b) => a.loc.x - b.loc.x || a.game.gameId.localeCompare(b.game.gameId));
    group.forEach((o, i) => {
      const a = Math.PI + (2 * Math.PI * i) / group.length; // the first to the left
      o.dx = Math.round(Math.cos(a) * SPREAD * 10) / 10;
      o.dy = Math.round(Math.sin(a) * SPREAD * 10) / 10;
    });
  }
  return out;
}

export interface LeagueMapProps {
  data: CalendarData;
  /** The games the list shows (its day, the TV filter applied). */
  games: readonly ScheduleGame[];
  /** The room beside the list (CSS px): the map fills its height (mapSize), its key under it. */
  room: { width: number; height: number };
  /** The hovered game (MapHover.tsx), shared with the list. */
  hover: ValueStore<string>;
  /** The pinned game. */
  pin: ValueStore<string>;
  timeZone?: string;
  /** Today (local date). */
  today?: string;
}

/** Under the map: two lines of keys, four where they wrap (the map narrower than KEYS_FIT); and the slot's own top padding. */
const KEYS_H = 44;
const KEYS_FIT = 600;
const KEYS_WRAPPED_H = 100;
const SLOT_PAD = 4;
/** The tallest frame, as a share of its width: past it a narrow map would be mostly Canada and the sea. */
const MAX_TALL = 1.5;
/** The map is not made narrower than this for its panel's sake. */
const MIN_WIDTH = 280;

/** The map's width, its frame's height (as tall as the list, its key under it) and the key's height, in the room beside the list. */
export function mapSize(room: { width: number; height: number }): { width: number; tall: number; keys: number } {
  const keys = room.width < KEYS_FIT ? KEYS_WRAPPED_H : KEYS_H;
  const left = room.height - SLOT_PAD - keys - 6;
  // a short window: narrower, so the whole country still fits over a game's panel; never a stamp, though: the panel's last
  // lines are cut off before that
  const width = Math.max(widthFor(room.width, left), Math.min(MIN_WIDTH, room.width, widthFor(room.width, left, minTall)));
  return { width, tall: Math.floor(Math.min(left, Math.max(width * MAX_TALL, fullTall(width)))), keys };
}

export default function LeagueMap({ data, games, room, hover, pin, timeZone, today }: LeagueMapProps) {
  const { width, tall, keys } = mapSize(room);
  const items = useMemo(() => mapGames(data, games), [data, games]);
  const byId = useMemo(() => new Map(items.map((m) => [m.game.gameId, m.game])), [items]);
  const known = useCallback((id: string) => byId.has(id), [byId]);
  const focus = useFocus(hover, pin, known);
  const underlined = useMemo(() => games.some((g) => [...(leagueFatigue(data).get(g.gameId)?.values() ?? [])].some((f) => f.tif)), [data, games]);
  const on = items.filter((m) => m.loc.kind !== 'unknown');
  return (
    <TravelMap
      data={data}
      width={width}
      tall={tall}
      focus={focus.id ? byId.get(focus.id) : undefined}
      pinned={focus.pinned}
      zoom={focus.zoom}
      dots={items}
      timeZone={timeZone}
      today={today}
      testId="league-map"
      label="Where tonight's games are played"
      legendH={keys}
      legend={
        <>
          {focus.id ? <LegendKeys a="away" b="home" /> : !!items.length && <span className="ck-tv-hint">Hover a game for both teams' travel; click it to pin.</span>}
          {on.some((m) => m.b2b) && <B2BPinKey />}
          {on.some((m) => !m.b2b) && <PlainPinKey />}
          {focus.id && <FlightNote />}
          {underlined && (
            <span className="ck-map-key-list" data-testid="map-key-stretch">
              In the list: <span className="ck-fm-key-tif">BOS</span> {STRETCH_TEXT}
            </span>
          )}
        </>
      }
    />
  );
}
