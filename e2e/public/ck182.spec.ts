// CK-182 on the public site: the night's own note works there too.
import { expect, test } from '@playwright/test';

test('a note for the night: typed on the Slate, back after a reload', async ({ page }) => {
  await page.route('https://api.open-meteo.com/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
  await page.clock.setFixedTime(new Date('2026-12-18T15:00:00Z'));
  await page.goto('/calendar/?view=league&layout=slate');
  await page.getByTestId('notes-hide').click();
  await page.getByTestId('day-note-text').click();
  await page.keyboard.type('A long night');
  await page.getByTestId('day-note-text').blur();
  await page.reload();
  await page.getByTestId('notes-hide').click();
  await expect(page.getByTestId('day-note-text')).toHaveText('A long night');
});
