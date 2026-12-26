// CK-183: Options → "Temperature: °C / °F", under Distances, on every page: how temperatures are written (the Slate's cold
// mark, the maps' weather). The choice is remembered (src/slate/tempUnit.ts).

import { setTempUnit, useTempUnit } from '../slate/tempUnit';

export function TemperatureSwitch() {
  const unit = useTempUnit();
  return (
    <div className="ck-opt-row" role="radiogroup" aria-label="Temperature" title="How temperatures are written: the Slate's cold mark, the maps' weather">
      Temperature:
      {(['c', 'f'] as const).map((u) => (
        <label key={u} className="ck-check">
          <input type="radio" name="ck-temperature" aria-label={u === 'c' ? 'Celsius' : 'Fahrenheit'} checked={unit === u} onChange={() => setTempUnit(u)} /> {u === 'c' ? '°C' : '°F'}
        </label>
      ))}
    </div>
  );
}
