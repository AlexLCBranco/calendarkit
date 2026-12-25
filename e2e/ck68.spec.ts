// CK-68: the style bar over selected words of a note. Inside a host that draws the Slate scaled (the whiteboard: a
// transform on a parent, `--slate-pop-scale`, as CK-66 / CK-67 test it) it opens just above the selection, at that
// scale, inside the window; on the Slate page it is where it always was (CK-56: above the selection, 6 px off, its left
// edge on the selection's, kept 330 px from the window's right edge).
import { expect, test, type Page } from './fixtures';
import { APP } from './app';
import { setNotes } from './nav';

const NOW = new Date('2026-11-15T15:00:00Z');
const COPY = `${APP}slate.html?date=2026-11-16&copy=1`;

test.beforeEach(async ({ page }, info) => {
  test.skip(!['desktop', 'desktop-xl'].includes(info.project.name), 'desktop only: the Slate');
  await page.clock.setFixedTime(NOW);
});

const bar = (page: Page) => page.getByTestId('style-bar');

/** Selects the focused field's characters [from, to) and gives back the selection's rect and the bar's drawn rect. */
async function selectIn(page: Page, from: number, to: number) {
  await page.evaluate(
    ([from, to]) => {
      const el = document.activeElement as HTMLElement;
      const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      const at = (n: number): [Node, number] => {
        w.currentNode = el;
        let pos = 0;
        for (let t = w.nextNode(); t; t = w.nextNode()) {
          const len = t.textContent!.length;
          if (n <= pos + len) return [t, n - pos];
          pos += len;
        }
        throw new Error('past the text');
      };
      const r = document.createRange();
      r.setStart(...at(from!));
      r.setEnd(...at(to!));
      document.getSelection()!.removeAllRanges();
      document.getSelection()!.addRange(r);
    },
    [from, to],
  );
  await expect(bar(page)).toBeVisible();
  await expect(bar(page)).toHaveCSS('visibility', 'visible');
  return page.evaluate(() => {
    const s = document.getSelection()!.getRangeAt(0).getBoundingClientRect();
    const b = document.querySelector('[data-testid="style-bar"]') as HTMLElement;
    const r = b.getBoundingClientRect();
    // on top of everything: a grid of points across it all hit the bar
    let covered = 0;
    for (let x = 0.05; x < 1; x += 0.1) for (let y = 0.1; y < 1; y += 0.2) if (!b.contains(document.elementFromPoint(r.left + r.width * x, r.top + r.height * y))) covered++;
    return { s: { left: s.left, top: s.top, bottom: s.bottom }, b: { left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width, height: r.height }, vw: document.documentElement.clientWidth, vh: innerHeight, covered };
  });
}
type Got = Awaited<ReturnType<typeof selectIn>>;

function expectAboveAndInside(g: Got, label: string) {
  expect(g.covered, `${label}: nothing drawn over the bar`).toBe(0);
  expect(Math.abs(g.s.top - 6 - g.b.bottom), `${label}: just above the selection`).toBeLessThanOrEqual(1.5);
  expect(Math.abs(g.b.left - g.s.left), `${label}: its left edge on the selection's`).toBeLessThanOrEqual(1.5);
  expect(g.b.left).toBeGreaterThanOrEqual(0);
  expect(g.b.right).toBeLessThanOrEqual(g.vw);
  expect(g.b.top).toBeGreaterThanOrEqual(0);
  expect(g.b.bottom).toBeLessThanOrEqual(g.vh);
}

async function loadCopy(page: Page) {
  await page.goto(COPY);
  await expect(page.locator('.ck-slate-card').first()).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
}

/** Opens card i's note in the live copy, types some words and selects "road dog". */
async function selectInCard(page: Page, i: number) {
  await page.locator('.ck-slate-card').nth(i).getByTestId('note').click();
  await expect(page.locator('.ck-gnote-rich')).toBeFocused();
  await page.keyboard.type('fade the road dog');
  const g = await selectIn(page, 9, 17);
  await page.keyboard.press('End'); // collapse: the bar goes
  await expect(bar(page)).toHaveCount(0);
  await page.mouse.click(2, 2); // close the note
  await expect(page.locator('.ck-gnote-rich')).toHaveCount(0);
  return g;
}

test('inside a box drawn at scale(0.5) with --slate-pop-scale 0.5: the bar is half size, just above the words, inside the window @size', async ({ page }) => {
  await loadCopy(page);
  const plain = await selectInCard(page, 0);
  expectAboveAndInside(plain, 'unscaled');
  await page.evaluate(() => {
    const w = document.querySelector('.ck-slate-card')!.parentElement!.parentElement!;
    w.style.transform = 'scale(0.5)';
    w.style.transformOrigin = '0 0';
    w.style.setProperty('--slate-pop-scale', '0.5');
  });
  const n = await page.locator('.ck-slate-card').count();
  for (const i of [0, 1, n - 2, n - 1]) {
    const half = await selectInCard(page, i);
    expect(Math.abs(half.b.width / plain.b.width - 0.5), `card ${i}: half size`).toBeLessThanOrEqual(0.01);
    expectAboveAndInside(half, `card ${i}`);
  }
  // scaled box, popups at full size: the bar at its own size, still just above the words
  await page.evaluate(() => document.querySelector('.ck-slate-card')!.parentElement!.parentElement!.style.removeProperty('--slate-pop-scale'));
  const full = await selectInCard(page, 1);
  expect(full.b.width).toBeCloseTo(plain.b.width, 0);
  expectAboveAndInside(full, 'full size in a scaled box');
});

test('the Slate page: the bar is where it always was @size', async ({ page }) => {
  await page.goto('/calendar/?view=league&layout=slate&date=2026-11-15');
  await expect(page.getByTestId('slate')).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  await setNotes(page, true);
  const field = page.locator('[data-testid="slate"] .ck-slate-card').first().getByTestId('note-text');
  await field.click();
  await page.keyboard.type('fade the road dog tonight');
  const g = await selectIn(page, 9, 17);
  expect(g.b.height).toBeCloseTo(34, 0);
  expect(g.b.top).toBeCloseTo(g.s.top - 34 - 6 >= 4 ? g.s.top - 34 - 6 : g.s.bottom + 6, 1);
  expect(g.b.left).toBeCloseTo(Math.max(4, Math.min(g.s.left, g.vw - 330)), 1);
  await expect(bar(page)).not.toHaveAttribute('style', /scale/);
});
