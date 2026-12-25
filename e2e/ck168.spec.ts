// CK-168: a Road trip tag's pop-up has the trip on a small map under its day squares: a dot per city, a line per leg with
// its distance, the game it was opened from ringed; a Homestand's has none. The pop-up never leaves the screen.
import { expect, test, type Locator, type Page } from './fixtures';
import { APP } from './app';
import { asOf } from './snapshot';

test.beforeEach(async ({ page }, info) => {
  test.skip(!['desktop', 'desktop-xl'].includes(info.project.name), 'desktop widths');
  await asOf(page, '2026-12-14');
  await page.clock.setFixedTime(new Date('2026-12-14T15:00:00Z'));
});

const open = async (page: Page, search: string, w = 1900, h = 870) => {
  await page.setViewportSize({ width: w, height: h });
  await page.goto(`${APP}?${search}`);
  await expect(page.locator('.ck-root')).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
};
const tip = (page: Page) => page.getByTestId('tooltip');
const map = (page: Page) => tip(page).getByTestId('run-map');
const label = (page: Page, kind: 'road' | 'home') => page.locator(`[data-testid="run-label"][data-run="${kind}"]`);
/** Hovers `el` after closing whatever is open; its pop-up is on screen. */
const hover = async (page: Page, el: Locator) => {
  await page.mouse.move(2, 2);
  await expect(tip(page)).toHaveCount(0);
  await el.scrollIntoViewIfNeeded();
  await el.hover();
  await expect(tip(page).getByTestId('tip-days')).toBeVisible();
};
const inside = async (page: Page) => {
  const b = (await tip(page).boundingBox())!;
  const v = page.viewportSize()!;
  expect(b.x, 'left').toBeGreaterThanOrEqual(0);
  expect(b.y, 'top').toBeGreaterThanOrEqual(0);
  expect(b.x + b.width, 'right').toBeLessThanOrEqual(v.width);
  expect(b.y + b.height, 'bottom').toBeLessThanOrEqual(v.height);
};
/** The cities the pop-up's own text names, in order, without repeats. */
const cities = async (page: Page) => {
  const line = (await tip(page).evaluate((t) => t.firstChild!.textContent!)).split('\n').find((l) => l.includes(' → '))!;
  return [...new Set(line.split(' → '))];
};

for (const [name, search] of [
  ['the month', 'view=team&layout=calendar&team=ORL&date=2026-12-14'],
  ['the Team List', 'view=team&layout=list&team=ORL&date=2026-12-14'],
  ['two weeks', 'view=team&layout=calendar&team=GSW&date=2026-12-14&span=2w'],
] as const)
  test(`${name}: a road trip's pop-up has a dot per city and a line with a distance per leg @size`, async ({ page }) => {
    await open(page, search);
    await hover(page, label(page, 'road').first());
    await expect(map(page).getByTestId('run-stop').first()).toBeAttached();
    const want = await cities(page);
    const dots = await map(page).locator('[data-testid="run-stop"]:not([data-games="0"])').evaluateAll((d) => d.map((e) => (e as HTMLElement).dataset.city!));
    expect(dots.sort()).toEqual([...want].sort());
    const legs = await map(page).getByTestId('run-leg').evaluateAll((l) => l.map((e) => [e.getAttribute('data-from')!, e.getAttribute('data-to')!]));
    expect(legs.length).toBeGreaterThanOrEqual(want.length - 1);
    // in order: each leg starts where the one before ended
    legs.slice(1).forEach(([from], i) => expect(from).toBe(legs[i]![1]));
    expect(legs.at(-1)![1]).toBe(want.at(-1));
    const miles = await map(page).getByTestId('run-miles').allInnerTexts();
    expect(miles).toHaveLength(legs.length);
    for (const m of miles) expect(m).toMatch(/^[\d,]+ mi$/);
    await expect(map(page).locator('[data-here]')).toHaveCount(1);
    // every label can be read: inside the frame, none over another
    const boxes = await map(page).evaluate((m) => {
      const f = m.getBoundingClientRect();
      return [...m.querySelectorAll('.ck-map-label')].map((e) => e.getBoundingClientRect()).map((r) => [r.left - f.left, r.top - f.top, f.right - r.right, f.bottom - r.bottom, r.left, r.top, r.right, r.bottom]);
    });
    for (const b of boxes) expect(Math.min(...b.slice(0, 4))).toBeGreaterThanOrEqual(0);
    boxes.forEach((a, i) => boxes.slice(i + 1).forEach((b) => expect(a[4]! < b[6]! && b[4]! < a[6]! && a[5]! < b[7]! && b[5]! < a[7]!, `${a} over ${b}`).toBe(false)));
    await inside(page);
  });

test('the game the pop-up was opened from is the ringed place; km by the switch', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('ck:distance:v1', 'km'));
  await open(page, 'view=team&layout=calendar&team=ORL&date=2026-12-14');
  const n = Math.min(3, await label(page, 'road').count());
  for (let i = 0; i < n; i++) {
    const el = label(page, 'road').nth(i);
    await hover(page, el);
    const here = tip(page).locator('.ck-tip-tonight .ck-tip-match');
    await expect(map(page).locator('[data-opened]')).toHaveText((await here.innerText()).replace(/^@\s*/, ''));
    await expect(map(page).getByTestId('run-miles').first()).toHaveText(/^[\d,]+ km$/);
  }
});

test('a homestand\'s pop-up has no map, nor has a stretch\'s', async ({ page }) => {
  await open(page, 'view=team&layout=calendar&team=ORL&date=2026-12-14');
  await hover(page, label(page, 'home').first());
  await expect(tip(page)).toContainText('Homestand');
  await expect(tip(page).getByTestId('tip-under')).toHaveCount(0);
  const stretch = page.locator('[data-tip-days]:not([data-run])').first();
  await hover(page, stretch);
  await expect(tip(page).getByTestId('tip-under')).toHaveCount(0);
});

test('Spots: the same map in its Road trip pop-up', async ({ page }) => {
  await open(page, 'view=league&layout=spots&date=2026-12-16');
  await hover(page, page.locator('.ck-spots-run .ck-spot-road').first());
  await expect(map(page).getByTestId('run-leg').first()).toBeAttached();
});

for (const h of [870, 600, 420])
  test(`every road tag of a month, ${h} px high: the pop-up stays on the screen, the map never moves it @size`, async ({ page }) => {
    await open(page, 'view=team&layout=calendar&team=ORL&date=2026-12-14', 1900, h);
    const n = await label(page, 'road').count();
    expect(n).toBeGreaterThan(2);
    for (let i = 0; i < n; i++) {
      await hover(page, label(page, 'road').nth(i));
      const before = await tip(page).boundingBox();
      if (await tip(page).getByTestId('tip-under').isVisible()) await expect(map(page).getByTestId('run-stop').first()).toBeAttached();
      // the map filled the room kept for it: nothing moved
      expect(await tip(page).boundingBox()).toEqual(before);
      if (h >= 600) await inside(page);
    }
  });
