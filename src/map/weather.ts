// CK-115: the travel maps' weather store. The first map opened with a game in focus asks Open-Meteo once for every
// arena with a game in range (src/data/weather.ts); the answer is kept for the visit (no refresh, no timer). No
// request while no map is open. A failed answer means no weather for the visit (never asked again).

import { useEffect, useSyncExternalStore } from 'react';
import type { CalendarData } from '../data/model';
import { weatherOf, weatherRequest, type GameWeather, type WeatherAnswer } from '../data/weather';

export interface MapWeather {
  get(): Map<string, GameWeather> | undefined;
  subscribe(fn: () => void): () => void;
  /** A map is open on `data`: ask once. */
  open(data: CalendarData): void;
}

export function createMapWeather(get: (url: string) => Promise<unknown> = (u) => fetch(u).then((r) => (r.ok ? r.json() : Promise.reject(new Error(`weather ${r.status}`)))), now: () => number = Date.now): MapWeather {
  let got: Map<string, GameWeather> | undefined;
  let asked = false;
  const subs = new Set<() => void>();
  return {
    get: () => got,
    subscribe(fn) {
      subs.add(fn);
      return () => subs.delete(fn);
    },
    open(data) {
      if (asked) return;
      const t = now();
      const ask = weatherRequest(data.games, t);
      if (!ask) return;
      asked = true;
      get(ask.url)
        .then((a) => {
          got = weatherOf(data.games, ask, a as WeatherAnswer, t);
          subs.forEach((f) => f());
        })
        .catch(() => undefined);
    },
  };
}

let live: MapWeather | undefined;
/** The page's one map-weather store. */
export const liveMapWeather = () => (live ??= createMapWeather());

const none = () => () => {};
/** The weather by game id, asking once when `open` (a map with a game in focus); undefined until it comes. */
export function useMapWeather(store: MapWeather | undefined, data: CalendarData, open: boolean) {
  useEffect(() => {
    if (open) store?.open(data);
  }, [store, data, open]);
  return useSyncExternalStore(store ? store.subscribe : none, () => store?.get());
}
