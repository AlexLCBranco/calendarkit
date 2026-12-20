// CK-101: the Slate page's right-hand panel, in the band the cards leave at the right (notes hidden: the cards keep their
// size and place, the grid stays at the left). Top: Spots, short — the Spots page's six count chips, each with its teams'
// codes under it (a chip with 0 greyed, no teams); a click on a chip outlines that chip's cards on the Slate, a second
// click clears; "All Spots ›" opens the Spots page on the same day. Under it: the night's map (src/map/SlateMap.tsx).
// The band decides what shows (slatePanelParts): under SLATE_PANEL_MIN nothing, under SLATE_PANEL_MAP_MIN no map, and the
// map is dropped when Spots and the map together are taller than the room. Site's Slate page only: not the gauntlet's
// widget (that uses the kit's SlateDay), never in a copied image (data-capture-exclude).

import { Suspense, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { lazyPart } from '../lazyPart';
import type { ScheduleGame } from '../shared/nba-schedule/parse';
import type { CalendarData } from '../data/model';
import { milesFlag, SPOT_FLAGS, spotCounts, spotRows, type SpotFlag } from '../data/spots';
import { useDistanceUnit } from './distance';

const SlateMap = lazyPart(() => import('../map/SlateMap'));

/** Narrower band than this (CSS px): no panel. */
export const SLATE_PANEL_MIN = 140;
/** Narrower band than this: Spots only, no map. */
export const SLATE_PANEL_MAP_MIN = 170;
/** Between the cards (or their scrollbar) and the panel. */
export const SLATE_PANEL_GAP = 10;
/** The map's key line under it (one or two lines of 11 px). */
const MAP_KEY_H = 34;
/** Between Spots and the map. */
const PART_GAP = 10;

/** What a band `band` px wide holds: nothing, Spots, or Spots and the map. */
export const slatePanelParts = (band: number): 0 | 1 | 2 => (band < SLATE_PANEL_MIN ? 0 : band < SLATE_PANEL_MAP_MIN ? 1 : 2);
/** The basemap's height : width (src/map/basemap.ts MAP_H / MAP_W, not imported: it would pull the outline into the main chunk). */
export const SLATE_MAP_RATIO = 641 / 1000;
/** The map's height at `width` px (with its key line). */
export const slateMapHeight = (width: number) => Math.ceil(width * SLATE_MAP_RATIO) + MAP_KEY_H;

export interface SlatePanelProps {
  data: CalendarData;
  games: readonly ScheduleGame[];
  /** The band's width (CSS px, from the cards' right edge to the page's). */
  band: number;
  /** The panel's own width (the band less the gap and the cards' scrollbar). */
  width: number;
  /** The height the panel may take (the cards' visible height from their first row). */
  room: number;
  /** The chip whose cards are outlined. */
  outline?: SpotFlag;
  onOutline: (flag: SpotFlag | undefined) => void;
  onAllSpots?: () => void;
  timeZone?: string;
}

export function SlatePanel({ data, games, band, width, room, outline, onOutline, onAllSpots, timeZone }: SlatePanelProps) {
  const unit = useDistanceUnit();
  const rows = useMemo(() => spotRows(data, games), [data, games]);
  const counts = spotCounts(rows);
  const spots = useRef<HTMLDivElement>(null);
  const [spotsH, setSpotsH] = useState(0);
  useLayoutEffect(() => {
    const el = spots.current;
    if (!el) return;
    const measure = () => setSpotsH(el.offsetHeight);
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const mapW = Math.floor(width);
  const map = slatePanelParts(band) === 2 && spotsH > 0 && spotsH + PART_GAP + slateMapHeight(mapW) <= room;
  return (
    <aside className="ck-slate-side" data-testid="slate-panel" data-capture-exclude="true" aria-label="Tonight's spots and map" style={{ width, maxHeight: room }} data-map={map ? '' : undefined}>
      <div className="ck-slate-side-spots" ref={spots}>
        <div className="ck-slate-side-head">
          <span>Spots</span>
          {onAllSpots && (
            <button type="button" className="ck-slate-side-all" data-testid="slate-panel-all" title="Open the Spots page on this day" onClick={onAllSpots}>
              All Spots ›
            </button>
          )}
        </div>
        <ul className="ck-slate-side-chips" role="group" aria-label="Outline these games">
          {SPOT_FLAGS.map((flag) => ({ ...flag, ...(flag.id === 'miles' ? milesFlag(unit) : {}) })).map((f) => {
            const teams = rows.filter((r) => r.flags.has(f.id)).map((r) => r.tricode);
            return (
              <li key={f.id} data-testid={`slate-panel-${f.id}`} data-count={counts[f.id]}>
                <button
                  type="button"
                  className={`ck-tool ck-spot-chip ck-spot-chip-${f.id}`}
                  aria-pressed={outline === f.id}
                  disabled={!counts[f.id] && outline !== f.id}
                  title={outline === f.id ? 'Clear the outline' : `${f.tip}: outline these games`}
                  onClick={() => onOutline(outline === f.id ? undefined : f.id)}
                >
                  {f.label} ({counts[f.id]})
                </button>
                {teams.length > 0 && <div className="ck-slate-side-teams">{teams.join(' ')}</div>}
              </li>
            );
          })}
        </ul>
      </div>
      {map && (
        <Suspense fallback={null}>
          <SlateMap data={data} games={games} width={mapW} timeZone={timeZone} />
        </Suspense>
      )}
    </aside>
  );
}
