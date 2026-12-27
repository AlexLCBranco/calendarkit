// CK-184 on the public site: the note and the "Tonight" card in the last row's free places there too, tricodes only.
import { expect, test } from '@playwright/test';

test('a night of ten games: the note, then "Tonight" with tricodes and no picture', async ({ page }) => {
  await page.route('https://api.open-meteo.com/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
  await page.setViewportSize({ width: 1900, height: 870 });
  await page.clock.setFixedTime(new Date('2026-12-18T15:00:00Z'));
  await page.goto('/calendar/?view=league&layout=slate&date=2026-11-23');
  await expect(page.getByTestId('day-note')).toHaveCount(1);
  const card = page.getByTestId('tonight');
  await expect(card.getByTestId('tonight-second').locator('.ck-tonight-team')).toHaveText(['CHI', 'IND', 'OKC', 'UTA']);
  await expect(card.locator('img')).toHaveCount(0);
});
