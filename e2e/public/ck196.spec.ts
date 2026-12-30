// CK-196 on the public site: the header line's facts there too, no "Tonight" box.
import { expect, test } from '@playwright/test';

test('a night of ten games: the facts in the header line, the note over the cards', async ({ page }) => {
  await page.route('https://api.open-meteo.com/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
  await page.setViewportSize({ width: 1900, height: 870 });
  await page.clock.setFixedTime(new Date('2026-12-18T15:00:00Z'));
  await page.goto('/calendar/?view=league&layout=slate&on=2026-11-23');
  await expect(page.getByTestId('day-note')).toHaveCount(1);
  await expect(page.getByTestId('slate-facts')).toContainText('10 games');
  await expect(page.getByTestId('slate-facts')).toContainText('2nd night: CHI IND OKC UTA');
  await expect(page.locator('.ck-slate-grid > :not(.ck-slate-card)')).toHaveCount(2);
});
