// CK-88: a click keeps any hover pop-up open. A click on a chip pins its pop-up: it stays when the pointer moves
// away, until a click elsewhere, Escape or a second click on the same chip; a click on another chip moves the pin
// (one pop-up at a time). Links keep winning: a team name still goes to its schedule.

import { expect, test, type Page } from './fixtures';

const NOW = new Date('2026-12-16T15:00:00Z');
test.beforeEach(({}, info) => test.skip(info.project.name !== 'desktop-xl', 'one desktop size'));

const LIST = '?view=league&layout=list&date=2026-12-16';
/** the stretch pills' components (a 3in4 / 4in6 … tip with a day strip) */
const stretch = (page: Page) => page.locator('.ck-fx:visible:has(.ck-fx-chip)');
const tooltip = (page: Page) => page.getByTestId('tooltip');
/** a spot with nothing under it: the page's top-left margin, below the header */
const away = async (page: Page) => {
  const box = (await page.getByTestId('top-bar').boundingBox())!;
  return { x: 4, y: box.y + box.height + 40 };
};

test('a click on a 3in4 pill pins its pop-up; a click elsewhere and Escape close it; a second click on it too', async ({ page }) => {
  await page.clock.setFixedTime(NOW);
  await page.goto(LIST);
  const pill = stretch(page).first();
  await pill.click();
  await expect(tooltip(page)).toBeVisible();
  await expect(tooltip(page)).toHaveAttribute('data-pinned', 'true');
  // the pointer leaves: it stays (well past the hover close delay)
  const a = await away(page);
  await page.mouse.move(a.x, a.y, { steps: 4 });
  await page.waitForTimeout(400);
  await expect(tooltip(page)).toBeVisible();
  // a click elsewhere closes it
  await page.mouse.click(a.x, a.y);
  await expect(tooltip(page)).toHaveCount(0);
  // Escape closes it
  await pill.click();
  await expect(tooltip(page)).toBeVisible();
  await page.mouse.move(a.x, a.y, { steps: 4 });
  await page.keyboard.press('Escape');
  await expect(tooltip(page)).toHaveCount(0);
  // a second click on the same pill closes it
  await pill.click();
  await expect(tooltip(page)).toHaveAttribute('data-pinned', 'true');
  await pill.click();
  await expect(tooltip(page)).toHaveCount(0);
});

test('a click on a second chip moves the pin; one pop-up at a time, across kinds', async ({ page }) => {
  await page.clock.setFixedTime(NOW);
  await page.goto(LIST);
  const first = stretch(page).nth(0);
  const second = stretch(page).nth(1);
  await first.click();
  const text1 = await tooltip(page).textContent();
  await second.click();
  await expect(tooltip(page)).toHaveCount(1);
  await expect(tooltip(page)).toHaveAttribute('data-pinned', 'true');
  await expect(tooltip(page)).not.toHaveText(text1!);
  // hovering a series chip opens nothing while the tip is pinned
  const chip = page.locator('[data-testid="series-chip"]:visible').first();
  await chip.hover();
  await page.waitForTimeout(200);
  await expect(page.getByTestId('series-popup')).toHaveCount(0);
  await expect(tooltip(page)).toBeVisible();
  // clicking it moves the pin to the series pop-up
  await chip.click();
  await expect(page.getByTestId('series-popup')).toBeVisible();
  await expect(page.getByTestId('series-popup')).toHaveAttribute('data-pinned', 'true');
  await expect(tooltip(page)).toHaveCount(0);
  const a = await away(page);
  await page.mouse.move(a.x, a.y, { steps: 4 });
  await page.waitForTimeout(400);
  await expect(page.getByTestId('series-popup')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('series-popup')).toHaveCount(0);
});

test('the streak pop-up pins on a click too', async ({ page }) => {
  await page.clock.setFixedTime(NOW);
  await page.goto(LIST);
  await page.locator('[data-streak]:visible').first().click();
  await expect(page.getByTestId('streak-popup')).toHaveAttribute('data-pinned', 'true');
  const a = await away(page);
  await page.mouse.move(a.x, a.y, { steps: 4 });
  await page.waitForTimeout(400);
  await expect(page.getByTestId('streak-popup')).toBeVisible();
  await page.mouse.click(a.x, a.y);
  await expect(page.getByTestId('streak-popup')).toHaveCount(0);
});

test('a team-name click still goes to its schedule', async ({ page }) => {
  await page.clock.setFixedTime(NOW);
  await page.goto(LIST);
  const name = page.locator('a[data-team-link]:visible').first();
  await name.click();
  await expect(page).toHaveURL(/team=/);
});
