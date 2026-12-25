// CK-177: today's Slate has a link to NBA Nightly beside the date; other days, the other Slate pages, the copied image and
// the gauntlet's widget have none. (The public build: e2e/public/ck177.spec.ts and the build's own scan.)
import { expect, test } from './fixtures';
import { APP } from './app';

const URL = 'https://nba-nightly.vercel.app/';

test.beforeEach(async ({ page }, info) => {
  test.skip(!['desktop', 'desktop-xl'].includes(info.project.name), 'desktop only: the Slate');
  await page.clock.setFixedTime(new Date('2026-12-18T15:00:00Z'));
});

test('today\'s Slate links to NBA Nightly in a new tab; another day, Spots and Notes do not', async ({ page }) => {
  await page.goto(`${APP}?view=league&layout=slate`);
  const link = page.getByTestId('nightly-link');
  await expect(link).toHaveText('NBA Nightly ↗');
  await expect(link).toHaveAttribute('href', URL);
  await expect(link).toHaveAttribute('target', '_blank');
  await expect(link).toHaveAttribute('rel', /noopener/);
  // not part of the page's own content: neither the copied image nor the widget is made from the header
  await expect(page.locator('.ck-slate-day, .ck-slate-card').getByTestId('nightly-link')).toHaveCount(0);
  await page.getByRole('button', { name: 'Next day' }).click();
  await expect(page.getByTestId('day-title')).toHaveText('Sat, Dec 19');
  await expect(link).toHaveCount(0);
  await page.getByTestId('today').click();
  await expect(link).toHaveCount(1);
  for (const name of ['Spots', 'Notes']) {
    await page.locator('.ck-parts').getByText(name, { exact: true }).click();
    await expect(link).toHaveCount(0);
  }
  await page.goto(`${APP}?view=league&layout=list`);
  await expect(page.getByTestId('today')).toBeVisible();
  await expect(link).toHaveCount(0);
});

test('the link stands after "Today" and moves nothing: the date box stays where it is on other days @size', async ({ page }) => {
  await page.goto(`${APP}?view=league&layout=slate`);
  const link = page.getByTestId('nightly-link');
  await expect(link).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  const left = async () => (await page.getByTestId('date-box').boundingBox())!.x;
  const at = await left();
  const [a, t] = [(await link.boundingBox())!, (await page.getByTestId('today').boundingBox())!];
  expect(a.x - (t.x + t.width)).toBeCloseTo(8, 0);
  expect(Math.abs(a.y + a.height / 2 - (t.y + t.height / 2))).toBeLessThan(1);
  expect(a.x + a.width).toBeLessThan(page.viewportSize()!.width - 16);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  await page.getByRole('button', { name: 'Next day' }).click();
  await expect(link).toHaveCount(0);
  expect(Math.abs((await left()) - at)).toBeLessThan(1);
});
