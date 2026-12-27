// CK-115: weather on the travel maps. Each game's temperature, feels-like and weather at tip-off from Open-Meteo (the
// cold mark's source, cold.ts: free, no key, CC BY 4.0, credit COLD_ATTRIBUTION), only for games from 2 days back to 14
// ahead (what Open-Meteo forecasts); outside that, nothing is asked and nothing is shown. One request for every arena
// with a game in that window (all at once); the pure parts here, the page's store in src/map/weather.ts.

import type { ScheduleGame } from '../shared/nba-schedule/parse';
import { COLD_FEELS_LIKE_C } from './cold';
import { arenaOf } from './geo';
import { addDays } from './model';
import { degrees, type TempUnit } from './temperature';

/** Hot: 35° or more (temperature, °C). */
export const HOT_C = 35;
/** A leg shows the change when the two ends differ by this many degrees (Claude chat's number). */
export const BIG_CHANGE_C = 15;

export type Sky = 'clear' | 'cloud' | 'rain' | 'snow' | 'storm';
export type WxMark = 'snow' | 'storm' | 'cold' | 'heat';

export interface GameWeather {
  /** °C at tip-off. */
  temp: number;
  /** Feels-like °C at tip-off. */
  feels: number;
  sky: Sky;
}

export const SKY_PICTURE: Record<Sky, string> = { clear: '☀', cloud: '☁', rain: '🌧', snow: '❄', storm: '⛈' };

/** WMO weather code (Open-Meteo's `weather_code`) → a picture. */
export function skyOf(code: number): Sky {
  if (code >= 95) return 'storm';
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'snow';
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) return 'rain';
  if (code >= 2) return 'cloud';
  return 'clear';
}

/** What is marked strongly: snow, a storm, feels-like at or below the cold mark's limit, 35° or more. */
export function marksOf(w: GameWeather): WxMark[] {
  const m: WxMark[] = [];
  if (w.sky === 'snow') m.push('snow');
  if (w.sky === 'storm') m.push('storm');
  if (w.feels <= COLD_FEELS_LIKE_C) m.push('cold');
  if (w.temp >= HOT_C) m.push('heat');
  return m;
}

/** "−6°", from °C; the texts below are in the unit asked for (CK-183), the rules always in °C. */
export const deg = (c: number, unit: TempUnit = 'c') => `${degrees(c, unit)}°`;
/** The map's text: "−6° ❄". */
export const wxShort = (w: GameWeather, unit?: TempUnit) => `${deg(w.temp, unit)} ${SKY_PICTURE[w.sky]}`;
/** The lines' text: "−6° snow". */
export const wxWords = (w: GameWeather, unit?: TempUnit) => `${deg(w.temp, unit)} ${w.sky}`;
/** The hover: "Feels like −12° · snow". */
export const wxTitle = (w: GameWeather, unit?: TempUnit) => `Feels like ${deg(w.feels, unit)} · ${w.sky}${marksOf(w).includes('cold') ? ' · very cold' : ''}${marksOf(w).includes('heat') ? ' · very hot' : ''}`;

const severe = (w: GameWeather) => w.sky === 'snow' || w.sky === 'storm';

/**
 * A leg's change from `from` (the earlier game) to `to`, when it is big: the temperatures differ by BIG_CHANGE_C or
 * more, or one end has snow or a storm and the other not. "24° → −6°, snow" (", snow" / ", storm" after each end that
 * has it). Undefined when either end is unknown or the change is small.
 */
export function legChange(from: GameWeather | undefined, to: GameWeather | undefined, unit?: TempUnit): string | undefined {
  if (!from || !to) return undefined;
  if (Math.abs(Math.round(from.temp) - Math.round(to.temp)) < BIG_CHANGE_C && severe(from) === severe(to)) return undefined;
  const end = (w: GameWeather) => `${deg(w.temp, unit)}${severe(w) ? `, ${w.sky}` : ''}`;
  return `${end(from)} → ${end(to)}`;
}

const etToday = (ms: number) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York' }).format(ms);
/** Dates Open-Meteo covers: from 2 days back to 14 ahead (ET). */
export const weatherInRange = (date: string, now: number) => inRange(now)(date);
/** The same check, the window worked out once (a season's games are checked in one go). */
const inRange = (now: number) => {
  const [from, to] = [addDays(etToday(now), -2), addDays(etToday(now), 14)];
  return (date: string) => date >= from && date <= to;
};

/** The games a request covers: in range, with a tip-off time and a known arena. */
const covered = (games: readonly ScheduleGame[], now: number) => {
  const ok = inRange(now);
  return games.flatMap((g) => {
    const a = g.startTimeUtc && ok(g.dateEt) ? arenaOf(g) : undefined;
    return a ? [{ g, a, key: `${a.lat.toFixed(4)},${a.lon.toFixed(4)}`, tip: Date.parse(g.startTimeUtc!) }] : [];
  });
};

export interface WeatherAsk {
  url: string;
  /** The places in the request's order ("lat,lon"). */
  places: string[];
}

/** One Open-Meteo request for every place with a game in range (hourly, UTC). Undefined when there is none. */
export function weatherRequest(games: readonly ScheduleGame[], now: number): WeatherAsk | undefined {
  const at = covered(games, now);
  if (!at.length) return undefined;
  const places = [...new Set(at.map((x) => x.key))];
  const dates = at.map((x) => x.g.dateEt).sort();
  const q = new URLSearchParams({
    latitude: places.map((p) => p.split(',')[0]).join(','),
    longitude: places.map((p) => p.split(',')[1]).join(','),
    hourly: 'temperature_2m,apparent_temperature,weather_code',
    timezone: 'GMT',
    start_date: dates[0]!,
    // a late tip-off is the next UTC day; never past the forecast's last day
    end_date: [addDays(dates.at(-1)!, 1), addDays(etToday(now), 15)].sort()[0]!,
  });
  return { url: `https://api.open-meteo.com/v1/forecast?${q}`, places };
}

type Hourly = { time?: string[]; temperature_2m?: (number | null)[]; apparent_temperature?: (number | null)[]; weather_code?: (number | null)[] };
export type WeatherAnswer = { hourly?: Hourly } | { hourly?: Hourly }[];

/** gameId → its weather at tip-off (the hour it starts in), for the games in range the answer covers. */
export function weatherOf(games: readonly ScheduleGame[], ask: WeatherAsk, answer: WeatherAnswer, now: number): Map<string, GameWeather> {
  const list = Array.isArray(answer) ? answer : [answer];
  const out = new Map<string, GameWeather>();
  for (const x of covered(games, now)) {
    const h = list[ask.places.indexOf(x.key)]?.hourly;
    if (!h?.time) continue;
    const hour = new Date(Math.floor(x.tip / 3_600_000) * 3_600_000).toISOString().slice(0, 13);
    const j = h.time.findIndex((t) => t.startsWith(hour));
    if (j < 0) continue;
    const [temp, feels, code] = [h.temperature_2m?.[j], h.apparent_temperature?.[j], h.weather_code?.[j]];
    if (typeof temp !== 'number' || typeof feels !== 'number' || typeof code !== 'number') continue;
    out.set(x.g.gameId, { temp, feels, sky: skyOf(code) });
  }
  return out;
}
