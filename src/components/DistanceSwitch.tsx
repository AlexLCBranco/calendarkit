// CK-102: Options → "Distances: miles / km", on every page: how travel distances are written everywhere (the maps and
// their table, the zoomed days, Spots). The choice is remembered (distance.ts).

import { setDistanceUnit, useDistanceUnit } from './distance';

export function DistanceSwitch() {
  const unit = useDistanceUnit();
  return (
    <div className="ck-opt-row" role="radiogroup" aria-label="Distances" title="How travel distances are written: the maps and their table, the zoomed days, Spots">
      Distances:
      {(['mi', 'km'] as const).map((u) => (
        <label key={u} className="ck-check">
          <input type="radio" name="ck-distance" aria-label={u === 'mi' ? 'miles' : 'km'} checked={unit === u} onChange={() => setDistanceUnit(u)} /> {u === 'mi' ? 'miles' : 'km'}
        </label>
      ))}
    </div>
  );
}
