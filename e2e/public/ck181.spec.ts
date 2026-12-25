// CK-180, CK-181 on the public site: the Grid has its bands, a sideways drag moves its days, and the Share menu's line
// about Shift is there without the private site's picture switch.

import { expect, test } from '@playwright/test';

test('the Grid: every second row a band; dragged left by one column it starts a day later', async ({ page }) => {
  await page.setViewportSize({ width: 1900, height: 870 });
  await page.route('https://api.open-meteo.com/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
  await page.clock.setFixedTime(new Date('2026-12-14T15:00:00Z'));
  await page.goto('/calendar/?view=league&layout=grid&date=2026-12-14');
  await expect(page.locator('.ck-lgrid [data-team]')).toHaveCount(30);
  await expect(page.locator('.ck-lgrid-alt')).toHaveCount(15);
  const [a, b] = [(await page.locator('.ck-lgrid-cell').nth(3).boundingBox())!, (await page.locator('.ck-lgrid-cell').nth(4).boundingBox())!];
  await page.mouse.move(b.x + 40, b.y + 8);
  await page.mouse.down();
  await page.mouse.move(a.x + 40, a.y + 10, { steps: 8 });
  await page.mouse.up();
  await expect(page).toHaveURL(/layout=grid&date=2026-12-15/);
  await expect(page.locator('.ck-lgrid-head [data-date]').first()).toHaveAttribute('data-date', '2026-12-15');
  await page.getByTestId('share-button').click();
  await expect(page.getByTestId('share-hint')).toHaveText('To share some games: Shift + drag over them');
  await expect(page.getByTestId('share-strip')).toHaveCount(0);
});
