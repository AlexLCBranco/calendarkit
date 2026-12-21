// "Go anywhere"'s matching (src/components/nav.ts): every word must match, in any order, accents and case ignored;
// an exact or starting label comes first. And the Cup History's seasons written out for the shell equal the data's.
import { describe, expect, it } from 'vitest';
import history from '../src/data/cupHistory.json';
import { CUP_SEASONS } from '../src/components/CupDestination';
import { entry, fold, searchFind, teamEntries } from '../src/components/nav';

const noop = () => {};
const E = [entry('Schedule', 'Place', '', noop, 0), ...teamEntries('Boston Celtics', 'BOS East Atlantic', noop), entry('Montréal', 'Team', '', noop, 1), entry('NBA Cup 2024', 'Cup history', '', noop, 2)];
const find = (q: string) => searchFind(E, q).map((e) => e.label);

describe('searchFind', () => {
  it('nothing typed: no entries (the box shows examples)', () => expect(find('  ')).toEqual([]));
  it("CK-133: a team's two entries say which page each opens, and open it; the Calendar first", () => {
    const opened: string[] = [];
    const es = teamEntries('Boston Celtics', 'BOS East Atlantic', (v) => opened.push(v));
    expect(es.map((e) => e.label)).toEqual(['Boston Celtics · Calendar', 'Boston Celtics · List']);
    es.forEach((e) => e.go());
    expect(opened).toEqual(['calendar', 'list']);
    expect(find('bos')).toEqual(['Boston Celtics · Calendar', 'Boston Celtics · List']);
  });
  it('every word, any order, the Calendar before the List', () => {
    expect(find('celtics boston')).toEqual(['Boston Celtics · Calendar', 'Boston Celtics · List']);
    expect(find('list bos')).toEqual(['Boston Celtics · List']);
    expect(find('atlantic calendar')).toEqual(['Boston Celtics · Calendar']);
  });
  it('accents and case ignored', () => {
    expect(fold('Montréal')).toBe('montreal');
    expect(find('MONTREAL')).toEqual(['Montréal']);
  });
  it('a label starting with the query beats one only containing it', () => expect(find('2024')).toEqual(['NBA Cup 2024']));
});

it('CUP_SEASONS (newest first) are the History data\'s seasons', () => {
  expect(CUP_SEASONS).toEqual(history.seasons.map((s) => s.year).sort((a, b) => b - a));
});
