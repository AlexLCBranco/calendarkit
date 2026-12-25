// CK-172: under the game map one plain line per team says the travel around the game, before the detailed lines; two teams'
// legs over the same stretch are one line in both colours with a label each.
import { expect, test, type Page } from './fixtures';
import { APP } from './app';
import { asOf } from './snapshot';

const DAY = '2026-12-22';
const DET = 'DET · came 1,493 mi (long) from Boston (2 days ago) · after the game flies 755 mi (medium) to Atlanta, about 2 h, plays there tomorrow 21:00 (B2B), clock +1 h';
const OKC = 'OKC · came 755 mi (medium) from Atlanta (2 days ago) · after the game flies 576 mi (medium) to New Orleans, about 1½ h, plays there tomorrow 22:00 (B2B)';

test.beforeEach(async ({ page }, info) => {
  test.skip(!['desktop', 'desktop-xl'].includes(info.project.name), 'the maps: desktop widths');
  await asOf(page, DAY);
  await page.clock.setFixedTime(new Date(`${DAY}T15:00:00Z`));
});

const pin = async (page: Page, a: string, b: string) => {
  await page.locator('[data-testid="league-list"] .ck-card[data-game-id]').filter({ hasText: a }).filter({ hasText: b }).locator('.ck-time').click();
  await page.mouse.move(2, 2);
  await expect(page.getByTestId('league-map')).toHaveAttribute('data-pinned', '');
};
/** How much of the panel and of the key is cut off (px). */
const cut = (page: Page) =>
  page.evaluate(() => ['[data-testid="map-panel"]', '[data-testid="map-legend"]'].map((s) => document.querySelector(s)!).map((e) => Math.max(e.scrollHeight - e.clientHeight, e.scrollWidth - e.clientWidth)));

test('All teams, List: DET @ OKC says both teams\' travel first thing under the map, nothing cut off @size', async ({ page }) => {
  await page.goto(`${APP}?view=league&layout=list&date=${DAY}`);
  await expect(page.locator('.ck-map-svg')).toBeVisible();
  await pin(page, 'DET', 'OKC');
  const says = page.getByTestId('map-panel').getByTestId('travel-line');
  await expect(says).toHaveText([DET, OKC]);
  expect(await page.getByTestId('map-panel').evaluate((e) => [...e.children].map((c) => c.className.split(' ')[0]))).toEqual(['ck-tv-say', 'ck-tv-say', 'ck-tv-head', 'ck-tv-team', 'ck-tv-team']);
  // the colour is on the tag only
  const [line, tag] = await says.first().evaluate((e) => [getComputedStyle(e).color, getComputedStyle(e.querySelector('.ck-tv-tri')!).color]);
  expect(tag).toBe('rgb(255, 122, 184)');
  expect(line).not.toBe(tag);
  await expect(page.getByTestId('map-legend').getByTestId('map-flight-note')).toHaveText('flight times are estimates');
  expect(Math.max(...(await cut(page)))).toBeLessThanOrEqual(0);
});

test("the owner's window: DET to Atlanta and OKC from Atlanta are one line in both colours, a label each @size", async ({ page }) => {
  await page.setViewportSize({ width: 1900, height: 870 });
  await page.goto(`${APP}?view=league&layout=list&date=${DAY}`);
  await expect(page.locator('.ck-map-svg')).toBeVisible();
  await pin(page, 'DET', 'OKC');
  await page.waitForTimeout(500); // the zoom's transition
  const map = page.getByTestId('league-map');
  await expect(map.locator('[data-pair]')).toHaveCount(2);
  // the middles of the two lines, on screen
  const mids = await map.locator('[data-pair]').evaluateAll((els) =>
    els.map((e) => {
      const p = e as SVGPathElement;
      const q = p.getPointAtLength(p.getTotalLength() / 2).matrixTransform(p.getScreenCTM()!);
      return { x: q.x, y: q.y };
    }),
  );
  const apart = Math.hypot(mids[0]!.x - mids[1]!.x, mids[0]!.y - mids[1]!.y);
  expect(apart).toBeGreaterThan(3.5);
  expect(apart).toBeLessThan(7);
  const [a, b] = await Promise.all(['DET:next', 'OKC:prev'].map(async (k) => (await map.locator(`[data-dist="${k}"]`).boundingBox())!));
  expect(a!.x + a!.width <= b!.x || b!.x + b!.width <= a!.x || a!.y + a!.height <= b!.y || b!.y + b!.height <= a!.y).toBe(true);
  expect(Math.max(...(await cut(page)))).toBeLessThanOrEqual(0);
});

test('One team, List: the same two lines, the open team first; nothing cut off', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop-xl', 'the Team map needs the room');
  await page.goto(`${APP}?view=team&layout=list&team=OKC`);
  await expect(page.getByTestId('map-panel').getByTestId('travel-line')).toHaveText([OKC, DET]);
  await expect(page.getByTestId('map-legend').getByTestId('map-flight-note')).toHaveCount(1);
  expect(Math.max(...(await cut(page)))).toBeLessThanOrEqual(0);
});
