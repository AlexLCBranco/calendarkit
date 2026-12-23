// CK-72: the eyes on a Slate card are 24px tall (40 wide) and sit just above the note box's right end (owner's answer
// of 2026-12-13: their bottom 3px above the box, never over it), on the site's Slate, in the kit's live copy (the
// whiteboard's widget) and in a copied image. The cards keep their exact heights; with more marks nothing touches the ⇄.
import { expect, test, type Page } from './fixtures';
import { APP } from './app';
import { setNotes } from './nav';
import { copySlate } from './slatecopy';

const NOW = new Date('2026-11-15T15:00:00Z');

test.beforeEach(async ({ page }, info) => {
  test.skip(!['desktop', 'desktop-xl'].includes(info.project.name), 'desktop only: the Slate');
  await page.clock.setFixedTime(NOW);
});

type Box = { l: number; t: number; r: number; b: number };
/** Each card's box and its eyes', note's, ⇄'s and other marks' boxes. */
const measure = (page: Page) =>
  page.locator('.ck-slate-card').evaluateAll((cs) =>
    cs.map((c) => {
      const b = (e: Element | null) => {
        if (!e) return null;
        const r = e.getBoundingClientRect();
        return { l: r.left, t: r.top, r: r.right, b: r.bottom };
      };
      return { id: c.getAttribute('data-game-id'), card: b(c)!, eyes: b(c.querySelector('[data-mark="eyes"]')), note: b(c.querySelector('.ck-gnote')), sw: b(c.querySelector('[data-testid="note-switch"]')), others: [...c.querySelectorAll('[data-mark="away"], [data-mark="bet"]')].map((e) => b(e)!) };
    }),
  );
/** Sets marks on card i through its menu, as a person does. */
async function mark(page: Page, i: number, ...ids: string[]) {
  await page.locator('.ck-slate-card').nth(i).getByTestId('marks-spot').click();
  const menu = page.getByTestId('marks-menu');
  await expect(menu).toBeVisible();
  for (const id of ids) await menu.getByTestId(`mark-${id}`).click();
  await page.keyboard.press('Escape');
  await expect(menu).toHaveCount(0);
}
const hits = (a: Box, b: Box) => a.l < b.r && b.l < a.r && a.t < b.b && b.t < a.b;
/** Cards' heights with the marks hidden: the marks take no room. */
const heightsWithout = async (page: Page) => {
  const tag = await page.addStyleTag({ content: '.ck-marks-anchor { display: none !important; }' });
  const h = (await measure(page)).map((m) => m.card.b - m.card.t);
  await tag.evaluate((e) => (e as Element).remove());
  return h;
};

function checkEyes(m: Awaited<ReturnType<typeof measure>>[number], where: string) {
  const e = m.eyes!;
  const n = m.note!;
  expect(e.r - e.l, `${where}: eyes width`).toBeGreaterThanOrEqual(22);
  expect(e.b - e.t, `${where}: eyes height`).toBeCloseTo(24, 0);
  expect(e.t, `${where}: eyes start above the note box`).toBeLessThan(n.t);
  expect(n.t - e.b, `${where}: eyes end 3px above the note box`).toBeCloseTo(3, 0);
  // the marks' line ends at the box's right end (the eyes first, the other marks after them)
  const right = Math.max(e.r, ...m.others.map((o) => o.r));
  expect(n.r - right, `${where}: at the box's right end`).toBeLessThanOrEqual(4);
  expect(n.r - right).toBeGreaterThanOrEqual(0);
  if (m.sw) expect(hits(e, m.sw), `${where}: eyes clear of ⇄`).toBe(false);
  for (const o of m.others) {
    expect(hits(o, e), `${where}: a mark clear of the eyes`).toBe(false);
    if (m.sw) expect(hits(o, m.sw), `${where}: a mark clear of ⇄`).toBe(false);
    expect(o.b, `${where}: a mark above the note`).toBeLessThanOrEqual(n.t);
    expect(o.r).toBeLessThanOrEqual(m.card.r);
  }
}

test('site Slate: the faint eyes are 24px, just above the note box; the cards keep their heights @size', async ({ page }) => {
  await page.goto(`${APP}?view=league&layout=slate&date=2026-11-15`);
  await expect(page.getByTestId('slate')).toBeVisible();
  await setNotes(page, true);
  const ms = await measure(page);
  expect(ms.length).toBeGreaterThan(3);
  ms.forEach((m, i) => checkEyes(m, `card ${i}`));
  expect(ms.map((m) => m.card.b - m.card.t)).toEqual(await heightsWithout(page));
});

test('site Slate with marks set: eyes 24px above the note, the other marks beside them, clear of the corner @size', async ({ page }) => {
  await page.goto(`${APP}?view=league&layout=slate&date=2026-11-15`);
  await expect(page.getByTestId('slate')).toBeVisible();
  await setNotes(page, true);
  await mark(page, 0, 'will-live', 'part-2h', 'one-bet');
  await mark(page, 1, 'watched-rec', 'stay-away', 'one-bet');
  const ms = await measure(page);
  if (test.info().project.name === 'desktop-xl') await page.locator('.ck-slate-card').nth(0).screenshot({ path: 'test-output/ck72/site-marked.png' });
  for (const i of [0, 1]) {
    expect(ms[i]!.others.length).toBeGreaterThan(0);
    checkEyes(ms[i]!, `card ${i}`);
  }
  expect(ms.map((m) => m.card.b - m.card.t)).toEqual(await heightsWithout(page));
});

test('kit live copy (the whiteboard): the same place and size; three marks fit the corner without touching ⇄', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop-xl', 'the kit demo is wider than 1280: its second column is off screen there');
  await page.goto(`${APP}slate.html?date=2026-11-16&copy=1`);
  const card0 = page.locator('.ck-slate-card').first();
  await expect(card0).toBeVisible();
  const before = await measure(page);
  before.forEach((m, i) => checkEyes(m, `faint, card ${i}`));
  expect(before.map((m) => m.card.b - m.card.t)).toEqual(await heightsWithout(page));
  await mark(page, 0, 'will-live', 'stay-away', 'one-bet');
  await mark(page, 1, 'will-rec', 'one-bet');
  const after = await measure(page);
  await card0.screenshot({ path: 'test-output/ck72/kit-marked.png' });
  expect(after[0]!.others).toHaveLength(2);
  expect(after[1]!.others).toHaveLength(1);
  for (const i of [0, 1]) checkEyes(after[i]!, `marked, card ${i}`);
  // no card grew
  expect(after.map((m) => m.card)).toEqual(before.map((m) => m.card));
});

test('copied image: the set eyes are 24px, just above the note box, and clear of the odds @size', async ({ page }) => {
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.route('**/api/odds**', (r) => r.fulfill({ json: { date: '2026-11-15', games: {} } }));
  await page.goto(`${APP}?view=league&layout=slate&date=2026-11-15`);
  await expect(page.getByTestId('slate')).toBeVisible();
  await setNotes(page, true);
  await mark(page, 0, 'will-live', 'one-bet');
  const r = await copySlate(page, 'copy-view', 'ck72-copy');
  const card = r.stage.cards.find((c) => c.marks.set)!;
  expect(card.marks.icons).toBe(2);
  expect(card.marks.clearOfOdds).toBe(true);
  expect(card.marks.inside).toBe(true);
  const m = card.marks.box!;
  // the static spot has no padding: its bottom is the eyes' bottom
  expect(card.note!.y - (m.y + m.h)).toBeCloseTo(3, 0);
  expect(m.h).toBeGreaterThanOrEqual(24);
});
