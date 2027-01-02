// CK-66: every popup of the Slate kit is drawn at the scale `--slate-pop-scale` gives it (set on the hovered element or
// a parent; none = 1), and is placed by its drawn size: still next to what was hovered, still inside the window. On the
// Slate's part (slate.html, what the whiteboard's Slate widget is built from): the tip and the game-links window; the
// streak popup on the site's Slate (the part leaves it to its host).
import { expect, test, type Page } from './fixtures';
import { APP } from './app';

const NOW = new Date('2026-11-15T15:00:00Z');
const DAY = '2026-11-02'; // 15 games: tips, streaks, every card's game button

test.beforeEach(async ({ page }, info) => {
  test.skip(!['desktop', 'desktop-xl'].includes(info.project.name), 'desktop only');
  await page.clock.setFixedTime(NOW);
});

const PART = `slate.html?date=${DAY}&notes=0`;
const SITE = `?view=league&layout=slate&date=${DAY}`;
const load = async (page: Page, url: string) => {
  await page.goto(`${APP}${url}`);
  await expect(page.locator('.ck-slate-card').first()).toBeVisible();
  await page.mouse.move(0, 0);
};

const POPUPS = [
  { name: 'tip', url: PART, target: '[data-testid="slate-widget"] [data-tip]:not([data-streak]):not([data-streak] *):not(:has([data-tip]))' /* not one with another tip inside it: CK-204's count has its own */, popup: 'tooltip' },
  { name: 'streak popup', url: SITE, target: '.ck-slate-card [data-streak]', popup: 'streak-popup' },
  { name: 'game-links window', url: PART, target: '[data-testid="game-menu"]', popup: 'game-links-popup' },
] as const;

/** Sets the property on the cards' grid (a parent of every target). */
const setScale = (page: Page, s: string | null) =>
  page.locator('.ck-slate-card').first().evaluate((c, v) => {
    const w = c.parentElement!;
    if (v === null) w.style.removeProperty('--slate-pop-scale');
    else w.style.setProperty('--slate-pop-scale', v);
  }, s);

/** Hovers the `which` (first / rightmost) target and gives back its rect, the popup's drawn rect and transform. */
async function open(page: Page, p: (typeof POPUPS)[number], which: 'first' | 'right') {
  await page.mouse.move(0, 0);
  await expect(page.getByTestId(p.popup)).toHaveCount(0, { timeout: 3000 });
  const targets = page.locator(p.target);
  let i = 0;
  if (which === 'right') {
    const rights = await targets.evaluateAll((els) => els.map((e) => e.getBoundingClientRect().right));
    i = rights.indexOf(Math.max(...rights));
  }
  const t = targets.nth(i);
  await t.scrollIntoViewIfNeeded();
  await t.hover();
  const pop = page.getByTestId(p.popup);
  await expect(pop).toBeVisible();
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  const el = (await t.boundingBox())!;
  const box = await pop.evaluate((e) => {
    const r = e.getBoundingClientRect();
    return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width, transform: getComputedStyle(e).transform, vw: document.documentElement.clientWidth, vh: innerHeight };
  });
  return { el: { left: el.x, right: el.x + el.width, top: el.y, bottom: el.y + el.height }, pop: box };
}

/** Next to its element: 6 px below or above it, overlapping it across. */
function expectNextTo({ el, pop }: Awaited<ReturnType<typeof open>>) {
  const gap = Math.min(Math.abs(pop.top - el.bottom - 6), Math.abs(el.top - pop.bottom - 6));
  expect(gap).toBeLessThanOrEqual(1.5);
  expect(pop.left).toBeLessThan(el.right);
  expect(pop.right).toBeGreaterThan(el.left);
}

/** Fully inside the window (8 px margins across, 4 down). */
function expectInside({ pop }: Awaited<ReturnType<typeof open>>) {
  expect(pop.left).toBeGreaterThanOrEqual(7.5);
  expect(pop.right).toBeLessThanOrEqual(pop.vw - 7.5);
  expect(pop.top).toBeGreaterThanOrEqual(0);
  expect(pop.bottom).toBeLessThanOrEqual(pop.vh);
}

for (const p of POPUPS) {
  test(`${p.name}: --slate-pop-scale 0.5 draws it half as wide, next to its element; none leaves it as it was @size`, async ({ page }) => {
    await load(page, p.url);
    const plain = await open(page, p, 'first');
    expect(plain.pop.transform).toBe('none');
    expectNextTo(plain);

    await setScale(page, '0.5');
    const half = await open(page, p, 'first');
    expect(Math.abs(half.pop.width / plain.pop.width - 0.5)).toBeLessThanOrEqual(0.01);
    expectNextTo(half);
    expectInside(half);

    await setScale(page, null);
    const back = await open(page, p, 'first');
    expect(back.pop.transform).toBe('none');
    expect(back.pop.width).toBeCloseTo(plain.pop.width, 0);
  });

  test(`${p.name}: scaled, near the window's right edge it stays fully visible @size`, async ({ page }) => {
    await load(page, p.url);
    for (const s of ['0.5', '1.5']) {
      await setScale(page, s);
      const r = await open(page, p, 'right');
      expectInside(r);
      expectNextTo(r);
    }
  });
}

test('the property set on a parent reaches the popup; a bad value counts as none @size', async ({ page }) => {
  await load(page, PART);
  await page.evaluate(() => document.body.style.setProperty('--slate-pop-scale', '0.5'));
  const half = await open(page, POPUPS[2], 'first');
  expect(half.pop.transform).toMatch(/^matrix\(0\.5, 0, 0, 0\.5/);
  await page.evaluate(() => document.body.style.setProperty('--slate-pop-scale', 'big'));
  const bad = await open(page, POPUPS[2], 'first');
  expect(bad.pop.transform).toBe('none');
});
