// Saved scenarios of the simulators: named sets of picks to come back to and compare ("what if OKC lose the semifinal").
// Each simulator (the Cup's, Standings' playoff bracket) keeps its own list. Pure functions; the views hold the state.
// The saved scenarios are the person's content, so they are stored (localStorage SCENARIOS_KEY — the gauntlet's backup
// saves every key of the origin, so they are backed up with the notes). The picks on screen are not stored: a reload
// opens on the real results, with the saved scenarios one click away.

import { BRACKET_KEYS, type BracketKey, type BracketPick, type BracketPicks } from './cupBracket';
import { PLAYOFF_KEYS, type PlayoffKey, type PlayoffPicks } from './playoffPicture';
import type { GamePicks, SimOrder, SimState } from './standingsSim';

export const SCENARIOS_KEY = 'ck:whatif:v1';
export type SimulatorId = 'cup' | 'playoff';

export interface Saved<P> {
  name: string;
  picks: P;
}
/** A simulator's saved scenarios (in the order saved) and the one last saved or loaded (not stored). */
export interface Scenarios<P> {
  saved: readonly Saved<P>[];
  active?: string;
}

/** How a simulator's picks are stored: `toJson` must give equal text for equal picks (keys in a fixed order). */
export interface Codec<P> {
  toJson(picks: P): unknown;
  /** Checked; undefined for anything that isn't a set of picks. */
  fromJson(v: unknown): P | undefined;
}

export const NAME_MAX = 40;
/** A scenario name as kept: trimmed, inner spaces collapsed, at most NAME_MAX characters; empty → undefined. */
export function cleanName(name: string): string | undefined {
  const n = name.trim().replace(/\s+/g, ' ').slice(0, NAME_MAX).trim();
  return n || undefined;
}
const sameName = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

/** Saves `picks` under `name`; a scenario of that name (any case) is replaced in place. An empty name changes nothing. */
export function saveAs<P>(store: Scenarios<P>, name: string, picks: P): Scenarios<P> {
  const n = cleanName(name);
  if (!n) return store;
  const i = store.saved.findIndex((s) => sameName(s.name, n));
  const saved = [...store.saved];
  if (i >= 0) saved[i] = { name: n, picks };
  else saved.push({ name: n, picks });
  return { saved, active: n };
}

/** The scenario's picks (unknown name → undefined). */
export const picksOf = <P>(store: Scenarios<P>, name: string): P | undefined => store.saved.find((s) => s.name === name)?.picks;

/** The scenario put on screen: it becomes the active one (unknown name: nothing changes). */
export const activate = <P>(store: Scenarios<P>, name: string): Scenarios<P> => (store.saved.some((s) => s.name === name) ? { ...store, active: name } : store);

/** Deletes a saved scenario (the picks on screen are not the store's: they stay). */
export function remove<P>(store: Scenarios<P>, name: string): Scenarios<P> {
  return { saved: store.saved.filter((s) => s.name !== name), active: store.active === name ? undefined : store.active };
}

/** Renames a saved scenario; an empty name or one another scenario has (any case) leaves things as they are. */
export function rename<P>(store: Scenarios<P>, from: string, to: string): Scenarios<P> {
  const n = cleanName(to);
  if (!n || store.saved.some((s) => s.name !== from && sameName(s.name, n))) return store;
  return { saved: store.saved.map((s) => (s.name === from ? { ...s, name: n } : s)), active: store.active === from ? n : store.active };
}

export const samePicks = <P>(codec: Codec<P>, a: P, b: P) => JSON.stringify(codec.toJson(a)) === JSON.stringify(codec.toJson(b));

/** The picks on screen differ from the active saved scenario (the "•" mark). No active scenario: false. */
export function edited<P>(store: Scenarios<P>, picks: P, codec: Codec<P>): boolean {
  const saved = store.active === undefined ? undefined : picksOf(store, store.active);
  return saved !== undefined && !samePicks(codec, saved, picks);
}

// ---- the simulators' picks ----

interface WinPick {
  winner: number;
  margin?: number;
}
/** The Cup simulator's picks: the group games (by NBA game id) and the knockout bracket. */
export interface CupScenario {
  games: ReadonlyMap<string, WinPick>;
  bracket: BracketPicks;
}

const isId = (x: unknown): x is number => typeof x === 'number' && Number.isInteger(x) && x > 0;
function readWin(v: unknown): WinPick | undefined {
  const o = v as WinPick | null;
  if (!o || typeof o !== 'object' || !isId(o.winner)) return undefined;
  if (o.margin === undefined) return { winner: o.winner };
  return Number.isInteger(o.margin) && o.margin >= 1 && o.margin <= 99 ? { winner: o.winner, margin: o.margin } : undefined;
}
const win = (p: WinPick) => (p.margin === undefined ? { winner: p.winner } : { winner: p.winner, margin: p.margin });
const isObject = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);

export const cupCodec: Codec<CupScenario> = {
  toJson: (p) => ({
    games: Object.fromEntries([...p.games].sort(([a], [b]) => a.localeCompare(b)).map(([id, x]) => [id, win(x)])),
    bracket: Object.fromEntries(BRACKET_KEYS.filter((k) => p.bracket.has(k)).map((k) => [k, win(p.bracket.get(k)!)])),
  }),
  fromJson: (v) => {
    if (!isObject(v) || !isObject(v.games) || !isObject(v.bracket)) return undefined;
    const games = new Map<string, WinPick>();
    for (const [id, x] of Object.entries(v.games)) {
      const p = readWin(x);
      if (!/^\d{10}$/.test(id) || !p) return undefined;
      games.set(id, p);
    }
    const bracket = new Map<BracketKey, BracketPick>();
    for (const [k, x] of Object.entries(v.bracket)) {
      const p = readWin(x);
      if (!BRACKET_KEYS.includes(k as BracketKey) || !p) return undefined;
      bracket.set(k as BracketKey, p);
    }
    return { games, bracket };
  },
};

export const playoffCodec: Codec<PlayoffPicks> = {
  toJson: (p) => Object.fromEntries(PLAYOFF_KEYS.filter((k) => p.has(k)).map((k) => [k, p.get(k)!])),
  fromJson: (v) => {
    if (!isObject(v)) return undefined;
    const out = new Map<PlayoffKey, number>();
    for (const [k, id] of Object.entries(v)) {
      if (!PLAYOFF_KEYS.includes(k as PlayoffKey) || !isId(id)) return undefined;
      out.set(k as PlayoffKey, id);
    }
    return out;
  },
};

/**
 * Standings' scenarios (CK-99): the bracket picks plus the simulator's game picks and dragged order. Stored as the
 * bracket alone (CK-46's format) while the simulator has nothing, so scenarios saved before it read back the same.
 */
export interface StandingsScenario {
  bracket: PlayoffPicks;
  sim: SimState;
}

const isGameId = (k: string) => /^\d{10}$/.test(k);
export const standingsCodec: Codec<StandingsScenario> = {
  toJson: ({ bracket, sim }) => {
    const b = playoffCodec.toJson(bracket);
    const order = Object.fromEntries((['West', 'East'] as const).filter((c) => sim.order[c]?.length).map((c) => [c, [...sim.order[c]!]]));
    if (!sim.games.size && !Object.keys(order).length) return b;
    return { bracket: b, games: Object.fromEntries([...sim.games].sort(([x], [y]) => x.localeCompare(y))), order };
  },
  fromJson: (v) => {
    if (!isObject(v)) return undefined;
    if (!('bracket' in v)) {
      const bracket = playoffCodec.fromJson(v);
      return bracket && { bracket, sim: { games: new Map(), order: {} } };
    }
    const bracket = playoffCodec.fromJson(v.bracket);
    if (!bracket || !isObject(v.games) || !isObject(v.order)) return undefined;
    const games: GamePicks = new Map(Object.entries(v.games).map(([k, id]) => [k, id as number]));
    for (const [k, id] of games) if (!isGameId(k) || !isId(id)) return undefined;
    const order: SimOrder = {};
    for (const [c, ids] of Object.entries(v.order)) {
      if ((c !== 'West' && c !== 'East') || !Array.isArray(ids) || !ids.every(isId)) return undefined;
      order[c] = ids;
    }
    return { bracket, sim: { games, order } };
  },
};

// ---- storage ----

/** As stored: { v: 1, cup?: [{ name, picks }], playoff?: [...] } — a simulator without saved scenarios has no entry. */
type Stored = { v: 1 } & Partial<Record<SimulatorId, { name: string; picks: unknown }[]>>;

function parse(text: string | null): Stored {
  try {
    const v = JSON.parse(text ?? 'null') as Stored | null;
    return isObject(v) && v.v === 1 ? v : { v: 1 };
  } catch {
    return { v: 1 };
  }
}

/** One simulator's saved scenarios as kept (none active). Entries that can't be read, and repeated names, are dropped. */
export function readScenarios<P>(text: string | null, id: SimulatorId, codec: Codec<P>): Scenarios<P> {
  const list = parse(text)[id];
  const saved: Saved<P>[] = [];
  for (const s of Array.isArray(list) ? list : []) {
    const name = typeof s?.name === 'string' ? cleanName(s.name) : undefined;
    const picks = codec.fromJson(s?.picks);
    if (name && picks && !saved.some((x) => sameName(x.name, name))) saved.push({ name, picks });
  }
  return { saved };
}

/** The text to keep with one simulator's scenarios replaced (the other's stay as they are in `text`); null: nothing to keep. */
export function writeScenarios<P>(text: string | null, id: SimulatorId, store: Scenarios<P>, codec: Codec<P>): string | null {
  const v = parse(text);
  if (store.saved.length) v[id] = store.saved.map((s) => ({ name: s.name, picks: codec.toJson(s.picks) }));
  else delete v[id];
  return Object.keys(v).length > 1 ? JSON.stringify(v) : null;
}
