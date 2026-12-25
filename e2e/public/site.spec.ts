// CK-120: the public build (npm run build:public, served by playwright.public.config.ts): Hoops Calendar, never the
// PRIVATE mark, never the owner's site name, no Rotations action. Run: npm run e2e:public.

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';

test('the public site: Hoops Calendar, no PRIVATE mark, no CalendarKit', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.clock.setFixedTime(new Date('2026-11-15T15:00:00Z'));
  await page.goto('/calendar/');
  await expect(page).toHaveTitle(/Hoops Calendar/);
  await expect(page.getByTestId('app-name')).toHaveText('Hoops Calendar');
  for (const view of ['', '?view=standings', '?view=cup', '?view=league&layout=slate', '?view=team&team=BOS']) {
    if (view) await page.goto(`/calendar/${view}`);
    await expect(page.getByTestId('top-bar')).toBeVisible();
    await expect(page).toHaveTitle(/— Hoops Calendar$/);
    await expect(page.getByTestId('private-mark')).toHaveCount(0);
    await expect(page.getByTestId('open-game')).toHaveCount(0);
    expect(await page.locator('body').innerText()).not.toMatch(/CalendarKit|PRIVATE/);
  }
  expect(errors).toEqual([]);
});

test('the public build has no Slate widget, no slate.html and no private code in its files', async ({ request }) => {
  // the files themselves (vite preview answers any address with the app's page)
  expect(existsSync('dist-public/index.html')).toBe(true);
  expect(existsSync('dist-public/slate.html')).toBe(false);
  expect(existsSync('dist-public/slatekit')).toBe(false);
  expect(readdirSync('dist-public/assets').filter((f) => /^(slate|slatekit)[-.]/.test(f))).toEqual([]);
  expect(await (await request.get('/calendar/slatekit/manifest.json')).text()).not.toMatch(/"api"/);
  expect(await (await request.get('/calendar/slate.html')).text()).not.toMatch(/Slate part/);
  const html = await (await request.get('/calendar/')).text();
  expect(html).toMatch(/<title>Hoops Calendar/);
  // every built file, the parts loaded later included
  const files = readdirSync('dist-public/assets').filter((f) => /\.(js|css)$/.test(f));
  expect(files.length).toBeGreaterThan(1);
  for (const f of files) expect(readFileSync(`dist-public/assets/${f}`, 'utf8'), f).not.toMatch(/CalendarKit|ck-private-mark|ROTATIONKIT|Hoop Rotations|nba\.com\/game|private-mark/);
});
