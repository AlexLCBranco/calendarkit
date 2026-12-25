// Data freshness in a real browser (desktop widths): "Data updated …" on the bottom line, from the served snapshot's
// meta.time in the viewer's zone (America/Sao_Paulo in this config), orange with a tooltip past 36 h (mocked clock); "Try again" reloads after a failed first request.

import { expect, test, type Page } from './fixtures';

test.beforeEach(({}, info) => test.skip(!['desktop', 'desktop-xl'].includes(info.project.name), 'desktop only'));

const H = 3_600_000;
const metaTime = async (page: Page) => {
  await page.goto('/calendar/data/schedule.json');
  return (JSON.parse(await page.locator('body').innerText()) as { meta: { time: string } }).meta.time;
};
/** Expected text, worked out here (not with the app's code). */
const expected = (iso: string) =>
  `Data updated ${new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'America/Sao_Paulo' }).format(Date.parse(iso))}, ${new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'America/Sao_Paulo' }).format(Date.parse(iso))}`;

test('stamp in the viewer\'s zone on the bottom line, muted while fresh; orange with a strip after 36 h @size', async ({ page }) => {
  const time = await metaTime(page);
  await page.clock.setFixedTime(Date.parse(time) + 2 * H);
  await page.goto('/calendar/');
  const stamp = page.getByTestId('data-updated');
  await expect(stamp).toHaveText(expected(time));
  await expect(stamp).toBeVisible();
  await expect(stamp).toHaveCSS('color', 'rgb(139, 147, 163)'); // the line's grey
  await expect(page.getByTestId('site-footer')).toHaveText(/^Times in your time zone \(America\/Sao_Paulo\) · Data updated .*v\d+\.\d+\.\d+$/);
  await expect(page.getByTestId('stale-banner')).toHaveCount(0);

  await page.clock.setFixedTime(Date.parse(time) + 37 * H);
  await page.goto('/calendar/');
  await expect(stamp).toHaveCSS('color', 'rgb(224, 138, 60)'); // orange (B2B is yellow)
  await expect(stamp).toHaveAttribute('title', /daily update may have failed/);
  // and an orange strip in the same line, small, inside the window, over none of the line's words
  const banner = page.getByTestId('stale-banner');
  await expect(banner).toBeVisible();
  await expect(banner).toContainText('Data is 37 hours old');
  await expect(banner).toHaveCSS('background-color', 'rgb(224, 138, 60)');
  const box = (await banner.boundingBox())!;
  const vp = page.viewportSize()!;
  expect(box.y + box.height).toBeLessThanOrEqual(vp.height);
  expect(box.height).toBeLessThanOrEqual(16);
  const s = (await stamp.boundingBox())!;
  const v = (await page.getByTestId('site-version').boundingBox())!;
  expect(box.x).toBeGreaterThan(s.x + s.width);
  expect(box.x + box.width).toBeLessThan(v.x);
});

test('Try again: the first request fails, the retry loads the schedule', async ({ page }) => {
  let n = 0;
  await page.clock.setFixedTime(new Date('2026-11-15T15:00:00Z')); // a night with games (the real clock may land on a day without any)
  await page.route('**/data/schedule.json', (route) => (++n === 1 ? route.fulfill({ status: 503, body: 'down' }) : route.continue()));
  await page.goto('/calendar/');
  await expect(page.getByRole('alert')).toContainText('HTTP 503');
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.getByTestId('top-bar')).toBeVisible();
  await expect(page.locator('[data-game-id]').first()).toBeVisible();
  await expect(page.getByRole('alert')).toHaveCount(0);
  expect(n).toBe(2);
});
