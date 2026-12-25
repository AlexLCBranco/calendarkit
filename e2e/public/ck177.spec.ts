// CK-177 is private: the public site's Slate for today has no link beside the date, and the address is not in its files.
import { readdirSync, readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';

test('today\'s Slate has no link beside the date', async ({ page }) => {
  await page.route('https://api.open-meteo.com/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
  await page.clock.setFixedTime(new Date('2026-12-18T15:00:00Z'));
  await page.goto('/calendar/?view=league&layout=slate');
  await expect(page.locator('.ck-slate-card').first()).toBeVisible();
  await expect(page.getByTestId('day-title')).toHaveText('Fri, Dec 18');
  await expect(page.locator('.ck-date-link')).toHaveCount(0);
  for (const f of readdirSync('dist-public/assets').filter((x) => x.endsWith('.js'))) expect(readFileSync(`dist-public/assets/${f}`, 'utf8'), f).not.toMatch(/nba[- ]?nightly/i);
});
