// CK-108: on every Slate card the eyes sit centred under the ⇄ (the note's space switch): the centre x of the ⇄ and of
// the eye pair (the two eyes themselves, not the REC dot or the tick beside them) differ by at most 1 px, in each watch
// state (none, will watch, recorded, watched), with the same gap under the ⇄ on every card. On a 9-game night: the
// site's Slate with notes shown (a highlighted card too), and the kit's live copy (the whiteboard's Slate widget) drawn
// at scale 1, 0.6 and 1.6 (a transform on a parent, as the gauntlet draws it).
import { expect, test, type Page } from './fixtures';
import { APP } from './app';
import { setNotes } from './nav';

const NOW = new Date('2026-11-15T15:00:00Z');
const DATE = '2026-11-15'; // 9 games
const KEY = 'ck:notes:v1';
const STATES: string[][] = [[], ['will-live'], ['will-rec'], ['watched-live'], ['watched-rec']];
const STATE_OF = ['none', 'will-live', 'will-rec', 'watched-live', 'watched-rec'];

test.beforeEach(async ({ page }, info) => {
  test.skip(!['desktop', 'desktop-xl'].includes(info.project.name), 'desktop only: the Slate');
  await page.clock.setFixedTime(NOW);
});

/** Every card's watch state set by its index (none, will-live, will-rec, watched-live, watched-rec, none, …), then reloaded. */
async function seed(page: Page, url: string) {
  await page.goto(url);
  await expect(page.locator('.ck-slate-card').first()).toBeVisible();
  const ids = await page.locator('.ck-slate-card').evaluateAll((cs) => cs.map((c) => c.getAttribute('data-game-id')!));
  expect(ids).toHaveLength(9);
  const notes = Object.fromEntries(ids.flatMap((id, i) => (STATES[i % 5]!.length ? [[id, { pre: '', live: '', post: '', shown: 'pre', marks: STATES[i % 5]! }]] : [])));
  await page.evaluate(([k, n]) => localStorage.setItem(k, JSON.stringify(n)), [KEY, notes] as const);
  await page.reload();
  await expect(page.locator('.ck-slate-card')).toHaveCount(9);
  await page.evaluate(() => document.fonts.ready);
}

type Row = { state: string; dx: number; gap: number };
/** Per card: the eyes' state, eye-pair centre x minus ⇄ centre x, and the gap from the ⇄'s bottom to the eyes' top (window px). */
const measure = (page: Page) =>
  page.locator('.ck-slate-card').evaluateAll((cs) =>
    cs.map((c) => {
      const sw = c.querySelector('[data-testid="note-switch"]')!.getBoundingClientRect();
      const svg = c.querySelector('[data-testid="marks-spot"] svg[data-mark="eyes"]')!;
      const eyes = [...svg.querySelectorAll('ellipse')].map((e) => e.getBoundingClientRect());
      const left = Math.min(...eyes.map((r) => r.left));
      const right = Math.max(...eyes.map((r) => r.right));
      const top = Math.min(...eyes.map((r) => r.top));
      return { state: svg.getAttribute('data-state')!, dx: (left + right) / 2 - (sw.left + sw.right) / 2, gap: top - sw.bottom };
    }),
  );

function expectLinedUp(rows: Row[], where: string) {
  expect(rows).toHaveLength(9);
  // every state is on the night
  expect(rows.map((r) => r.state)).toEqual(Array.from({ length: 9 }, (_, i) => STATE_OF[i % 5]));
  rows.forEach((r, i) => expect(Math.abs(r.dx), `${where}, card ${i} (${r.state}): eyes centred under ⇄`).toBeLessThanOrEqual(1));
  // the same gap on every card
  for (const r of rows) expect(Math.abs(r.gap - rows[0]!.gap), `${where}: the same gap on every card`).toBeLessThanOrEqual(0.5);
  expect(rows[0]!.gap, `${where}: the eyes under the ⇄, not over it`).toBeGreaterThanOrEqual(0);
}

test('Slate page, notes shown: the eyes centred under ⇄ on every card in every watch state, a highlighted card too', async ({ page }) => {
  await seed(page, `/calendar/?view=league&layout=slate&date=${DATE}`);
  await setNotes(page, true);
  const before = await measure(page);
  expectLinedUp(before, 'Slate page');
  // a highlighted card (a Spots click / a team's view outlines it): nothing moves
  await page.locator('.ck-slate-card').evaluateAll((cs) => {
    cs[1]!.classList.add('ck-slate-focus');
    cs[2]!.classList.add('ck-slate-spot');
  });
  expect(await measure(page)).toEqual(before);
});

for (const scale of [1, 0.6, 1.6]) {
  test(`the whiteboard widget's live copy at scale ${scale}: the eyes centred under ⇄ on every card in every watch state`, async ({ page }) => {
    await seed(page, `${APP}slate.html?date=${DATE}&copy=1`);
    if (scale !== 1)
      await page.evaluate((s) => {
        const w = document.querySelector('.ck-slate-card')!.parentElement!.parentElement!;
        w.style.transform = `scale(${s})`;
        w.style.transformOrigin = '0 0';
        w.style.setProperty('--slate-pop-scale', String(s));
      }, scale);
    expectLinedUp(await measure(page), `widget at ${scale}`);
  });
}
