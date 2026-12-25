// CK-67: the kit's live copy (slate.html?copy=1: what the whiteboard's Slate widget shows, SlateCopy editNotes /
// NoteLive) has the Slate page's marks spot: faint eyes with no mark, the set marks' icons otherwise, a click opens the
// same menu, saved with the note (a reload keeps them), the card never grows, the note never opens for typing. Inside a
// host that draws the Slate scaled (a transform on a parent, `--slate-pop-scale`) the menu opens next to the spot, inside
// the window, at that scale. A copied image keeps the set marks only (e2e/ck55.spec.ts, the site's copy).
import { expect, test, type Page } from './fixtures';
import { APP } from './app';

const NOW = new Date('2026-11-15T15:00:00Z');
const KEY = 'ck:notes:v1';
const URL_ = `${APP}slate.html?date=2026-11-16&copy=1`;

test.beforeEach(async ({ page }, info) => {
  test.skip(!['desktop', 'desktop-xl'].includes(info.project.name), 'desktop only: the Slate');
  await page.clock.setFixedTime(NOW);
});

const card = (page: Page, i: number) => page.locator('.ck-slate-card').nth(i);
const spot = (page: Page, i: number) => card(page, i).getByTestId('marks-spot');
const menu = (page: Page) => page.getByTestId('marks-menu');
const stored = (page: Page) => page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? '{}'), KEY);
const cardBoxes = (page: Page) => page.locator('.ck-slate-card').evaluateAll((cs) => cs.map((c) => c.getBoundingClientRect().toJSON() as DOMRect));

async function load(page: Page) {
  await page.goto(URL_);
  await expect(card(page, 0)).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
}

test('live copy: faint eyes on a card with no marks; set and clear each mark; a reload keeps them; no card grows; the note never opens @size', async ({ page }) => {
  await load(page);
  const n = await page.locator('.ck-slate-card').count();
  expect(n).toBeGreaterThan(1);
  // every card: a clickable spot with the faint eyes, under the label and ⇄
  await expect(page.getByTestId('marks-spot')).toHaveCount(n);
  for (let i = 0; i < n; i++) {
    await expect(spot(page, i).locator('.ck-mark-faint')).toHaveCount(1);
    await expect(spot(page, i)).toHaveJSProperty('tagName', 'BUTTON');
    const s = (await spot(page, i).boundingBox())!;
    const sw = (await card(page, i).getByTestId('note-switch').boundingBox())!;
    const c = (await card(page, i).boundingBox())!;
    expect(s.y, `card ${i}: under ⇄`).toBeGreaterThanOrEqual(sw.y + sw.height - 0.5);
    expect(s.x + s.width, `card ${i}: inside the card`).toBeLessThanOrEqual(c.x + c.width);
  }
  const before = await cardBoxes(page);
  const id = await card(page, 0).getAttribute('data-game-id');

  // each mark on its own: set, then clear
  await spot(page, 0).click();
  await expect(menu(page)).toBeVisible();
  for (const m of ['will-live', 'will-rec', 'watched-live', 'watched-rec', 'stay-away', 'one-bet']) {
    await menu(page).getByTestId(`mark-${m}`).click();
    await expect(spot(page, 0)).toHaveAttribute('data-marks', new RegExp(`(^| )${m}( |$)`));
    await menu(page).getByTestId(`mark-${m}`).click();
    await expect(spot(page, 0)).not.toHaveAttribute('data-marks', new RegExp(`(^| )${m}( |$)`));
  }
  // the parts
  await menu(page).getByTestId('mark-will-live').click();
  await menu(page).getByTestId('mark-part-2h').click();
  await expect(spot(page, 0)).toHaveAttribute('data-marks', 'will-live part-2h');
  await menu(page).getByTestId('mark-whole').click();
  await expect(spot(page, 0)).toHaveAttribute('data-marks', 'will-live');
  await menu(page).getByTestId('mark-part-4q').click();
  await menu(page).getByTestId('mark-stay-away').click();
  await menu(page).getByTestId('mark-one-bet').click();
  await expect(spot(page, 0)).toHaveAttribute('data-marks', 'will-live part-4q stay-away one-bet');
  // pressing the spot or the menu never opened the note
  await expect(page.locator('.ck-gnote-rich')).toHaveCount(0);
  // Escape closes; the set marks' icons, no faint eyes
  await page.keyboard.press('Escape');
  await expect(menu(page)).toHaveCount(0);
  await expect(spot(page, 0).locator('.ck-mark-faint')).toHaveCount(0);
  await expect(spot(page, 0).locator('svg')).toHaveCount(3);
  expect(await cardBoxes(page)).toEqual(before);
  await expect.poll(async () => (await stored(page))[id!]?.marks).toEqual(['will-live', 'part-4q', 'stay-away', 'one-bet']);

  // a reload keeps them
  await load(page);
  await expect(spot(page, 0)).toHaveAttribute('data-marks', 'will-live part-4q stay-away one-bet');

  // a click outside closes; a scroll closes
  await spot(page, 0).click();
  await expect(menu(page)).toBeVisible();
  await page.mouse.click(5, 5);
  await expect(menu(page)).toHaveCount(0);
  await spot(page, 0).click();
  await expect(menu(page)).toBeVisible();
  await page.evaluate(() => document.dispatchEvent(new Event('scroll')));
  await expect(menu(page)).toHaveCount(0);

  // clear them all again
  await spot(page, 0).click();
  for (const m of ['will-live', 'stay-away', 'one-bet']) await menu(page).getByTestId(`mark-${m}`).click();
  await expect(spot(page, 0)).not.toHaveAttribute('data-marks');
  await page.keyboard.press('Escape');
  await expect(spot(page, 0).locator('.ck-mark-faint')).toHaveCount(1);
  await expect.poll(async () => (await stored(page))[id!]?.marks).toBeUndefined();
});

test('live copy: a mark set while the note is open for typing; the menu stays open', async ({ page }) => {
  await load(page);
  await card(page, 1).getByTestId('note').click();
  await expect(page.locator('.ck-gnote-rich')).toBeFocused();
  await spot(page, 1).click();
  await expect(menu(page)).toBeVisible();
  await menu(page).getByTestId('mark-one-bet').click();
  await expect(menu(page)).toBeVisible();
  await expect(spot(page, 1)).toHaveAttribute('data-marks', 'one-bet');
  await page.keyboard.press('Escape');
  await expect(menu(page)).toHaveCount(0);
});

/** Opens the menu of card `i` and gives back the spot's rect and the menu's drawn rect. */
async function openMenu(page: Page, i: number) {
  await spot(page, i).click();
  await expect(menu(page)).toBeVisible();
  const s = (await spot(page, i).boundingBox())!;
  const m = await menu(page).evaluate((e) => {
    const r = e.getBoundingClientRect();
    // on top of everything: a grid of points across it all hit the menu (not the next card's corner)
    let covered = 0;
    for (let x = 0.05; x < 1; x += 0.1) for (let y = 0.05; y < 1; y += 0.1) if (!e.contains(document.elementFromPoint(r.left + r.width * x, r.top + r.height * y))) covered++;
    return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width, vw: document.documentElement.clientWidth, vh: innerHeight, covered };
  });
  await page.keyboard.press('Escape');
  await expect(menu(page)).toHaveCount(0);
  return { s: { left: s.x, right: s.x + s.width, top: s.y, bottom: s.y + s.height }, m };
}

function expectNextToAndInside({ s, m }: Awaited<ReturnType<typeof openMenu>>) {
  expect(m.covered, 'nothing drawn over the menu').toBe(0);
  const gap = Math.min(Math.abs(m.top - s.bottom - 4), Math.abs(s.top - m.bottom - 4));
  expect(gap, 'right under (or over) the spot').toBeLessThanOrEqual(1.5);
  expect(m.left).toBeLessThan(s.right);
  expect(m.right).toBeGreaterThan(s.left);
  expect(m.left).toBeGreaterThanOrEqual(0);
  expect(m.right).toBeLessThanOrEqual(m.vw);
  expect(m.top).toBeGreaterThanOrEqual(0);
  expect(m.bottom).toBeLessThanOrEqual(m.vh);
}

test('inside a box drawn at scale(0.5) with --slate-pop-scale 0.5: the menu is half size, next to the spot, inside the window @size', async ({ page }) => {
  await load(page);
  const plain = await openMenu(page, 0);
  expectNextToAndInside(plain);
  // the whiteboard: a transform on the widget's box (fixed is then relative to it) and the property
  await page.evaluate(() => {
    const w = document.querySelector('.ck-slate-card')!.parentElement!.parentElement!;
    w.style.transform = 'scale(0.5)';
    w.style.transformOrigin = '0 0';
    w.style.setProperty('--slate-pop-scale', '0.5');
  });
  const n = await page.locator('.ck-slate-card').count();
  for (const i of [0, 1, n - 2, n - 1]) {
    const half = await openMenu(page, i);
    expect(Math.abs(half.m.width / plain.m.width - 0.5), `card ${i}: half size`).toBeLessThanOrEqual(0.01);
    expectNextToAndInside(half);
  }
  // scaled box, popups at full size: the menu at its own size, still next to the spot
  await page.evaluate(() => document.querySelector('.ck-slate-card')!.parentElement!.parentElement!.style.removeProperty('--slate-pop-scale'));
  const full = await openMenu(page, 1);
  expect(full.m.width).toBeCloseTo(plain.m.width, 0);
  expectNextToAndInside(full);
});

test('the Slate page keeps its own spot (not the copy\'s)', async ({ page }) => {
  await page.goto(`${APP}slate.html?date=2026-11-16`);
  await expect(card(page, 0)).toBeVisible();
  await expect(page.locator('.ck-marks-live')).toHaveCount(0);
  await expect(page.locator('.ck-marks-static')).toHaveCount(0);
  await expect(spot(page, 0).locator('.ck-mark-faint')).toHaveCount(1);
});
