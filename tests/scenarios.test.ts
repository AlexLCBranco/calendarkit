// CK-46: the simulators' saved scenarios — save, load, rename and delete give the picks back exactly, through storage too.
import { describe, expect, it } from 'vitest';
import type { BracketKey, BracketPick } from '../src/data/cupBracket';
import type { PlayoffKey } from '../src/data/playoffPicture';
import { activate, cleanName, cupCodec, edited, picksOf, playoffCodec, readScenarios, remove, rename, saveAs, samePicks, writeScenarios, type CupScenario, type Scenarios } from '../src/data/scenarios';

const cup = (games: [string, number, number?][], bracket: [BracketKey, number, number?][] = []): CupScenario => ({
  games: new Map(games.map(([id, winner, margin]) => [id, margin === undefined ? { winner } : { winner, margin }])),
  bracket: new Map<BracketKey, BracketPick>(bracket.map(([k, winner, margin]) => [k, margin === undefined ? { winner } : { winner, margin }])),
});
const A = cup([['0022600101', 1610612738], ['0022600102', 1610612747, 7]], [['QF-West-1', 1610612760, 12], ['F', 1610612760]]);
const B = cup([['0022600101', 1610612752, 3]], [['SF-East', 1610612752]]);
const NONE: Scenarios<CupScenario> = { saved: [] };
const po = (e: [PlayoffKey, number][]) => new Map(e);

describe('saved scenarios', () => {
  it('save, load, rename and delete round-trip the picks exactly — also through storage', () => {
    let s = saveAs(NONE, 'A', A);
    s = saveAs(s, '  Death   side ', B);
    expect(s.saved.map((x) => x.name)).toEqual(['A', 'Death side']);
    expect(s.active).toBe('Death side');
    expect(picksOf(s, 'A')).toBe(A);
    expect(picksOf(s, 'Death side')).toBe(B);

    // a reload: what was written reads back as the same picks, nothing active
    const text = writeScenarios(null, 'cup', s, cupCodec);
    const back = readScenarios(text, 'cup', cupCodec);
    expect(back.active).toBeUndefined();
    expect(back.saved.map((x) => x.name)).toEqual(['A', 'Death side']);
    expect(picksOf(back, 'A')).toEqual(A);
    expect(picksOf(back, 'Death side')).toEqual(B);
    expect(samePicks(cupCodec, picksOf(back, 'A')!, A)).toBe(true);
    expect([...picksOf(back, 'A')!.games.get('0022600102')!.margin!.toString()]).toEqual(['7']);

    // rename keeps the picks and the place in the list, and stays active
    let r = rename(activate(back, 'A'), 'A', 'Chalk');
    expect(r.saved.map((x) => x.name)).toEqual(['Chalk', 'Death side']);
    expect(r.active).toBe('Chalk');
    expect(picksOf(r, 'Chalk')).toEqual(A);
    // a name another scenario has (any case) or an empty one: unchanged
    expect(rename(r, 'Chalk', 'death SIDE')).toBe(r);
    expect(rename(r, 'Chalk', '   ')).toBe(r);

    r = remove(r, 'Chalk');
    expect(r.saved.map((x) => x.name)).toEqual(['Death side']);
    expect(r.active).toBeUndefined();
    expect(picksOf(r, 'Death side')).toEqual(B);
    expect(readScenarios(writeScenarios(text, 'cup', r, cupCodec), 'cup', cupCodec).saved).toEqual(r.saved);
    // the last one deleted: nothing is kept
    expect(writeScenarios(text, 'cup', remove(r, 'Death side'), cupCodec)).toBeNull();
  });

  it('a name already saved (any case) is replaced in place; an empty name saves nothing', () => {
    let s = saveAs(saveAs(NONE, 'A', A), 'B', B);
    s = saveAs(s, 'a', B);
    expect(s.saved).toEqual([{ name: 'a', picks: B }, { name: 'B', picks: B }]);
    expect(saveAs(s, '  ', A)).toBe(s);
    expect(cleanName('x'.repeat(60))).toHaveLength(40);
  });

  it('"•": the picks on screen differ from the active scenario — whatever the order they were made in', () => {
    const s = saveAs(NONE, 'A', A);
    expect(edited(s, A, cupCodec)).toBe(false);
    const reordered = cup([['0022600102', 1610612747, 7], ['0022600101', 1610612738]], [['F', 1610612760], ['QF-West-1', 1610612760, 12]]);
    expect(edited(s, reordered, cupCodec)).toBe(false);
    expect(edited(s, cup([['0022600101', 1610612738], ['0022600102', 1610612747, 8]], [['QF-West-1', 1610612760, 12], ['F', 1610612760]]), cupCodec)).toBe(true);
    expect(edited(s, cup([]), cupCodec)).toBe(true);
    // nothing active: nothing to differ from
    expect(edited(remove(s, 'A'), B, cupCodec)).toBe(false);
    expect(edited({ saved: s.saved }, B, cupCodec)).toBe(false);
  });

  it('each simulator keeps its own list in the one key', () => {
    const picks = po([['PI-West-78', 1610612747], ['R1-East-1', 1610612738], ['F', 1610612738]]);
    let text = writeScenarios(null, 'cup', saveAs(NONE, 'A', A), cupCodec);
    text = writeScenarios(text, 'playoff', saveAs({ saved: [] }, 'East wins', picks), playoffCodec);
    expect(picksOf(readScenarios(text, 'playoff', playoffCodec), 'East wins')).toEqual(picks);
    expect(picksOf(readScenarios(text, 'cup', cupCodec), 'A')).toEqual(A);
    // deleting the Cup's leaves the bracket's
    text = writeScenarios(text, 'cup', NONE, cupCodec);
    expect(readScenarios(text, 'cup', cupCodec).saved).toEqual([]);
    expect(picksOf(readScenarios(text, 'playoff', playoffCodec), 'East wins')).toEqual(picks);
  });

  it('what can not be read is dropped, never guessed', () => {
    expect(readScenarios('not json', 'cup', cupCodec)).toEqual({ saved: [] });
    expect(readScenarios(JSON.stringify({ v: 2, cup: [{ name: 'A', picks: cupCodec.toJson(A) }] }), 'cup', cupCodec)).toEqual({ saved: [] });
    const text = JSON.stringify({
      v: 1,
      cup: [
        { name: 'ok', picks: cupCodec.toJson(A) },
        { name: 'OK', picks: cupCodec.toJson(B) }, // the same name again
        { name: 'bad margin', picks: { games: { '0022600101': { winner: 1610612738, margin: 0 } }, bracket: {} } },
        { name: 'bad key', picks: { games: {}, bracket: { 'QF-North-1': { winner: 1 } } } },
        { name: '', picks: cupCodec.toJson(A) },
        null,
      ],
      playoff: [{ name: 'x', picks: { 'R9-West-1': 1 } }, { name: 'y', picks: { F: 'BOS' } }],
    });
    expect(readScenarios(text, 'cup', cupCodec).saved.map((s) => s.name)).toEqual(['ok']);
    expect(readScenarios(text, 'playoff', playoffCodec).saved).toEqual([]);
  });
});
