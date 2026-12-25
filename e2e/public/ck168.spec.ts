// CK-168 is private: on the public site a Road trip's pop-up has its day squares and no map, and the map's code is not in
// its files.
import { readdirSync, readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';

test('a road trip\'s pop-up has no map', async ({ page }) => {
  await page.setViewportSize({ width: 1900, height: 870 });
  await page.route('https://api.open-meteo.com/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
  await page.clock.setFixedTime(new Date('2026-12-14T15:00:00Z'));
  await page.goto('/calendar/?view=team&layout=calendar&team=ORL&date=2026-12-14');
  await page.locator('[data-testid="run-label"][data-run="road"]').first().hover();
  await expect(page.getByTestId('tooltip').getByTestId('tip-days')).toBeVisible();
  await expect(page.getByTestId('tip-under')).toHaveCount(0);
  for (const f of readdirSync('dist-public/assets').filter((x) => x.match(/\.(js|css)$/))) expect(readFileSync(`dist-public/assets/${f}`, 'utf8'), f).not.toContain('run-map');
});
