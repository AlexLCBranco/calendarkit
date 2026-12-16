// CK-102 "Distances: miles / km" (Options, every page): how every travel distance on the site is written — the maps
// and their table, the zoomed days' "miles since last game", Spots. Miles by default; the choice is remembered between
// visits. One store, so the views read the same value without passing it through every view.

import type { DistanceUnit } from '../data/distance';
import { createValueStore, useValue } from './valueStore';

export { distanceText, KM_PER_MILE, type DistanceUnit } from '../data/distance';

const KEY = 'ck:distance:v1';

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
