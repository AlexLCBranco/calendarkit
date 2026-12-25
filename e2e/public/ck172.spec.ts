// CK-172 is on both sites: on the public one the game map says each team's travel in one plain line too.
import { expect, test } from '@playwright/test';
import { asOf } from '../snapshot';

test('the game map says both teams\' travel in one line each', async ({ page }) => {
  await page.setViewportSize({ width: 1900, height: 870 });
  await page.route('https://api.open-meteo.com/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
  await asOf(page, '2026-12-22');
  await page.clock.setFixedTime(new Date('2026-12-22T15:00:00Z'));
  await page.goto('/calendar/?view=team&layout=list&team=DET');
  await expect(page.getByTestId('travel-line')).toHaveText([/^DET · came 1,493 mi \(long\) from Boston .* flies 755 mi \(medium\) to Atlanta, about 2 h/, /^OKC · came 755 mi \(medium\) from Atlanta/]);
  await expect(page.getByTestId('team-map').locator('[data-pair]')).toHaveCount(2);
});
