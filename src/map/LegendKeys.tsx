// The travel maps' key: the line samples and colours, under the map (TravelMap's legend) and in the header's Key.
// Its own file, so the Key can draw it without loading the maps' chunk (its styles come with the map it explains).

import { useDistanceUnit } from '../components/distance';

/** The legend's line samples and colour keys. */
export function LegendKeys({ a, b }: { a: string; b: string }) {
  const unit = useDistanceUnit();
  return (
    <>
      <span className="ck-map-key ck-tc-a">
        <i className="ck-key-line" /> {a}
      </span>
      <span className="ck-map-key ck-tc-b">
        <i className="ck-key-line" /> {b}
      </span>
      <span className="ck-map-key">
        <i className="ck-key-line ck-key-solid" /> since last game
      </span>
      <span className="ck-map-key">
        <i className="ck-key-line ck-key-dashed" /> to next game
      </span>
      <span className="ck-map-note" data-testid="map-unit-note">{unit === 'km' ? 'straight-line km' : 'straight-line miles'}</span>
    </>
  );
}

/** The league map's yellow dot. */
export const B2BPinKey = () => (
  <span className="ck-map-key">
    <span className="ck-map-pin ck-map-key-b2b" aria-hidden="true" /> B2B
  </span>
);
