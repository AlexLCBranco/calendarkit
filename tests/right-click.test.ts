// @vitest-environment jsdom
// CK-167: what a right-click lands on (the innermost thing wins), the game as text, and the public site without the menu.
import { describe, expect, it } from 'vitest';
import * as publicGate from '../src/gate.public';
import { gameText } from '../src/private/gameText';
import { thingAt, type Known } from '../src/private/rightClickThing';
import { game, TEAM } from './synthetic';

const known: Known = { game: (id) => (id === '1' || id === '2' ? { dateEt: '2026-12-16' } : undefined), team: (t) => t === 'BOS' || t === String(TEAM.BOS), day: (d) => d >= '2026-10-20' && d <= '2027-04-11' };
/** The thing at the element marked `id="x"`. */
const at = (html: string, editing?: string) => {
  document.body.innerHTML = html;
  const { el: _, ...rest } = thingAt(document.getElementById('x')!, known, editing ? document.querySelector(editing) : null) as { kind: string; el?: Element };
  return rest;
};

describe('the thing at a right-click', () => {
  it('a team\'s name in a game is the team, the rest of the row the game', () => {
    const row = (a: string, b: string) => `<article class="ck-card" data-game-id="1"><b ${b}>21:00</b><a data-team-link="${TEAM.BOS}"><i ${a}>BOS</i></a></article>`;
    expect(at(row('id="x"', ''))).toEqual({ kind: 'team', team: String(TEAM.BOS) });
    expect(at(row('', 'id="x"'))).toEqual({ kind: 'game', gameId: '1' });
  });
  it('a calendar cell is its one game; its number the day; a day off and a busy day the day', () => {
    const cell = (body: string, id = '') => `<div class="ck-day-cell" data-date="2026-12-16" ${id}>${body}</div>`;
    expect(at(cell('<article data-game-id="1"></article>', 'id="x"'))).toEqual({ kind: 'game', gameId: '1' });
    expect(at(cell('<a id="x" data-day-link="2026-12-16">16</a><article data-game-id="1"></article>'))).toEqual({ kind: 'day', date: '2026-12-16' });
    expect(at(cell('', 'id="x"'))).toEqual({ kind: 'day', date: '2026-12-16' });
    expect(at('<div class="ck-month-cell" data-date="2026-12-16" id="x"><p data-game-id="1"></p></div>')).toEqual({ kind: 'day', date: '2026-12-16' });
  });
  it('a standings row is its team, a square in it the game', () => {
    expect(at('<table><tr class="ck-st-row" data-team="BOS"><td id="x">12</td></tr></table>')).toEqual({ kind: 'team', team: 'BOS' });
    expect(at('<table><tr class="ck-st-row" data-team="BOS"><td><a id="x" data-game-id="2">W</a></td></tr></table>')).toEqual({ kind: 'game', gameId: '2' });
  });
  it('what this season doesn\'t have is the page: another season\'s day, an old team, an unknown game', () => {
    expect(at('<div data-date="2024-12-16" id="x"></div>')).toEqual({ kind: 'page' });
    expect(at('<table><tr data-team="NJN"><td id="x"></td></tr></table>')).toEqual({ kind: 'page' });
    expect(at('<div data-game-id="9" id="x"></div>')).toEqual({ kind: 'page' });
    // a page of one day is not that day; nor a heading that says "as of"
    expect(at('<section data-day="2026-12-16"><p id="x"></p></section>')).toEqual({ kind: 'page' });
    expect(at('<h2 data-date="2026-12-16" id="x"></h2>')).toEqual({ kind: 'page' });
  });
  it('a run tag, but not the Key\'s sample of one', () => {
    expect(at('<div data-team-id="7"><span class="ck-run-label" data-run="road" data-tip-games="1 2" id="x"></span></div>')).toEqual({ kind: 'run', games: ['1', '2'], teamId: 7 });
    expect(at('<span data-run="road"><span class="ck-run-label" id="x"></span></span>')).toEqual({ kind: 'page' });
  });
  it('a note is a note until it is being typed in; a text field is the browser\'s, a checkbox isn\'t', () => {
    const box = '<article data-game-id="1"><div data-testid="note" data-slot="pre"><div id="x" contenteditable="true">words</div></div></article>';
    expect(at(box)).toEqual({ kind: 'note', gameId: '1', slot: 'pre' });
    expect(at(box, '#x')).toEqual({ kind: 'text' });
    expect(at('<span data-note-mark="1" id="x">N</span>')).toEqual({ kind: 'note', gameId: '1' });
    expect(at('<input id="x">')).toEqual({ kind: 'text' });
    expect(at('<input type="checkbox" id="x">')).toEqual({ kind: 'page' });
  });
});

describe('the game as text', () => {
  it('final: the score after each team', () => {
    expect(gameText(game({ date: '2026-11-18', utc: '2026-11-19T00:30:00Z', away: TEAM.BOS, home: TEAM.NYK, final: [113, 121] }), 'UTC')).toBe('Boston Celtics 113 @ New York Knicks 121 · Wed, Nov 18, 2026 · Final');
  });
  it('to come: its time and national TV; after midnight here, the tip-off\'s own day', () => {
    const g = game({ date: '2026-12-18', utc: '2026-12-19T00:30:00Z', away: TEAM.BOS, home: TEAM.LAL, natl: ['ESPN'] });
    expect(gameText(g, 'America/New_York')).toBe('Boston Celtics @ Los Angeles Lakers · Fri, Dec 18, 2026 · 19:30 · TV: ESPN');
    expect(gameText(g, 'UTC')).toBe('Boston Celtics @ Los Angeles Lakers · Fri, Dec 18, 2026 · tip-off Sat Dec 19, 00:30 · TV: ESPN');
    expect(gameText(game({ date: '2026-12-18', utc: null, away: TEAM.BOS, home: TEAM.LAL }))).toContain('time TBD');
  });
});

it('the public site has no menu of its own', () => {
  expect((publicGate.RightClick as unknown as () => unknown)()).toBeNull();
});
