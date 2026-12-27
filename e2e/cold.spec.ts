// CK-16: the cold-weather flag. One live check that Open-Meteo answers for one arena (Target Center, Minneapolis,
// from src/data/arenas.ts); the flag on /calendar's Slate with Open-Meteo's answer stubbed (real weather changes).

import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import type { APIRequestContext } from '@playwright/test';
import { expect, test } from './fixtures';
import { ARENAS } from '../src/data/arenas';

test.beforeEach(({}, info) => test.skip(info.project.name !== 'desktop-xl', 'once'));

/** The service's answer, whatever it says; null when none came (no connection, or nothing within `timeout` ms). */
const answer = (request: APIRequestContext, url: string, timeout = 20_000) => request.get(url, { timeout }).catch(() => null);

test('live: Open-Meteo answers feels-like hours for one arena', async ({ request }) => {
  const a = ARENAS.find((x) => x.arena === 'Target Center')!;
  const r = await answer(request, `https://api.open-meteo.com/v1/forecast?latitude=${a.lat}&longitude=${a.lon}&hourly=apparent_temperature&timezone=GMT&forecast_days=2`);
  // no answer says nothing about the app (GitHub's runners sometimes get none): skipped; a wrong answer still fails
  test.skip(!r, 'Open-Meteo did not answer');
  expect(r!.ok()).toBe(true);
  const j = (await r!.json()) as { hourly: { time: string[]; apparent_temperature: number[] } };
  expect(j.hourly.time.length).toBeGreaterThanOrEqual(24);
  expect(j.hourly.apparent_temperature.filter((t) => typeof t === 'number').length).toBeGreaterThanOrEqual(24);
});

test('the live check: a service that never answers, or is not there, is "no answer"; an error page is an answer', async ({ request }) => {
  const server = createServer((req, res) => {
    if (req.url === '/error') res.writeHead(500).end('down');
  });
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  try {
    expect(await answer(request, `${base}/silent`, 500)).toBeNull();
    expect((await answer(request, `${base}/error`))!.status()).toBe(500);
  } finally {
    server.closeAllConnections();
    await new Promise((done) => server.close(done));
  }
  expect(await answer(request, `${base}/gone`)).toBeNull();
});

test('a night where every arena is −15 °C feels-like: each card\'s button is "❄", the pop-up gives the temperature and the credit', async ({ page }) => {
  await page.route('https://api.open-meteo.com/**', async (route) => {
    const n = new URL(route.request().url()).searchParams.get('latitude')!.split(',').length;
    const hours = Array.from({ length: 72 }, (_, i) => new Date(Date.parse('2026-11-16T00:00:00Z') + i * 3_600_000).toISOString().slice(0, 16));
    const one = { hourly: { time: hours, apparent_temperature: hours.map(() => -15) } };
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(n === 1 ? one : Array(n).fill(one)) });
  });
  await page.clock.setFixedTime(new Date('2026-11-16T15:00:00Z'));
  await page.goto('?view=league&layout=slate&date=2026-11-16');
  await expect(page.locator('.ck-slate-card').first()).toBeVisible();
  const buttons = page.getByTestId('game-menu');
  await expect(buttons.first()).toHaveText('❄');
  await buttons.first().click();
  await expect(page.getByTestId('cold-line')).toContainText('Feels like −15 °C at tip-off');
  await expect(page.getByTestId('cold-line')).toContainText('Weather data by Open-Meteo.com');
});

test('Options → Temperature: °F: the cold mark and its pop-up read °F, still after a reload; back to °C (CK-183)', async ({ page }) => {
  await page.route('https://api.open-meteo.com/**', async (route) => {
    const n = new URL(route.request().url()).searchParams.get('latitude')!.split(',').length;
    const hours = Array.from({ length: 72 }, (_, i) => new Date(Date.parse('2026-11-16T00:00:00Z') + i * 3_600_000).toISOString().slice(0, 16));
    const one = { hourly: { time: hours, apparent_temperature: hours.map(() => -14) } };
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(n === 1 ? one : Array(n).fill(one)) });
  });
  await page.clock.setFixedTime(new Date('2026-11-16T15:00:00Z'));
  await page.goto('?view=league&layout=slate&date=2026-11-16');
  const mark = page.getByTestId('game-menu').first();
  await expect(mark).toHaveAttribute('title', /feels like −14 °C/);
  const options = page.getByTestId('options-button');
  await options.click();
  const row = page.getByRole('radiogroup', { name: 'Temperature' });
  await expect(row).toHaveText(/Temperature:\s*°C\s*°F/);
  // right under Distances
  const [d, t] = [(await page.getByRole('radiogroup', { name: 'Distances' }).boundingBox())!, (await row.boundingBox())!];
  expect(t.y).toBeGreaterThanOrEqual(d.y + d.height - 1);
  expect(t.y - d.y - d.height).toBeLessThan(20);
  await row.getByRole('radio', { name: 'Fahrenheit' }).check();
  await expect(mark).toHaveAttribute('title', /feels like 7 °F/);
  await page.reload();
  await expect(mark).toHaveAttribute('title', /feels like 7 °F/);
  await mark.click();
  await expect(page.getByTestId('cold-line')).toContainText('Feels like 7 °F at tip-off');
  await page.keyboard.press('Escape');
  await options.click();
  await row.getByRole('radio', { name: 'Celsius' }).check();
  await expect(mark).toHaveAttribute('title', /feels like −14 °C/);
});

test('a mild night: no mark anywhere', async ({ page }) => {
  await page.route('https://api.open-meteo.com/**', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
  await page.clock.setFixedTime(new Date('2026-11-16T15:00:00Z'));
  await page.goto('?view=league&layout=slate&date=2026-11-16');
  await expect(page.locator('.ck-slate-card').first()).toBeVisible();
  await expect(page.getByText('❄')).toHaveCount(0);
});
