// CK-195: the route map of a stretch with "The trip" beside it: the same trips in words, in the empty room at its left.
// Pointing at a line lights its leg on the map, pointing at a leg lights its lines. The map keeps its size and, where
// both sides have the room, its place in the middle; a window too narrow for the two puts the words under it.

import { useMemo, useState } from 'react';
import { useDistanceUnit } from '../components/distance';
import type { CalendarData } from '../data/model';
import { tripLines } from '../data/trip';
import type { ZoomSpan } from '../data/zoom';
import StretchMap from './StretchMap';

/** The least width (px) the words read well in, and the gap to the map. */
export const TRIP_MIN = 300;
export const TRIP_GAP = 24;

/** Where the words go for a map `map` px wide in a page of `page` px. */
export const tripPlace = (page: number, map: number): 'middle' | 'beside' | 'under' => ((page - map) / 2 >= TRIP_MIN + TRIP_GAP ? 'middle' : page - map >= TRIP_MIN + TRIP_GAP ? 'beside' : 'under');

export interface StretchTripProps {
  data: CalendarData;
  teamId: number;
  span: ZoomSpan;
  /** The page's width and the map's frame (px). */
  page: number;
  width: number;
  height: number;
}

export default function StretchTrip({ data, teamId, span, page, width, height }: StretchTripProps) {
  const unit = useDistanceUnit();
  const lines = useMemo(() => tripLines(data, teamId, span, unit), [data, teamId, span, unit]);
  const [lit, setLit] = useState<string>();
  const place = tripPlace(page, width);
  return (
    <div className="ck-trip" data-place={place}>
      <section className="ck-trip-words" aria-label="The trip" data-testid="trip" style={place === 'under' ? { width } : { maxHeight: height }}>
        <h3 className="ck-trip-title">The trip</h3>
        <ol>
          {lines.map((l, i) => (
            <li key={i} className={l.when ? undefined : 'ck-trip-total'} data-testid={l.when ? 'trip-line' : 'trip-total'} data-leg={l.leg} data-lit={(!!l.leg && l.leg === lit) || undefined} onPointerEnter={l.leg ? () => setLit(l.leg) : undefined} onPointerLeave={l.leg ? () => setLit(undefined) : undefined}>
              {l.when && <b>{l.when}: </b>}
              {/* a distance never breaks from its unit */}
              {l.text.replace(/(\d) (mi|km)\b/g, '$1\u00a0$2')}
            </li>
          ))}
        </ol>
      </section>
      <StretchMap data={data} teamId={teamId} span={span} width={width} height={height} lit={lit} onLit={setLit} />
    </div>
  );
}
