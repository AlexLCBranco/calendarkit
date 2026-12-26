// CK-183: temperatures written in Celsius or Fahrenheit. They are kept, compared and marked in °C everywhere (cold.ts,
// weather.ts) and converted only when written. The chosen unit is a store in src/slate/tempUnit.ts (Options → Temperature).

export type TempUnit = 'c' | 'f';

/** Whole degrees in `unit` from °C, with a real minus sign: "−14", "7". */
export function degrees(c: number, unit: TempUnit = 'c'): string {
  const n = Math.round(unit === 'f' ? (c * 9) / 5 + 32 : c);
  return `${n < 0 ? '−' : ''}${Math.abs(n)}`;
}
