// CK-195: "The trip" in words beside a stretch's route map. TOR, Dec 27 2026 to Jan 9 2027: from Orlando, a home stand,
// Cleveland and back.
import { expect, test, type Page } from './fixtures';
import { APP } from './app';

test.beforeEach(({}, info) => test.skip(!['desktop', 'desktop-xl'].includes(info.project.name), 'desktop widths'));

async function open(page: Page, search = 'team=TOR&on=2026-12-28&span=2w') {
  await page.clock.setFixedTime(new Date('2026-12-28T15:00:00Z'));
  await page.goto(`${APP}?view=team&layout=calendar&${search}`);
  await expect(page.getByTestId('trip')).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
}

test('a line per trip and stay, the total of the title; a line lights its leg, a leg its line @size', async ({ page }) => {
  await open(page);
  await expect(page.getByTestId('trip-line')).toHaveText([
    'Sat, Dec 26: played in Orlando.',
    'Sun, Dec 27: flies Orlando → Toronto, 1,050 mi.',
    'Mon, Dec 28 to Sun, Jan 3: home, 4 games, no travel.',
    'Mon, Jan 4: flies Toronto → Cleveland, 189 mi. Plays there Tue, Jan 5.',
    'Wed, Jan 6: flies Cleveland → Toronto, 189 mi.',
    'Thu, Jan 7 and Fri, Jan 8: home, 2 games on back-to-back nights.',
  ]);
  await expect(page.getByTestId('trip-total')).toHaveText('3 flights, 1,428 miles in 14 days.');
  await expect(page.getByTestId('zoom-title')).toContainText('1,428 miles');

  const lit = page.locator('[data-testid="route-leg"][data-lit]');
  await expect(lit).toHaveCount(0);
  await page.getByTestId('trip-line').nth(3).hover();
  await expect(lit).toHaveCount(1);
  await expect(lit).toHaveAttribute('data-to', 'Cleveland');
  await page.getByTestId('trip-line').nth(2).hover(); // a stay has no leg
  await expect(lit).toHaveCount(0);

  const litLine = page.locator('[data-testid="trip-line"][data-lit]');
  await page.getByTestId('route-miles').filter({ hasText: '1,050' }).hover();
  await expect(litLine).toHaveText('Sun, Dec 27: flies Orlando → Toronto, 1,050 mi.');
  // the line itself too, not only its miles
  const at = await page.getByTestId('route-hit').first().evaluate((e) => {
    const p = e as SVGPathElement;
    const q = p.getPointAtLength(p.getTotalLength() * 0.75).matrixTransform(p.getScreenCTM()!);
    return { x: q.x, y: q.y };
  });
  await page.mouse.move(5, 5);
  await expect(litLine).toHaveCount(0);
  await page.mouse.move(at.x, at.y);
  await expect(litLine).toHaveText('Sun, Dec 27: flies Orlando → Toronto, 1,050 mi.');
});

test('the words are at the map’s left; under it in a window too narrow for both @size', async ({ page }) => {
  await open(page);
  const boxes = async () => [(await page.getByTestId('trip').boundingBox())!, (await page.getByTestId('stretch-map').boundingBox())!] as const;
  const [words, map] = await boxes();
  expect(words.x + words.width).toBeLessThanOrEqual(map.x);
  expect(Math.abs(words.y - map.y)).toBeLessThan(2);
  await page.setViewportSize({ width: 1280, height: 900 });
  await open(page, 'team=TOR&on=2026-12-28&span=1w');
  await expect(page.locator('.ck-trip')).toHaveAttribute('data-place', 'under');
  const [w2, m2] = await boxes();
  expect(w2.y).toBeGreaterThanOrEqual(m2.y + m2.height);
});
