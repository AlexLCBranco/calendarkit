// CK-102: travel distances written in miles or km. The numbers are worked out in miles (rounded) and converted when
// written, so a leg reads the same in both units wherever it shows (394 mi = 634 km). The chosen unit is a store in
// src/components/distance.ts (Options → Distances).

export type DistanceUnit = 'mi' | 'km';

export const KM_PER_MILE = 1.609344;

/** A distance given in miles, in `unit`: "394 mi" / "634 km". */
export function distanceText(miles: number, unit: DistanceUnit): string {
  const n = unit === 'km' ? Math.round(miles * KM_PER_MILE) : Math.round(miles);
  return `${n.toLocaleString('en-US')} ${unit}`;
}
