// "Hide the Cup tab" (Options): once the Cup is over its tab isn't needed every day. Off by default; the choice is
// remembered between visits. The Cup pages still open from Go anywhere, links and their address.

import { createValueStore, useValue } from './valueStore';

export const HIDE_CUP_KEY = 'ck:hidecup:v1';

function stored(): boolean {
  try {
    return localStorage.getItem(HIDE_CUP_KEY) === 'on';
  } catch {
    return false; // storage blocked: the default
  }
}

export const hideCupTab = createValueStore<boolean>(stored());

export function setHideCupTab(on: boolean) {
  hideCupTab.set(on);
  try {
    // only the choice that differs from the default is kept
    if (on) localStorage.setItem(HIDE_CUP_KEY, 'on');
    else localStorage.removeItem(HIDE_CUP_KEY);
  } catch {
    // storage blocked: the switch still works for this visit
  }
}

export const useHideCupTab = () => useValue(hideCupTab);

/** The main sections on show: the Cup's only while it is the page open, when its tab is hidden. */
export const sectionsShown = <S extends string>(all: S[], hideCup: boolean, open: S): S[] => (hideCup ? all.filter((s) => s !== 'cup' || open === 'cup') : all);
