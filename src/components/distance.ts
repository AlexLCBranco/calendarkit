// CK-102 "Distances: miles / km" (Options): how every travel distance on the site is written — the maps, their table,
// the zoomed days' "miles since last game". Miles by default; the choice is remembered between visits. One store, so the
// views read the same value without passing it through every view. The numbers are worked out in miles (rounded) and
// converted when written, so a leg reads the same in both units wherever it shows (394 mi = 634 km).

import { createValueStore, useValue } from './valueStore';

export type DistanceUnit = 'mi' | 'km';

export const KM_PER_MILE = 1.609344;
const KEY = 'ck:distance:v1';

/** A distance given in miles, in `unit`: "394 mi" / "634 km". */
export function distanceText(miles: number, unit: DistanceUnit): string {
  const n = unit === 'km' ? Math.round(miles * KM_PER_MILE) : Math.round(miles);
  return `${n.toLocaleString('en-US')} ${unit}`;
}

function stored(): DistanceUnit {
  try {
    return localStorage.getItem(KEY) === 'km' ? 'km' : 'mi';
  } catch {
    return 'mi'; // storage blocked: the default
  }
}

export const distanceUnit = createValueStore<DistanceUnit>(stored());

export function setDistanceUnit(unit: DistanceUnit) {
  distanceUnit.set(unit);
  try {
    // only the choice that differs from the default is kept
    if (unit === 'km') localStorage.setItem(KEY, 'km');
    else localStorage.removeItem(KEY);
  } catch {
    // storage blocked: the switch still works for this visit
  }
}

export const useDistanceUnit = () => useValue(distanceUnit);
