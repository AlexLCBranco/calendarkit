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

/** CK-172: the plain lines' "about 2 h" is worked out from the miles. */
export const FlightNote = () => (
  <span className="ck-map-note" data-testid="map-flight-note">
    flight times are estimates
  </span>
);

/** The league map's grey dot: neither team is on a back-to-back. */
export const PlainPinKey = () => (
  <span className="ck-map-key" data-testid="map-key-plain">
    <span className="ck-map-pin" aria-hidden="true" /> no B2B
  </span>
);

/** The list's purple underline (CK-146: explained on the page, by the map's key). */
export const STRETCH_TEXT = 'in a packed stretch: 3 games in 4 days, 4 in 6, 6 in 9 or 7 in 11';

/** The league map's yellow dot. */
export const B2BPinKey = () => (
  <span className="ck-map-key" data-testid="map-key-b2b">
    <span className="ck-map-pin ck-map-key-b2b" aria-hidden="true" /> B2B
  </span>
);
