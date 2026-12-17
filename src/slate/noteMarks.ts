// A game's note mark (the small "N" wherever a game is drawn outside the Slate card): which of the note's three spaces
// have text, the "Note marks" setting, and the one note pop-up of the page (which game, where, pinned or not). Pure
// values and tiny stores here; the components are in NoteMark.tsx. Which games have notes is read from the page's one
// notes store (localNotesStore: one map parsed once per page), never from storage per game.

import { useSyncExternalStore } from 'react';
import { SLOT_LABEL, SLOTS, type GameNote, type Slot } from './notes';
import type { ScheduleGame } from '../shared/nba-schedule/parse';

/** A space counts only with text in it: blank or whitespace-only text is no note. */
export const slotFilled = (note: Pick<GameNote, Slot>, slot: Slot) => note[slot].trim() !== '';

/** The mark's three dots, PRE / LIVE / POST in that order: true where that space has text. */
export const noteDots = (note: Pick<GameNote, Slot>): [boolean, boolean, boolean] => [slotFilled(note, 'pre'), slotFilled(note, 'live'), slotFilled(note, 'post')];

/** The spaces with text, in order. */
export const filledSlots = (note: Pick<GameNote, Slot>): Slot[] => SLOTS.filter((s) => slotFilled(note, s));

/** Whether the game gets a mark at all. */
export const hasNoteText = (note: Pick<GameNote, Slot>) => SLOTS.some((s) => slotFilled(note, s));

/** Where a place has no room for the mark, its hover text gets the note instead: "Notes", then "PRE: …" per filled
    space in order; none without text. */
export const noteTipLines = (note: Pick<GameNote, Slot>): string[] => (hasNoteText(note) ? ['Notes', ...filledSlots(note).map((s) => `${SLOT_LABEL[s]}: ${note[s].trim()}`)] : []);

/** A tiny external store: the setting and the pop-up below are read by many marks without passing them down. */
function valueStore<T>(initial: T) {
  let value = initial;
  const listeners = new Set<() => void>();
  return {
    get: () => value,
    set(v: T) {
      if (Object.is(v, value)) return;
      value = v;
      listeners.forEach((l) => l());
    },
    subscribe(l: () => void) {
      listeners.add(l);
      return () => void listeners.delete(l);
    },
  };
}

/** "Note marks" (Options): on by default; only "off" is remembered. */
export const NOTE_MARKS_KEY = 'ck:notemarks:v1';

function storedOn(): boolean {
  try {
    return typeof localStorage === 'undefined' || localStorage.getItem(NOTE_MARKS_KEY) !== 'off';
  } catch {
    return true; // storage blocked: the default
  }
}

export const noteMarksSetting = valueStore<boolean>(storedOn());

export function setNoteMarks(on: boolean) {
  noteMarksSetting.set(on);
  try {
    if (on) localStorage.removeItem(NOTE_MARKS_KEY);
    else localStorage.setItem(NOTE_MARKS_KEY, 'off');
  } catch {
    // storage blocked: the switch still works for this visit
  }
}

export const useNoteMarks = () => useSyncExternalStore(noteMarksSetting.subscribe, noteMarksSetting.get, noteMarksSetting.get);

/** The page's note pop-up: the game, where it opened (window coordinates of what opened it) and whether it is pinned. */
export interface NotePopState {
  game: ScheduleGame;
  x: number;
  top: number;
  bottom: number;
  pinned: boolean;
}

export const notePop = valueStore<NotePopState | undefined>(undefined);

/** How many pop-up hosts are mounted: without one (a host that installs only the Slate part) no mark is drawn, as its
    hover and click would do nothing. */
export const notePopHosts = valueStore<number>(0);
export const useNotePopHosted = () => useSyncExternalStore(notePopHosts.subscribe, notePopHosts.get, notePopHosts.get) > 0;
