// CK-140: the Slate has no side panel: its cards fill the page (three columns on the owner's screen, notes hidden), and
// the night's spots are one line above them, notes hidden or shown: the Spots page's counts, without those at 0, each
// opening the Spots page on that day showing that spot.
import { expect, test, type Page } from './fixtures';
import { APP } from './app';
import { setNotes } from './nav';

const NOW = new Date('2026-11-15T15:00:00Z');
const DAY = '2026-11-16'; // no team in the 4th game of a road trip: one spot at 0
const line = (page: Page) => page.getByTestId('slate-spots');
const cards = (page: Page) => page.locator('[data-testid="slate"] .ck-slate-card');

test.beforeEach(async ({ page }, info) => {
  test.skip(!['desktop', 'desktop-xl'].includes(info.project.name), 'desktop only: the Slate');
  await page.clock.setFixedTime(NOW);
});

/** The Spots page's own counts for the day. */
async function countsOf(page: Page) {
  await page.goto(`${APP}?view=league&layout=spots&date=${DAY}`);
  await expect(page.getByTestId('spots')).toBeVisible();
  return page.locator('[data-testid^="spot-chip-"]').evaluateAll((bs) => Object.fromEntries(bs.map((b) => [b.getAttribute('data-testid')!.replace('spot-chip-', ''), Number(b.getAttribute('data-count'))])));
}

test('no side panel; the spots line above the cards with the Spots page\'s counts, zeros left out, notes hidden and shown @size', async ({ page }) => {
  const counts = await countsOf(page);
  const want = Object.fromEntries(Object.entries(counts).filter(([, n]) => n > 0));
  expect(Object.keys(want).length).toBeGreaterThan(0);
  expect(Object.keys(want).length, 'a day with a spot at 0').toBeLessThan(6);
  await page.goto(`${APP}?view=league&layout=slate&date=${DAY}`);
  for (const notes of [false, true]) {
    await setNotes(page, notes);
    await expect(line(page)).toBeVisible();
    await expect(page.getByTestId('slate-panel')).toHaveCount(0);
    const shown = await line(page).locator('button').evaluateAll((bs) => Object.fromEntries(bs.map((b) => [b.getAttribute('data-testid')!.replace('slate-spot-', ''), Number(b.querySelector('b')!.textContent)])));
    expect(shown).toEqual(want);
    // one line, above the cards
    const box = (await line(page).boundingBox())!;
    expect(box.height).toBeLessThan(24);
    expect(box.y + box.height).toBeLessThanOrEqual((await cards(page).first().boundingBox())!.y);
  }
});

test('a click opens the Spots page on that day, showing that spot\'s teams; Back returns to the Slate', async ({ page }) => {
  await page.goto(`${APP}?view=league&layout=slate&date=${DAY}`);
  const spot = line(page).getByTestId('slate-spot-b2b2');
  const n = Number(await spot.getAttribute('data-count'));
  await spot.click();
  await expect(page).toHaveURL(/layout=spots/);
  await expect(page.getByTestId('spots')).toHaveAttribute('data-day', DAY);
  await expect(page.getByTestId('spot-chip-b2b2')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('spot-row')).toHaveCount(n);
  await page.goBack();
  await expect(line(page)).toBeVisible();
});

test("the cards fill the page's width: three columns on the owner's screen with notes hidden, the busiest night without scrolling", async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop-xl', 'sizes set here');
  for (const [width, cols] of [[1900, 3], [1880, 3], [1600, 2]] as const) {
    await page.setViewportSize({ width, height: 870 });
    await page.goto(`${APP}?view=league&layout=slate&date=2026-11-02`);
    await expect(cards(page).first()).toBeVisible();
    await setNotes(page, false);
    const r = await page.getByTestId('slate').evaluate((s) => {
      const b = s.getBoundingClientRect();
      const cs = [...s.querySelectorAll('.ck-slate-card')].map((c) => c.getBoundingClientRect());
      return { cols: new Set(cs.map((c) => Math.round(c.left))).size, left: Math.min(...cs.map((c) => c.left)) - b.left, right: b.right - Math.max(...cs.map((c) => c.right)), over: s.scrollHeight - s.clientHeight, page: document.querySelector('.ck-slate')!.clientWidth - s.clientWidth };
    });
    expect(r.cols, `${width}`).toBe(cols);
    expect([r.left, r.right, r.page].map(Math.round), `${width}`).toEqual([1, 1, 0]);
    if (cols === 3) expect(r.over).toBe(0);
  }
});
