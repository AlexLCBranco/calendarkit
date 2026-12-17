// CK-107: the Notes page's list — games with text in a note space, newest first, grouped by month; the team, month and
// space filters and the search, alone and together; the search's matches cut out of plain and styled text.

import { describe, expect, it } from 'vitest';
import { filterNotes, groupByMonth, markHits, matchParts, noteEntries, noteMonths, shownSlots } from '../src/components/notesList';
import type { GameNote, NotesMap } from '../src/slate/notes';
import { game, TEAM } from './synthetic';

const n = (pre: string, live: string, post: string): GameNote => ({ pre, live, post, shown: 'pre' });

// Oct 23 LAL v MIA (live), Nov 6 BOS @ NYK (pre + post), Nov 6 later DEN @ LAL (post), Nov 15 MIA @ BOS (post)
const OCT = game({ id: 'oct', date: '2026-10-23', utc: '2026-10-23T23:30:00Z', home: TEAM.LAL, away: TEAM.MIA });
const NOV6 = game({ id: 'nov6', date: '2026-11-06', utc: '2026-11-07T00:00:00Z', home: TEAM.NYK, away: TEAM.BOS, final: [119, 80] });
const NOV6L = game({ id: 'nov6late', date: '2026-11-06', utc: '2026-11-07T03:00:00Z', home: TEAM.LAL, away: TEAM.DEN });
const NOV15 = game({ id: 'nov15', date: '2026-11-15', utc: '2026-11-16T00:30:00Z', home: TEAM.BOS, away: TEAM.MIA });
const GAMES = [OCT, NOV6, NOV6L, NOV15];
const NOTES: NotesMap = {
  oct: n('', 'Zebra defence in the 3rd', ''),
  nov6: n('Watch the zebra press', '', 'Won easily'),
  nov6late: n('', '', 'Jokic triple-double'),
  nov15: n('', '', 'Close one'),
  // blank text is no note; a game the schedule doesn't have is left out
  blank: n('  ', '\n', ''),
  gone: n('old season', '', ''),
};
const ids = (es: { game: { gameId: string } }[]) => es.map((e) => e.game.gameId);
const all = noteEntries({ ...NOTES, nov15b: n('', '', '') }, GAMES);

describe('noteEntries / groupByMonth', () => {
  it('only games with text and in the schedule, newest first (the later tip-off first on the same day)', () => {
    expect(ids(all)).toEqual(['nov15', 'nov6late', 'nov6', 'oct']);
  });
  it('a group per month, newest month first, the entries kept in order', () => {
    const g = groupByMonth(all);
    expect(g.map((x) => x.month)).toEqual(['2026-11', '2026-10']);
    expect(g.map((x) => ids(x.entries))).toEqual([['nov15', 'nov6late', 'nov6'], ['oct']]);
    expect(noteMonths(all)).toEqual(['2026-11', '2026-10']);
  });
  it('nothing written: no entries, no groups', () => {
    expect(noteEntries({}, GAMES)).toEqual([]);
    expect(groupByMonth([])).toEqual([]);
  });
});

describe('filterNotes', () => {
  it('no filter: every entry', () => {
    expect(ids(filterNotes(all, {}))).toEqual(['nov15', 'nov6late', 'nov6', 'oct']);
  });
  it('a team: its games home and away', () => {
    expect(ids(filterNotes(all, { teamId: TEAM.BOS }))).toEqual(['nov15', 'nov6']);
    expect(ids(filterNotes(all, { teamId: TEAM.LAL }))).toEqual(['nov6late', 'oct']);
    expect(ids(filterNotes(all, { teamId: TEAM.MIA }))).toEqual(['nov15', 'oct']);
  });
  it('a month', () => {
    expect(ids(filterNotes(all, { month: '2026-10' }))).toEqual(['oct']);
    expect(ids(filterNotes(all, { month: '2026-11' }))).toEqual(['nov15', 'nov6late', 'nov6']);
  });
  it('a space: the games with text there, and only that space shown', () => {
    expect(ids(filterNotes(all, { slot: 'pre' }))).toEqual(['nov6']);
    expect(ids(filterNotes(all, { slot: 'live' }))).toEqual(['oct']);
    expect(ids(filterNotes(all, { slot: 'post' }))).toEqual(['nov15', 'nov6late', 'nov6']);
    expect(shownSlots(NOTES.nov6!, 'post')).toEqual(['post']);
    expect(shownSlots(NOTES.nov6!)).toEqual(['pre', 'post']);
  });
  it('the search: any case, any space; blank searches nothing', () => {
    expect(ids(filterNotes(all, { query: 'ZEBRA' }))).toEqual(['nov6', 'oct']);
    expect(ids(filterNotes(all, { query: 'triple' }))).toEqual(['nov6late']);
    expect(ids(filterNotes(all, { query: '   ' }))).toEqual(['nov15', 'nov6late', 'nov6', 'oct']);
    expect(ids(filterNotes(all, { query: 'nothing like it' }))).toEqual([]);
  });
  it('together: every filter set must pass', () => {
    expect(ids(filterNotes(all, { teamId: TEAM.BOS, query: 'zebra' }))).toEqual(['nov6']);
    // the search looks in the chosen space only
    expect(ids(filterNotes(all, { slot: 'post', query: 'zebra' }))).toEqual([]);
    expect(ids(filterNotes(all, { slot: 'live', query: 'zebra' }))).toEqual(['oct']);
    expect(ids(filterNotes(all, { teamId: TEAM.LAL, month: '2026-11', slot: 'post' }))).toEqual(['nov6late']);
    expect(ids(filterNotes(all, { teamId: TEAM.BOS, month: '2026-10' }))).toEqual([]);
  });
  it('the game being edited stays listed whatever its text becomes', () => {
    expect(ids(filterNotes(all, { query: 'zebra' }, 'nov15'))).toEqual(['nov15', 'nov6', 'oct']);
  });
});

describe('matchParts / markHits', () => {
  it('cuts the text where the search matches, any case, every match', () => {
    expect(matchParts('Zebra and zebra', 'zebra')).toEqual([
      { text: 'Zebra', hit: true },
      { text: ' and ', hit: false },
      { text: 'zebra', hit: true },
    ]);
    expect(matchParts('no match', 'x')).toEqual([{ text: 'no match', hit: false }]);
    expect(matchParts('whole', '')).toEqual([{ text: 'whole', hit: false }]);
  });
  it('a match across two styled pieces is marked in both, each keeping its style', () => {
    const out = markHits([{ text: 'big ze', data: 'bold' }, { text: 'bra run', data: 'red' }], 'zebra');
    expect(out).toEqual([
      { text: 'big ', data: 'bold', hit: false },
      { text: 'ze', data: 'bold', hit: true },
      { text: 'bra', data: 'red', hit: true },
      { text: ' run', data: 'red', hit: false },
    ]);
    expect(out.map((p) => p.text).join('')).toBe('big zebra run');
  });
});
