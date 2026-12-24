// CK-154 on the public site: the Grid is there, with tricode badges for logos, and a cell is a Google search for the game.

import { expect, test } from '@playwright/test';

test('the Grid: 30 badges, no logo, a cell searches the game on Google', async ({ page }) => {
  await page.setViewportSize({ width: 1900, height: 870 });
  await page.route('https://api.open-meteo.com/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
  await page.clock.setFixedTime(new Date('2026-12-14T15:00:00Z'));
  await page.goto('/calendar/?view=league&layout=grid&date=2026-12-14');
  await expect(page.locator('.ck-lgrid [data-team]')).toHaveCount(30);
  await expect(page.locator('.ck-lgrid-tri[data-tri-badge]')).toHaveCount(30);
  await expect(page.locator('.ck-lgrid img')).toHaveCount(0);
  await expect(page.locator('.ck-gcell[data-grid-game]').first()).toHaveAttribute('href', /^https:\/\/www\.google\.com\/search\?/);
  expect(await page.evaluate(() => document.documentElement.scrollHeight - document.documentElement.clientHeight)).toBeLessThanOrEqual(0);
  if (process.env.CK_SHOT) await page.screenshot({ path: process.env.CK_SHOT });
});
