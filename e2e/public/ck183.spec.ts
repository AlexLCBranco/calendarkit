// CK-183 on the public site: Options → Temperature: °F, and the cold mark by the time says °F, also after a reload.
import { expect, test } from '@playwright/test';

test('°F chosen: the cold mark follows, still after a reload', async ({ page }) => {
  await page.route('https://api.open-meteo.com/**', async (r) => {
    const n = new URL(r.request().url()).searchParams.get('latitude')!.split(',').length;
    const time = Array.from({ length: 72 }, (_, i) => new Date(Date.parse('2026-12-18T00:00:00Z') + i * 3_600_000).toISOString().slice(0, 16));
    await r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(Array(n).fill({ hourly: { time, apparent_temperature: time.map(() => -14) } })) });
  });
  await page.clock.setFixedTime(new Date('2026-12-18T15:00:00Z'));
  await page.goto('/calendar/?view=league&layout=slate');
  const mark = page.getByTestId('cold-mark').first();
  await expect(mark).toHaveAttribute('data-tip', /feels like −14 °C/);
  await page.getByTestId('options-button').click();
  await page.getByRole('radiogroup', { name: 'Temperature' }).getByRole('radio', { name: 'Fahrenheit' }).check();
  await expect(mark).toHaveAttribute('data-tip', /feels like 7 °F/);
  await page.reload();
  await expect(mark).toHaveAttribute('data-tip', /feels like 7 °F/);
});
