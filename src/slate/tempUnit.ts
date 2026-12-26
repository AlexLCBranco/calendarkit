// CK-183 "Temperature: °C / °F" (Options, every page): how every temperature is written — the Slate's cold mark and the
// travel maps' weather. °C by default; the choice is remembered between visits, as Distances is. In the Slate's part,
// not in the app shell, because the cold mark is.

import { useSyncExternalStore } from 'react';
import type { TempUnit } from '../data/temperature';

const KEY = 'ck:temperature:v1';

function stored(): TempUnit {
  try {
    return localStorage.getItem(KEY) === 'f' ? 'f' : 'c';
  } catch {
    return 'c'; // storage blocked: the default
  }
}

let unit = stored();
const listeners = new Set<() => void>();
const get = () => unit;
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => void listeners.delete(fn);
};

export function setTempUnit(u: TempUnit) {
  unit = u;
  try {
    // only the choice that differs from the default is kept
    if (u === 'f') localStorage.setItem(KEY, 'f');
    else localStorage.removeItem(KEY);
  } catch {
    // storage blocked: the switch still works for this visit
  }
  listeners.forEach((fn) => fn());
}

export const useTempUnit = () => useSyncExternalStore(subscribe, get, get);
