// @vitest-environment node
// CK-188: SITES.md, what differs between the two sites, made from the code's "@site" comments (scripts/sites.ts): a
// place without its line or a stale file fails, backlogkit can read the file, and the public build's scan finds it.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { scanFile, siteList } from '../scripts/scan-public';
import { checkSites, linesOf, placesOf, readFiles, sitesMd, siteProblems, type Files } from '../scripts/sites';
// @ts-expect-error a plain .mjs script, no types
import { parseSites } from './fixtures/backlogkit-sites.mjs';

const GATE = `export {
  PRIVATE_SITE,
  Menu, // @site menu private: A menu
  Tip, // @site menu
} from './private';
`;
const VIEW = `import { PRIVATE_SITE } from './gate';
// PRIVATE_SITE in a comment, and "PRIVATE_SITE" in a string, ask nothing
// @site look different: Round here, square there
export const v = <b className={\`x\${PRIVATE_SITE /* @site look */ ? '' : ' y'}\`}>{PRIVATE_SITE /* @site look, menu */ && 'PRIVATE_SITE'}</b>;
`;
const files = (more: Files = {}): Files => ({ 'src/gate.ts': GATE, 'src/view.tsx': VIEW, ...more });

describe('the lines', () => {
  it('all there: no problem, and each place is found once', () => {
    expect(siteProblems(files())).toEqual([]);
    expect(placesOf('src/view.tsx', VIEW).map((p) => p.ids)).toEqual([['look'], ['look', 'menu']]);
    expect(placesOf('src/gate.ts', GATE).map((p) => p.what)).toEqual(["the gate's Menu", "the gate's Tip"]);
  });

  it('a gate name without a line fails, also several names on one line', () => {
    expect(siteProblems(files({ 'src/gate.ts': GATE.replace('  Tip, // @site menu\n', '  Tip,\n') }))).toEqual([expect.stringMatching(/^src\/gate\.ts:4 the gate's Tip: no "@site/)]);
    expect(siteProblems(files({ 'src/gate.ts': GATE.replace('  Tip,', '  Other, Tip,') }))).toEqual([expect.stringMatching(/the gate's Other/)]);
  });

  it('a place that asks which site it is without a line fails, in the app, the server function and the build', () => {
    const src = 'src/new.ts';
    expect(siteProblems(files({ [src]: 'export const a = PRIVATE_SITE ? 1 : 2; // @site menu\n' }))).toEqual([expect.stringMatching(/^src\/new\.ts:1 asks PRIVATE_SITE/)]);
    expect(siteProblems(files({ 'api/x.ts': "if (siteFor(k) !== 'private') stop();\n" }))).toEqual([expect.stringMatching(/^api\/x\.ts:1 asks siteFor/)]);
    expect(siteProblems(files({ 'vite.config.ts': "const p = site === 'public' ? [] : [1];\n" }))).toEqual([expect.stringMatching(/^vite\.config\.ts:1 asks site/)]);
    expect(siteProblems(files({ [src]: "import { PRIVATE_SITE as P } from './gate';\nexport const a = P;\n" }))).toEqual([expect.stringMatching(/under another name/)]);
  });

  it('an id without a line, two lines for one id, and a line nothing asks about any more fail', () => {
    expect(siteProblems(files({ 'src/a.ts': 'export const a = PRIVATE_SITE /* @site nope */;\n' }))).toEqual([expect.stringMatching(/names "nope"/)]);
    expect(siteProblems(files({ 'src/a.ts': '// @site look private: Again\n' }))).toEqual([expect.stringMatching(/"look" has two lines/)]);
    expect(siteProblems(files({ 'src/a.ts': '// @site gone private: Old\n' }))).toEqual([expect.stringMatching(/nothing asks about "gone"/)]);
  });
});

describe('the file', () => {
  it('a changed line makes it stale', () => {
    const was = sitesMd(linesOf(files()));
    expect(checkSites(files(), was)).toEqual([]);
    expect(checkSites(files(), was.replaceAll('\n', '\r\n'))).toEqual([]); // a Windows checkout
    expect(checkSites(files({ 'src/view.tsx': VIEW.replace('Round here', 'Oval here') }), was)).toEqual([expect.stringMatching(/not what the code says/)]);
  });

  it('backlogkit reads it, with an empty list as "nothing"', () => {
    expect(parseSites(sitesMd(linesOf(files())))).toEqual({ private: 'https://gauntlet-home.vercel.app/calendar', public: 'https://hoops-calendar.vercel.app', privateOnly: ['A menu'], publicOnly: [], different: ['Round here, square there'], ids: { 'A menu': 'menu', 'Round here, square there': 'look' }, error: null });
  });

  it("the repo's own is complete and up to date, and backlogkit reads every line", () => {
    expect(checkSites()).toEqual([]);
    const read = parseSites(readFileSync('SITES.md', 'utf8'));
    expect(read.error).toBeNull();
    expect(read.privateOnly.length + read.publicOnly.length + read.different.length).toBe(linesOf(readFiles()).length);
    expect(Object.entries(read.ids).sort()).toEqual(linesOf(readFiles()).map((l) => [l.text, l.id]).sort());
    expect(read.different.join('\n')).toMatch(/calendar by month: .*one above the other/);
  });
});

it("the public build's scan finds the file, a comment and any line of it", () => {
  const list = [siteList()];
  expect(scanFile('SITES.md', '', list)).toHaveLength(1);
  for (const text of ['x /* @site look */', 'see SITES.md', ...linesOf(readFiles()).map((l) => l.text)]) expect(scanFile('assets/a.js', `a="${text}"`, list), text).toHaveLength(1);
  expect(scanFile('assets/a.js', 'nothing here', list)).toEqual([]);
});
