// CK-170 is private: on the public site a Slate card's team name opens nothing on hover, and the strip's code is not in its files.
import { readdirSync, readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';

test('a team\'s name on a Slate card has no games pop-up', async ({ page }) => {
  await page.setViewportSize({ width: 1900, height: 870 });
  await page.route('https://api.open-meteo.com/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
  await page.clock.setFixedTime(new Date('2026-12-14T15:00:00Z'));
  await page.goto('/calendar/?view=league&layout=slate');
  await page.locator('.ck-slate-name').first().hover();
  await expect(page.locator('.ck-slate-rec').first()).toBeVisible();
  await expect(page.getByTestId('around-popup')).toHaveCount(0);
  for (const f of readdirSync('dist-public/assets').filter((x) => x.endsWith('.js'))) expect(readFileSync(`dist-public/assets/${f}`, 'utf8'), f).not.toContain('around-game');
});
