// CK-167 is private: on the public site a right-click opens the browser's own menu, on a game as on the empty page.

import { expect, test } from '@playwright/test';

test('a right-click is the browser\'s', async ({ page }) => {
  await page.setViewportSize({ width: 1900, height: 870 });
  await page.route('https://api.open-meteo.com/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
  await page.addInitScript(() => window.addEventListener('contextmenu', (e) => void ((window as unknown as { browserMenu: boolean[] }).browserMenu ??= []).push(!e.defaultPrevented)));
  await page.clock.setFixedTime(new Date('2026-12-14T15:00:00Z'));
  await page.goto('/calendar/?view=league&layout=slate&date=2026-12-16');
  await page.locator('.ck-slate-card').first().click({ button: 'right' });
  await page.mouse.click(1890, 800, { button: 'right' });
  expect(await page.evaluate(() => (window as unknown as { browserMenu: boolean[] }).browserMenu)).toEqual([true, true]);
  await expect(page.getByRole('menu')).toHaveCount(0);
});
