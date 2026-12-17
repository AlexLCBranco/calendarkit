// CK-101: the Slate page's right-hand panel in the band the cards leave (notes hidden): Spots, short (the six count chips,
// each with its teams' codes under it; a click outlines that chip's cards, a second click clears; "All Spots ›" opens the
// Spots page on the same day), and under it the night's map with the back-to-back trips drawn. Under 170 px no map, under
// 140 px no panel; the map is dropped when both don't fit the height. The cards keep their size and place; no new
// scrollbar. Notes shown: the cards fill the width, no band, no panel.
import { expect, test, type Page } from './fixtures';
import { setNotes } from './nav';

const NOW = new Date('2026-11-15T15:00:00Z');
const DAY = '2026-11-15';
// the notes-hidden card with CK-91's column (ck91.spec.ts), and its height
const CARD = 561;
const HEIGHT = 78;

const cards = (page: Page) => page.locator('[data-testid="slate"] .ck-slate-card');
const panel = (page: Page) => page.getByTestId('slate-panel');
const rects = (page: Page) => cards(page).evaluateAll((cs) => cs.map((c) => { const r = c.getBoundingClientRect(); return [r.x, r.y, r.width, r.height]; }));

async function open(page: Page, size: { width: number; height: number }) {
  await page.setViewportSize(size);
  await page.clock.setFixedTime(NOW);
  await page.goto(`/calendar/?view=league&layout=slate&date=${DAY}`);
  await expect(cards(page).first()).toBeVisible();
  await setNotes(page, false);
}

/** No page scrollbar either way, the cards' scroller none sideways. */
async function noScrollbars(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth && document.documentElement.scrollHeight <= innerHeight)).toBe(true);
  expect(await page.getByTestId('slate').evaluate((s) => s.scrollWidth <= s.clientWidth)).toBe(true);
}

/** The panel sits in the band: right of every card, inside the page, from the cards' first row; nothing overlaps. */
async function inBand(page: Page) {
  const [p, section] = await Promise.all([panel(page).boundingBox(), page.locator('.ck-slate').boundingBox()]);
  const cs = await rects(page);
  const right = Math.max(...cs.map(([x, , w]) => x! + w!));
  const top = Math.min(...cs.map(([, y]) => y!));
  const head = (await page.locator('[data-testid="slate"] .ck-slate-header').boundingBox())!;
  expect(p!.x).toBeGreaterThanOrEqual(right);
  expect(p!.x + p!.width).toBeLessThanOrEqual(section!.x + section!.width + 0.5);
  expect(Math.abs(p!.y - head.y)).toBeLessThanOrEqual(1); // the Slate's first row (its header line)
  expect(top).toBeGreaterThan(head.y);
  // the band filled: the panel's right edge at the page's, its left within the gap (and a scrollbar) of the cards
  expect(section!.x + section!.width - (p!.x + p!.width)).toBeLessThanOrEqual(1);
  expect(p!.x - right).toBeLessThanOrEqual(30);
}

test.describe('CK-101 the Slate panel', () => {
  test.beforeEach(({}, info) => test.skip(info.project.name !== 'desktop-xl', 'one viewport set per test (sizes set here)'));

  test('1920: the panel fills the narrow band (Spots only), the cards keep their size and place', async ({ page }) => {
    await open(page, { width: 1920, height: 1080 });
    await expect(panel(page)).toBeVisible();
    await inBand(page);
    // the narrow band (about 160 px): the map is dropped, Spots stays
    await expect(page.getByTestId('slate-map')).toHaveCount(0);
    for (const [, , w, h] of await rects(page)) {
      expect(w).toBe(CARD);
      expect(h).toBe(HEIGHT);
    }
    // the reference place: 3 columns from the page's left edge, sharing one border (CK-7)
    const cs = await rects(page);
    const x0 = cs[0]![0]!;
    cs.forEach(([x], i) => expect(x).toBeCloseTo(x0 + (i % 3) * (CARD - 1), 1));
    expect(await page.locator('[data-testid="slate"] .ck-slate-grid').getAttribute('data-cols')).toBe('3');
    await noScrollbars(page);
    // six chips, each with its count; a chip's teams under it; a 0 chip greyed with no teams
    const items = panel(page).locator('li');
    await expect(items).toHaveCount(6);
    for (let i = 0; i < 6; i++) {
      const li = items.nth(i);
      const n = Number(await li.getAttribute('data-count'));
      await expect(li.getByRole('button')).toContainText(`(${n})`);
      if (n) {
        await expect(li.getByRole('button')).toBeEnabled();
        expect((await li.locator('.ck-slate-side-teams').innerText()).trim().split(/\s+/)).toHaveLength(n);
      } else {
        await expect(li.getByRole('button')).toBeDisabled();
        await expect(li.locator('.ck-slate-side-teams')).toHaveCount(0);
      }
    }
  });

  test('a chip click outlines its cards; a second click clears; "All Spots ›" opens the Spots page on that day', async ({ page }) => {
    await open(page, { width: 1920, height: 1080 });
    const li = panel(page).getByTestId('slate-panel-b2b2');
    const teams = (await li.locator('.ck-slate-side-teams').innerText()).trim().split(/\s+/);
    await li.getByRole('button').click();
    await expect(li.getByRole('button')).toHaveAttribute('aria-pressed', 'true');
    const outlined = page.locator('[data-testid="slate"] .ck-slate-card.ck-slate-spot');
    // this night's one 2nd-night team: Dallas (@ Boston) — its card only
    expect(teams).toEqual(['DAL']);
    await expect(outlined).toHaveCount(1);
    await expect(outlined).toContainText('Mavericks');
    expect(await outlined.evaluateAll((cs) => cs.map((c) => getComputedStyle(c).outlineStyle))).toEqual(teams.map(() => 'solid'));
    const before = await rects(page);
    await li.getByRole('button').click();
    await expect(outlined).toHaveCount(0);
    expect(await rects(page)).toEqual(before); // the outline moves nothing
    await panel(page).getByTestId('slate-panel-all').click();
    await expect(page).toHaveURL(/layout=spots/);
    await expect(page.getByTestId('spots')).toHaveAttribute('data-day', DAY);
  });

  test('1600: Spots and the map with the B2B trips; the map drops first when the height runs out', async ({ page }) => {
    await open(page, { width: 1600, height: 1000 });
    await expect(panel(page)).toBeVisible();
    await inBand(page);
    const map = page.getByTestId('slate-map');
    await expect(map).toBeVisible();
    // the night's arenas lit (one dot per game), the back-to-back trips drawn
    await expect(map.locator('[data-map-game]')).toHaveCount(await cards(page).count());
    expect(Number(await page.getByTestId('slate-side-map').getAttribute('data-b2b-lines'))).toBeGreaterThan(0);
    await expect(map.locator('[data-testid="map-travel"] path.ck-tv-line')).toHaveCount(Number(await page.getByTestId('slate-side-map').getAttribute('data-b2b-lines')));
    // hover a dot for the game
    expect(await map.locator('[data-map-game]').first().getAttribute('title')).toMatch(/^\w+ @ \w+ · /);
    // the map as wide as the panel, inside the page's height
    const [p, m] = await Promise.all([panel(page).boundingBox(), map.boundingBox()]);
    expect(Math.abs(m!.width - p!.width)).toBeLessThanOrEqual(1);
    expect(p!.y + p!.height).toBeLessThanOrEqual(1000);
    await noScrollbars(page);
    // a lower window: Spots and the map no longer fit, the map goes, Spots stays
    await page.setViewportSize({ width: 1600, height: 650 });
    await expect(map).toHaveCount(0);
    await expect(panel(page)).toBeVisible();
    await noScrollbars(page);
  });

  test('under 140 px (1280) no panel; notes shown (the cards fill the width) no panel', async ({ page }) => {
    await open(page, { width: 1280, height: 900 });
    await expect(page.locator('[data-testid="slate"] .ck-slate-grid')).toHaveAttribute('data-cols', '2');
    await expect(panel(page)).toHaveCount(0);
    await page.setViewportSize({ width: 1920, height: 1080 });
    await expect(panel(page)).toBeVisible();
    await setNotes(page, true);
    await expect(panel(page)).toHaveCount(0);
    await noScrollbars(page);
  });
});
